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

const mockPrisma = {
  $queryRaw: async () => [{ '?column?': 1 }],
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

      return null;
    },
  },
  payment: {
    findMany: async () => [],
  },
  result: {
    findFirst: async ({ where }) => {
      if (where.id === 'result-own') {
        return { id: 'result-own', studentId: 'student-1' };
      }
      if (where.id === 'result-other') {
        return { id: 'result-other', studentId: 'student-2' };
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
      },
    }),
  },
};

const app = require('../app');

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
