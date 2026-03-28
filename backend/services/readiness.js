const prisma = require('../db/prisma');
const { buckets, getSupabaseClient } = require('../config/supabaseStorage');
const { getMissingEnvVars } = require('../config/env');

const checkDatabase = async () => {
  const startedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      latencyMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      status: 'error',
      latencyMs: Date.now() - startedAt,
      error: error.message,
    };
  }
};

const checkStorage = async () => {
  const startedAt = Date.now();

  try {
    const client = getSupabaseClient();
    const { data, error } = await client.storage.listBuckets();

    if (error) {
      throw error;
    }

    const bucketNames = new Set((data || []).map((bucket) => bucket.name));
    const expectedBuckets = Object.values(buckets);
    const missingBuckets = expectedBuckets.filter((name) => !bucketNames.has(name));

    return {
      status: missingBuckets.length === 0 ? 'ok' : 'warn',
      latencyMs: Date.now() - startedAt,
      missingBuckets,
    };
  } catch (error) {
    return {
      status: 'error',
      latencyMs: Date.now() - startedAt,
      error: error.message,
    };
  }
};

const getReadinessReport = async () => {
  const missingEnvVars = getMissingEnvVars();

  if (missingEnvVars.length > 0) {
    return {
      ok: false,
      checks: {
        env: {
          status: 'error',
          missing: missingEnvVars,
        },
        database: {
          status: 'skipped',
        },
        storage: {
          status: 'skipped',
        },
      },
    };
  }

  const [database, storage] = await Promise.all([checkDatabase(), checkStorage()]);
  const ok = database.status === 'ok' && (storage.status === 'ok' || storage.status === 'warn');

  return {
    ok,
    checks: {
      env: {
        status: 'ok',
        missing: [],
      },
      database,
      storage,
    },
  };
};

module.exports = {
  checkDatabase,
  checkStorage,
  getReadinessReport,
};
