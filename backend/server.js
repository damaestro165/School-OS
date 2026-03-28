const connectDB = require('./config/db');
const app = require('./app');
const { assertRequiredEnv, getEnvironmentSummary } = require('./config/env');

assertRequiredEnv();
connectDB();

const summary = getEnvironmentSummary();
console.log('Startup environment summary:', JSON.stringify(summary));

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\nSchool OS API running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health\n`);
});

process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

module.exports = app;
