require('dotenv').config();
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

const p = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

p.school
  .findMany({ select: { name: true, subdomain: true, customDomain: true, setupComplete: true } })
  .then((schools) => {
    if (!schools.length) {
      console.log('No schools registered yet.');
    } else {
      console.log('\nRegistered schools:\n');
      schools.forEach((s) => {
        console.log(`  Name:      ${s.name}`);
        console.log(`  Subdomain: ${s.subdomain}   ← use this in the login form`);
        console.log(`  Domain:    ${s.customDomain || '(none)'}`);
        console.log(`  Setup done: ${s.setupComplete}`);
        console.log('');
      });
    }
  })
  .catch((e) => console.error('DB Error:', e.message))
  .finally(() => p.$disconnect());
