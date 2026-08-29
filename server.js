require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./config/logger');

// Connect to MongoDB
connectDB();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`=======================================================`);
  logger.info(`Jharkhand Government Directory API Server Started`);
  logger.info(`Environment : ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Server Port : ${PORT}`);
  logger.info(`Local URL   : http://localhost:${PORT}`);
  logger.info(`API Base    : http://localhost:${PORT}/api/v1`);
  logger.info(`Healthcheck : http://localhost:${PORT}/api/health`);
  logger.info(`=======================================================`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Promise Rejection: ${err.message}`);
  // Close server & exit process in production
  if (process.env.NODE_ENV === 'production') {
    server.close(() => process.exit(1));
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

// Graceful Shutdown
const gracefulShutdown = () => {
  logger.info('Received shutdown signal. Closing HTTP server gracefully...');
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

module.exports = server;
