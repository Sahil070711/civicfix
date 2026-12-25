const path = require('path');
const multer = require('multer');
const { ALLOWED_IMAGE_MIMES, hasValidImageSignature } = require('../utils/validators');

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
        const err = new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
        err.statusCode = 400;
        return cb(err, false);
    }
    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 1,
    },
});

const verifyImageContent = (req, res, next) => {
    if (!req.file) return next();
    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
        return res.status(400).json({
            success: false,
            message: 'Uploaded file content does not match a valid JPEG, PNG, or WebP image.',
        });
    }
    next();
};

module.exports = upload;
module.exports.verifyImageContent = verifyImageContent;
