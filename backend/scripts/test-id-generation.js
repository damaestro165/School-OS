require('dotenv').config();
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const { generateStudentId } = require('../utils/generateIds');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function run() {
  console.log('--- Testing Student ID Generation ---');
  
  // Get an active school to test
  const school = await prisma.school.findFirst({
    where: { isActive: true },
    include: { currentSession: true },
  });

  if (!school) {
    console.log('No active schools found in the database. Please setup a school first.');
    return;
  }

  console.log(`Using School: "${school.name}" (Subdomain: ${school.subdomain})`);
  console.log(`Current Session: ${school.currentSession?.name || '(none)'}`);

  // 1. Generate first ID
  const testId1 = await generateStudentId(school.id);
  console.log(`Generated student ID 1: ${testId1}`);

  // Get a class to create a dummy student
  const classObj = await prisma.class.findFirst({
    where: { schoolId: school.id },
  });

  if (!classObj) {
    console.log('No classes found in the school. Cannot test sequential generation.');
    return;
  }

  // 2. Insert temporary student with generated ID
  console.log(`Inserting temporary student with ID ${testId1}...`);
  const tempStudent = await prisma.student.create({
    data: {
      schoolId: school.id,
      classId: classObj.id,
      studentId: testId1,
      firstName: 'TestFirst',
      lastName: 'TestLast',
      gender: 'MALE',
    },
  });

  try {
    // 3. Generate second ID to verify increment
    const testId2 = await generateStudentId(school.id);
    console.log(`Generated student ID 2: ${testId2}`);

    // Verify format
    let expectedYear = new Date().getFullYear().toString().slice(-2);
    if (school.currentSession?.name) {
      const match = school.currentSession.name.match(/^(\d{4})/);
      if (match) expectedYear = match[1].slice(-2);
    }
    const prefix = `${school.subdomain.toUpperCase()}${expectedYear}`;
    if (testId1.startsWith(prefix) && testId2.startsWith(prefix)) {
      console.log('✓ Success: Prefix is correct.');
    } else {
      console.log(`✗ Error: Expected prefix "${prefix}" but got "${testId1}"`);
    }

    if (testId2 > testId1) {
      console.log('✓ Success: ID correctly incremented.');
    } else {
      console.log('✗ Error: ID did not increment.');
    }
  } finally {
    // 4. Clean up
    console.log('Cleaning up temporary student...');
    await prisma.student.delete({
      where: { id: tempStudent.id },
    });
  }
}

run()
  .catch((e) => console.error('Error during test:', e))
  .finally(() => prisma.$disconnect());
