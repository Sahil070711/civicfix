const multer = require('multer');
const logger = require('../utils/logger');

const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    // Handle Multer upload errors cleanly
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
                success: false,
                message: 'File too large. Maximum allowed size is 5 MB.',
            });
        }
        return res.status(400).json({
            success: false,
            message: err.message || 'File upload error.',
        });
    }

    // Handle invalid file type errors thrown by upload filter
    if (err && err.statusCode && err.statusCode < 500) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    // Handle malformed JSON body
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON payload.',
        });
    }

    // Handle Mongoose CastError (invalid ObjectId)
    if (err && err.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Invalid identifier format.',
        });
    }

    // Handle Mongoose ValidationError
    if (err && err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Validation failed.',
        });
    }

    // Handle duplicate key error
    if (err && err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: 'A record with that value already exists.',
        });
    }

    logger.error('Unhandled server error', {
        method: req.method,
        path: req.originalUrl,
        error: err?.message || String(err),
        stack: process.env.NODE_ENV === 'production' ? undefined : err?.stack,
        userId: req.user?.id || null,
    });

    const isProd = process.env.NODE_ENV === 'production';
    res.status(err?.statusCode || 500).json({
        success: false,
        message: isProd ? 'An unexpected server error occurred.' : (err?.message || 'Internal Server Error'),
    });
};

module.exports = { notFoundHandler, errorHandler };
