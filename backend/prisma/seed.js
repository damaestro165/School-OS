require('dotenv').config();

const bcrypt = require('bcryptjs');
const prisma = require('../db/prisma');

const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'password123';

async function main() {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  const school = await prisma.school.upsert({
    where: { subdomain: 'springfield' },
    update: {
      name: 'Springfield Elementary',
      primaryColor: '#2563EB',
      secondaryColor: '#1D4ED8',
      motto: 'Knowledge is Power',
      address: '742 Evergreen Terrace',
      phone: '555-0123',
      email: 'contact@springfield.edu',
      setupComplete: true,
      isActive: true,
    },
    create: {
      name: 'Springfield Elementary',
      subdomain: 'springfield',
      primaryColor: '#2563EB',
      secondaryColor: '#1D4ED8',
      motto: 'Knowledge is Power',
      address: '742 Evergreen Terrace',
      phone: '555-0123',
      email: 'contact@springfield.edu',
      currentTerm: 'FIRST_TERM',
      setupComplete: true,
      isActive: true,
    },
  });

  const session = await prisma.session.upsert({
    where: {
      schoolId_name: {
        schoolId: school.id,
        name: '2025/2026',
      },
    },
    update: {
      isActive: true,
    },
    create: {
      schoolId: school.id,
      name: '2025/2026',
      isActive: true,
      terms: {
        create: [
          { name: 'FIRST_TERM' },
          { name: 'SECOND_TERM' },
          { name: 'THIRD_TERM' },
        ],
      },
    },
  });

  await prisma.session.updateMany({
    where: {
      schoolId: school.id,
      id: { not: session.id },
    },
    data: {
      isActive: false,
    },
  });

  await prisma.school.update({
    where: { id: school.id },
    data: {
      currentSessionId: session.id,
      currentTerm: 'FIRST_TERM',
    },
  });

  const adminUser = await prisma.user.findFirst({
    where: {
      schoolId: school.id,
      email: 'admin@school.com',
    },
  });

  const admin = adminUser
    ? await prisma.user.update({
        where: { id: adminUser.id },
        data: {
          firstName: 'Seymour',
          lastName: 'Skinner',
          phone: '555-0124',
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          isActive: true,
        },
      })
    : await prisma.user.create({
        data: {
          schoolId: school.id,
          firstName: 'Seymour',
          lastName: 'Skinner',
          email: 'admin@school.com',
          phone: '555-0124',
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          permissions: [],
          isActive: true,
        },
      });

  const classSeeds = [
    { name: 'Primary 1', level: 'PRIMARY' },
    { name: 'Primary 2', level: 'PRIMARY' },
    { name: 'JSS 1', level: 'JUNIOR_SECONDARY' },
  ];

  for (const classSeed of classSeeds) {
    await prisma.class.upsert({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name: classSeed.name,
        },
      },
      update: {
        level: classSeed.level,
        isActive: true,
      },
      create: {
        schoolId: school.id,
        name: classSeed.name,
        level: classSeed.level,
        isActive: true,
      },
    });
  }

  const subjectSeeds = [
    { name: 'Mathematics', code: 'MTH' },
    { name: 'English Language', code: 'ENG' },
    { name: 'Basic Science', code: 'BSC' },
  ];

  for (const subjectSeed of subjectSeeds) {
    await prisma.subject.upsert({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name: subjectSeed.name,
        },
      },
      update: {
        code: subjectSeed.code,
        isActive: true,
      },
      create: {
        schoolId: school.id,
        name: subjectSeed.name,
        code: subjectSeed.code,
        isActive: true,
      },
    });
  }

  const [totalStudents, totalTeachers] = await Promise.all([
    prisma.student.count({ where: { schoolId: school.id, isActive: true } }),
    prisma.user.count({ where: { schoolId: school.id, role: 'TEACHER', isActive: true } }),
  ]);

  await prisma.school.update({
    where: { id: school.id },
    data: {
      totalStudents,
      totalTeachers,
    },
  });

  console.log('Prisma seed complete');
  console.log(`School: ${school.name} (${school.subdomain})`);
  console.log(`Admin email: ${admin.email}`);
  console.log(`Admin password: ${ADMIN_PASSWORD}`);
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { main };
