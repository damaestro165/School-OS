require('dotenv').config();
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const { toClassLevelEnum } = require('../utils/prismaAdapters');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const school = await prisma.school.findFirst();
  if (!school) {
    console.log('No school found');
    return;
  }
  
  try {
    const cls = await prisma.class.create({
      data: {
        schoolId: school.id,
        name: 'JSS 1 Test',
        level: toClassLevelEnum('Junior Secondary'),
      }
    });
    console.log('Created class successfully:', cls);
    await prisma.class.delete({ where: { id: cls.id } });
  } catch (err) {
    console.error('Error creating class:', err);
  }
}

main()
  .finally(() => prisma.$disconnect());
