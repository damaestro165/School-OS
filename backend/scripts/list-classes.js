require('dotenv').config();
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const classes = await prisma.class.findMany({
    orderBy: { name: 'asc' }
  });
  console.log('Classes in DB:', classes);
}

main()
  .catch((e) => console.error('DB Error:', e.message))
  .finally(() => prisma.$disconnect());
