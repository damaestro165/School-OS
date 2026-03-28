const requiredEnvVars = [
  'DATABASE_URL',
  'DIRECT_URL',
  'JWT_SECRET',
  'JWT_EXPIRE',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
];

const optionalEnvVars = [
  'CLIENT_URL',
  'NODE_ENV',
  'SUPABASE_STORAGE_SCHOOL_BUCKET',
  'SUPABASE_STORAGE_STUDENT_BUCKET',
  'SUPABASE_STORAGE_DOCUMENT_BUCKET',
];

const getMissingEnvVars = (required = requiredEnvVars) =>
  required.filter((name) => !process.env[name] || !String(process.env[name]).trim());

const assertRequiredEnv = (required = requiredEnvVars) => {
  const missing = getMissingEnvVars(required);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

const getEnvironmentSummary = () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  required: requiredEnvVars.reduce((acc, name) => {
    acc[name] = Boolean(process.env[name]);
    return acc;
  }, {}),
  optional: optionalEnvVars.reduce((acc, name) => {
    acc[name] = Boolean(process.env[name]);
    return acc;
  }, {}),
});

module.exports = {
  requiredEnvVars,
  optionalEnvVars,
  getMissingEnvVars,
  assertRequiredEnv,
  getEnvironmentSummary,
};
