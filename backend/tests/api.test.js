const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const path = require('node:path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRE = '7d';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/schoolos';
process.env.DIRECT_URL = 'postgresql://test:test@localhost:5432/schoolos';

const prismaPath = path.resolve(__dirname, '../db/prisma.js');
const connectDbPath = path.resolve(__dirname, '../config/db.js');
const supabaseStoragePath = path.resolve(__dirname, '../config/supabaseStorage.js');

let capturedResultFindManyArgs = null;
let mockWebsiteSettingsRow = {
  id: 'ws-1',
  schoolId: 'school-1',
  templateId: 'modern',
  isPublished: true,
  headline: 'Live Headline',
  intro: 'Live Intro',
  primaryAction: 'Apply',
  announcement: '',
  facebook: '',
  instagram: '',
  x: '',
  metaTitle: 'Demo School',
  metaDescription: 'Official site',
  createdAt: new Date(),
  updatedAt: new Date(),
  school: {
    id: 'school-1',
    name: 'Demo School',
    subdomain: 'demo',
    customDomain: null,
    customDomainVerified: false,
    domainStatus: 'SUBDOMAIN_ONLY',
    logo: null,
    primaryColor: '#1e40af',
    secondaryColor: '#004e89',
    motto: '',
    address: '',
    phone: '',
    email: '',
    aboutUs: '',
    currentTerm: 'FIRST_TERM',
    currentSession: null,
  },
};
let mockHomePageRow = {
  id: 'wp-home',
  schoolId: 'school-1',
  title: 'Home',
  slug: '/',
  summary: 'Home',
  blocks: {},
  status: 'published',
  publishedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};
let mockMediaRows = [
  {
    id: 'media-1',
    schoolId: 'school-1',
    name: 'campus.jpg',
    type: 'image',
    purpose: 'gallery',
    path: 'schools/school-1/website/gallery/campus.jpg',
    publicUrl: 'https://example.com/campus.jpg',
    altText: '',
    fileSize: 1024,
    contentType: 'image/jpeg',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const mockPrisma = {
  $queryRaw: async () => [{ '?column?': 1 }],
  school: {
    findMany: async () => [
      { subdomain: 'demo', customDomain: 'portal.demoschool.edu', customDomainVerified: true },
    ],
    findFirst: async ({ where }) => {
      if (where.subdomain === 'demo') {
        return {
          id: 'school-1',
          name: 'Demo School',
          subdomain: 'demo',
          domainStatus: 'SUBDOMAIN_ONLY',
          currentTerm: 'FIRST_TERM',
          currentSession: null,
        };
      }
      return null;
    },
    findUnique: async ({ where }) => (where.id === 'school-1' ? mockWebsiteSettingsRow.school : null),
  },
  auditLog: {
    create: async () => ({ id: 'audit-1' }),
  },
  websiteSettings: {
    findUnique: async ({ where }) => (where.schoolId === 'school-1' ? mockWebsiteSettingsRow : null),
    upsert: async ({ update }) => {
      mockWebsiteSettingsRow = { ...mockWebsiteSettingsRow, ...update };
      return mockWebsiteSettingsRow;
    },
  },
  websitePage: {
    findUnique: async ({ where }) => (where.schoolId_slug?.slug === '/' ? mockHomePageRow : null),
    findMany: async () => [mockHomePageRow],
    upsert: async ({ update }) => {
      mockHomePageRow = { ...mockHomePageRow, ...update };
      return mockHomePageRow;
    },
  },
  websitePost: { findMany: async () => [] },
  websiteMedia: {
    findMany: async () => mockMediaRows,
    findFirst: async ({ where }) => mockMediaRows.find((m) => m.id === where.id && m.schoolId === where.schoolId) || null,
    deleteMany: async ({ where }) => {
      const before = mockMediaRows.length;
      mockMediaRows = mockMediaRows.filter((m) => !(m.id === where.id && m.schoolId === where.schoolId));
      return { count: before - mockMediaRows.length };
    },
  },
  session: { findMany: async () => [] },
  announcement: { findMany: async () => [] },
  user: {
    findUnique: async ({ where }) => {
      if (where.id === 'student-user') {
        return {
          id: 'student-user',
          schoolId: 'school-1',
          studentRecordId: 'student-1',
          firstName: 'Ada',
          lastName: 'Student',
          email: 'student@example.com',
          phone: '',
          role: 'STUDENT',
          status: 'ACTIVE',
          permissions: [],
          isActive: true,
          subjectLinks: [],
          assignedClassLinks: [],
        };
      }

      if (where.id === 'admin-user') {
        return {
          id: 'admin-user',
          schoolId: 'school-1',
          studentRecordId: null,
          firstName: 'Admin',
          lastName: 'User',
          email: 'admin@example.com',
          phone: '',
          role: 'ADMIN',
          status: 'ACTIVE',
          permissions: [],
          isActive: true,
          subjectLinks: [],
          assignedClassLinks: [],
        };
      }

      if (where.id === 'accountant-user') {
        return {
          id: 'accountant-user',
          schoolId: 'school-1',
          studentRecordId: null,
          firstName: 'Bola',
          lastName: 'Bursar',
          email: 'bursar@example.com',
          phone: '',
          role: 'ACCOUNTANT',
          status: 'ACTIVE',
          permissions: [],
          isActive: true,
          subjectLinks: [],
          assignedClassLinks: [],
        };
      }

      if (where.id === 'teacher-user') {
        return {
          id: 'teacher-user',
          schoolId: 'school-1',
          studentRecordId: null,
          firstName: 'Tunde',
          lastName: 'Teacher',
          email: 'teacher@example.com',
          phone: '',
          role: 'TEACHER',
          status: 'ACTIVE',
          permissions: [],
          isActive: true,
          subjectLinks: [],
          assignedClassLinks: [],
        };
      }

      return null;
    },
    findFirst: async ({ where }) => {
      if (where.id === 'teacher-1' && where.schoolId === 'school-1') {
        return { id: 'teacher-1' };
      }
      return null;
    },
  },
  class: {
    count: async ({ where }) => (where.schoolId === 'school-1' ? 1 : 0),
  },
  subject: {
    count: async ({ where }) => (where.schoolId === 'school-1' ? 1 : 0),
  },
  fee: {
    findFirst: async ({ where }) => {
      if (where.id === 'fee-with-payments' && where.schoolId === 'school-1') {
        return {
          id: 'fee-with-payments',
          schoolId: 'school-1',
          sessionId: 'session-1',
          term: 'FIRST_TERM',
          classId: 'class-1',
          amount: 500,
          class: { name: 'JSS 1' },
        };
      }
      return null;
    },
  },
  payment: {
    findMany: async () => [],
    count: async ({ where }) => (where.sessionId === 'session-1' ? 2 : 0),
  },
  result: {
    findFirst: async ({ where }) => {
      if (where.id === 'result-own') {
        return { id: 'result-own', studentId: 'student-1', isApproved: true };
      }
      if (where.id === 'result-own-unapproved') {
        return { id: 'result-own-unapproved', studentId: 'student-1', isApproved: false };
      }
      if (where.id === 'result-other') {
        return { id: 'result-other', studentId: 'student-2', isApproved: true };
      }
      return null;
    },
    findMany: async (args) => {
      capturedResultFindManyArgs = args;
      return [];
    },
  },
  timetableEntry: {
    findFirst: async ({ where }) => {
      if (where.day === 'Monday' && where.time === '09:00') {
        return { id: 'existing-slot', classId: 'class-1', teacherId: 'teacher-1' };
      }
      return null;
    },
  },
};

require.cache[prismaPath] = { exports: mockPrisma };
require.cache[connectDbPath] = { exports: async () => {} };
require.cache[supabaseStoragePath] = {
  exports: {
    buckets: {
      schoolAssets: 'school-assets',
      studentPhotos: 'student-photos',
      staffDocuments: 'staff-documents',
    },
    slugify: (value = '') => String(value),
    uploadBuffer: async () => ({
      path: 'test/object',
      publicUrl: 'https://example.com/test/object',
    }),
    getSupabaseClient: () => ({
      storage: {
        listBuckets: async () => ({
          data: [
            { name: 'school-assets' },
            { name: 'student-photos' },
            { name: 'staff-documents' },
          ],
          error: null,
        }),
        from: () => ({
          remove: async () => ({ data: [], error: null }),
        }),
      },
    }),
    deleteObject: async () => {},
  },
};

const app = require('../app');
const { sanitizeHtml } = require('../utils/sanitizeHtml');
const { generateTemporaryPassword } = require('../utils/generateIds');

const createToken = (id, role) =>
  jwt.sign({ id, role, school: 'school-1' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

const startServer = () =>
  new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });

test('GET /health returns success', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /health/ready returns readiness details', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/health/ready`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status, 'ready');
    assert.equal(body.checks.database.status, 'ok');
    assert.equal(body.checks.storage.status, 'ok');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /health/env returns redacted environment summary', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/health/env`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.environment.required.DATABASE_URL, true);
    assert.equal(typeof body.environment.required.SUPABASE_SERVICE_ROLE_KEY, 'boolean');
    assert.equal(body.environment.nodeEnv, 'test');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/auth/login rejects invalid payloads before controller logic', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.error, 'Validation failed');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/setup/register rejects invalid school registration payloads', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/setup/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Test',
        lastName: 'Admin',
        email: 'bad-email',
        password: '123',
        schoolName: '',
        subdomain: 'A!',
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, 'Validation failed');
    assert.ok(Array.isArray(body.details));
    assert.ok(body.details.length > 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('student cannot access another student payment history', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/payments/student/student-2`, {
      headers: {
        Authorization: `Bearer ${createToken('student-user', 'student')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error, 'Students can only access their own records');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('student can access own payment history', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/payments/student/student-1`, {
      headers: {
        Authorization: `Bearer ${createToken('student-user', 'student')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data, []);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('student cannot download another student report card', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/results/result-other/report-card`, {
      headers: {
        Authorization: `Bearer ${createToken('student-user', 'student')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error, 'Students can only access their own results');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('student cannot download own unapproved report card', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/results/result-own-unapproved/report-card`, {
      headers: {
        Authorization: `Bearer ${createToken('student-user', 'student')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error, 'This result has not been approved yet');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('student results query enforces isApproved filter for students', async () => {
  const { server, baseUrl } = await startServer();

  try {
    capturedResultFindManyArgs = null;
    const response = await fetch(`${baseUrl}/api/results/student/student-1`, {
      headers: {
        Authorization: `Bearer ${createToken('student-user', 'student')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(capturedResultFindManyArgs.where.isApproved, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('accountant can access payments while teacher is denied', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const accountantRes = await fetch(`${baseUrl}/api/payments`, {
      headers: {
        Authorization: `Bearer ${createToken('accountant-user', 'accountant')}`,
      },
    });
    assert.equal(accountantRes.status, 200);

    const teacherRes = await fetch(`${baseUrl}/api/payments`, {
      headers: {
        Authorization: `Bearer ${createToken('teacher-user', 'teacher')}`,
      },
    });
    assert.equal(teacherRes.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('DELETE /api/fees/:id blocks deletion when payments exist', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/fees/fee-with-payments`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /payment\(s\) have already been recorded/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/timetable detects conflicting day/time bookings', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/timetable`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
      body: JSON.stringify({
        classId: 'class-1',
        day: 'Monday',
        time: '09:00',
        subjectId: 'subject-1',
        teacherId: 'teacher-1',
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.match(body.error, /already has an entry scheduled/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CORS allows verified custom domains and blocks unknown external origins', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const allowedRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://portal.demoschool.edu' },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://portal.demoschool.edu');

    const blockedRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://evil-attacker.example' },
    });
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('sanitizeHtml strips scripts, event handlers, and javascript URIs', () => {
  const dirty = '<p onclick="alert(1)">Hello</p><script>alert(2)</script><a href="javascript:alert(3)">Link</a><a href="https://school.edu">Safe</a>';
  const clean = sanitizeHtml(dirty);

  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('https://school.edu'), true);
});

test('generateTemporaryPassword returns high-entropy unique passwords', () => {
  const p1 = generateTemporaryPassword('STU001');
  const p2 = generateTemporaryPassword('STU001');
  assert.notEqual(p1, p2);
  assert.ok(p1.length >= 10);
});

test('Website Studio draft save does not mutate live published website until published', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const draftRes = await fetch(`${baseUrl}/api/website`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
      body: JSON.stringify({
        mode: 'draft',
        headline: 'Draft Headline Only',
      }),
    });
    const draftBody = await draftRes.json();
    assert.equal(draftRes.status, 200);
    assert.equal(draftBody.data.headline, 'Draft Headline Only');
    assert.equal(draftBody.data.hasUnpublishedChanges, true);

    // Public site should still show Live Headline
    const publicRes = await fetch(`${baseUrl}/api/website/public?subdomain=demo`);
    const publicBody = await publicRes.json();
    assert.equal(publicRes.status, 200);
    assert.equal(publicBody.data.settings.headline, 'Live Headline');

    // Publishing promotes draft to live and clears hasUnpublishedChanges
    const publishRes = await fetch(`${baseUrl}/api/website`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
      body: JSON.stringify({ mode: 'publish', isPublished: true }),
    });
    const publishBody = await publishRes.json();
    assert.equal(publishRes.status, 200);
    assert.equal(publishBody.data.headline, 'Draft Headline Only');
    assert.equal(publishBody.data.hasUnpublishedChanges, false);

    const publicResAfter = await fetch(`${baseUrl}/api/website/public?subdomain=demo`);
    const publicBodyAfter = await publicResAfter.json();
    assert.equal(publicBodyAfter.data.settings.headline, 'Draft Headline Only');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('DELETE /api/website/media/:id deletes media asset', async () => {
  const { server, baseUrl } = await startServer();

  try {
    const res = await fetch(`${baseUrl}/api/website/media/media-1`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
    });
    assert.equal(res.status, 200);

    const notFoundRes = await fetch(`${baseUrl}/api/website/media/media-1`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${createToken('admin-user', 'admin')}`,
      },
    });
    assert.equal(notFoundRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
