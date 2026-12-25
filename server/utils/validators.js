const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeRegex = (str) => {
    if (typeof str !== 'string') return '';
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const isValidObjectId = (id) => {
    return (
        typeof id === 'string' &&
        /^[0-9a-fA-F]{24}$/.test(id) &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

const normalizeEmail = (email) => {
    if (typeof email !== 'string') return '';
    return email.trim().toLowerCase();
};

const isValidEmail = (email) => {
    return typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);
};

const isValidCoordinate = (lat, lng) => {
    const latitude = Number(lat);
    const longitude = Number(lng);
    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
};

const validatePassword = (password) => {
    if (typeof password !== 'string') {
        return { valid: false, message: 'Password must be a string.' };
    }
    if (password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters long.' };
    }
    if (password.length > 128) {
        return { valid: false, message: 'Password must be at most 128 characters long.' };
    }
    return { valid: true };
};

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const hasValidImageSignature = (buffer, mimetype) => {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
    if (!ALLOWED_IMAGE_MIMES.has(mimetype)) return false;

    // JPEG: FF D8 FF
    if (mimetype === 'image/jpeg') {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (mimetype === 'image/png') {
        return (
            buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4e &&
            buffer[3] === 0x47 &&
            buffer[4] === 0x0d &&
            buffer[5] === 0x0a &&
            buffer[6] === 0x1a &&
            buffer[7] === 0x0a
        );
    }

    // WEBP: "RIFF"...."WEBP"
    if (mimetype === 'image/webp') {
        return (
            buffer.toString('ascii', 0, 4) === 'RIFF' &&
            buffer.toString('ascii', 8, 12) === 'WEBP'
        );
    }

    return false;
};

const sanitizeSort = (sortParam, allowedFields, fallback = '-createdAt') => {
    if (typeof sortParam !== 'string' || !sortParam.trim()) return fallback;
    const parts = sortParam
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .filter((p) => allowedFields.includes(p.replace(/^-/, '')));
    return parts.length > 0 ? parts.join(' ') : fallback;
};

const clampPagination = (pageRaw, limitRaw, maxLimit = 100) => {
    const page = Math.max(1, parseInt(pageRaw, 10) || 1);
    const limit = Math.min(maxLimit, Math.max(1, parseInt(limitRaw, 10) || 10));
    return { page, limit, skip: (page - 1) * limit };
};

module.exports = {
    escapeRegex,
    isValidObjectId,
    normalizeEmail,
    isValidEmail,
    isValidCoordinate,
    validatePassword,
    ALLOWED_IMAGE_MIMES,
    hasValidImageSignature,
    sanitizeSort,
    clampPagination,
};
