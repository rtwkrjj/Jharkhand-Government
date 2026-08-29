const express = require('express');
const path = require('path');
const morgan = require('morgan');
const compression = require('compression');

// Config and Middleware
const logger = require('./config/logger');
const {
  apiLimiter,
  corsOptions,
  helmetConfig,
  mongoSanitize,
  hpp,
} = require('./middleware/security');
const { errorHandler } = require('./middleware/errorHandler');

// Route Handlers
const authRoutes = require('./routes/authRoutes');
const directoryRoutes = require('./routes/directoryRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const lookupRoutes = require('./routes/lookupRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const districtRoutes = require('./routes/districtRoutes');

const app = express();

// Trust proxy for rate limiting behind load balancers/reverse proxies
app.set('trust proxy', 1);

// HTTP Security Headers
app.use(helmetConfig);

// Cross-Origin Resource Sharing
app.use(corsOptions);

// Compression for faster payload delivery
app.use(compression());

// Body Parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data Sanitization against NoSQL query injection & Parameter Pollution
app.use(mongoSanitize);
app.use(hpp);

// Morgan HTTP request logging integrated with Winston
const morganStream = {
  write: (message) => logger.http(message.trim()),
};
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', { stream: morganStream }));

// Apply rate limiting to all API endpoints
app.use('/api', apiLimiter);

// API Health Check
app.get(['/api/health', '/api/v1/health'], (req, res) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    service: 'Jharkhand Government Directory API',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// API Base Information / Status
app.get(['/api', '/api/v1'], (req, res) => {
  res.status(200).json({
    success: true,
    service: 'Jharkhand Government Directory API',
    version: '1.0.0',
    status: 'active',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/api/health',
      directory: '/api/v1/directory',
      categories: '/api/v1/categories',
      districts: '/api/v1/districts',
      lookups: '/api/v1/lookups',
      auth: '/api/v1/auth',
      submissions: '/api/v1/submissions',
    },
  });
});

// API Routes Mounting
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/directory', directoryRoutes);
app.use('/api/v1/submissions', submissionRoutes);
app.use('/api/v1/lookups', lookupRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/districts', districtRoutes);

// Serve Frontend Static Files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));

// Serve index.html for root path
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Fallback 404 for unhandled API routes
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found on this server.`,
  });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
