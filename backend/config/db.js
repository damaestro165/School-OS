const connectDB = async () => {
  if (process.env.DATABASE_URL) {
    console.log('PostgreSQL mode detected, Prisma will manage database access');
    return;
  }

  console.log('No DATABASE_URL configured at startup');
};

module.exports = connectDB;
