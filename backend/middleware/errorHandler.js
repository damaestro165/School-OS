/**
 * Centralized error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  }

  if (err.name === 'CastError') {
    error.message = 'Resource not found';
    return res.status(404).json({ success: false, error: error.message });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error.message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    return res.status(400).json({ success: false, error: error.message });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({ success: false, error: messages.join(', ') });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, error: 'Token expired, please login again' });
  }

  if (err.code === 'P2002') {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'Record';
    return res.status(400).json({ success: false, error: `${target} already exists` });
  }

  if (err.code === 'P2003') {
    return res.status(400).json({ success: false, error: 'Referenced record does not exist or cannot be removed while in use' });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, error: error.message || 'Resource not found' });
  }

  // Postgres / PgBouncer connection errors (e.g. Supabase project paused)
  const isPgConnectionError =
    err.code === 'ECONNREFUSED' ||
    err.code === 'ETIMEDOUT' ||
    err.code === 'ENOTFOUND' ||
    (typeof err.message === 'string' && err.message.includes('tenant/user')) ||
    err.code === 'P1001' || // Prisma: can't reach DB server
    err.code === 'P1002';   // Prisma: DB server timed out

  if (isPgConnectionError) {
    console.error('[DB Connection Error]', err.message);
    return res.status(503).json({
      success: false,
      error: 'Database is currently unavailable. If you are using Supabase, your project may be paused — please resume it from the Supabase dashboard and try again.',
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode)
      ? err.statusCode
      : Number.isInteger(err.status)
        ? err.status
        : Number.isInteger(Number(err.statusCode))
          ? Number(err.statusCode)
          : Number.isInteger(Number(err.status))
            ? Number(err.status)
            : 500;

  res.status(statusCode).json({
    success: false,
    error: error.message || 'Server Error',
  });
};

module.exports = errorHandler;
