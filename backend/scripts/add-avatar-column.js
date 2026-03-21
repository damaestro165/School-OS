require('dotenv').config();

const { Client } = require('pg');

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "avatar" TEXT');
    console.log('avatar-column-ok');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
