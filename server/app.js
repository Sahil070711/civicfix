const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const logger = require('./utils/logger');

// Load env vars
dotenv.config();

// Fail fast in production if critical secrets are missing or weak
if (process.env.NODE_ENV === 'production') {
    const requiredVars = ['MONGO_URI', 'JWT_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
    const missing = requiredVars.filter((key) => !process.env[key]);
    if (missing.length > 0) {
        logger.error('Missing required environment variables', { missing });
        process.exit(1);
    }
    if (process.env.JWT_SECRET.length < 32) {
        logger.error('JWT_SECRET must be at least 32 characters in production');
        process.exit(1);
    }
}

// Connect to database
connectDB();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Allowed CORS origins
const defaultOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'];
const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : defaultOrigins;

const corsOptions = {
    origin: (origin, callback) => {
        // Allow server-to-server / curl requests without Origin header
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS');
        err.statusCode = 403;
        return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
};

// Security headers
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            connectSrc: ["'self'", ...allowedOrigins, 'ws:', 'wss:'],
        },
    },
    hsts: process.env.NODE_ENV === 'production'
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// CORS & body parsing limits
app.use(cors(corsOptions));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Global API rate limiter
app.use('/api', apiLimiter);

const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const authorityRoutes = require('./routes/authorityRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { connectCloudinary } = require('./config/cloudinary');

// Configure Cloudinary
connectCloudinary();

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/authority', authorityRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Health-check route (reports uptime & DB connectivity without exposing secrets)
app.get('/api/health', (req, res) => {
    const mongoose = require('mongoose');
    const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown';
    res.status(200).json({
        status: 'success',
        message: 'CivicFix API is healthy and running',
        uptimeSeconds: Math.round(process.uptime()),
        database: dbState,
        timestamp: new Date().toISOString(),
    });
});

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
module.exports.allowedOrigins = allowedOrigins;
