const express = require('express');
const { createComplaint, getComplaints, getComplaint, getNearbyComplaints, upvoteComplaint } = require('../controllers/complaintController');
const { protect, requireCitizen } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { verifyImageContent } = require('../middleware/uploadMiddleware');
const { writeLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.get('/nearby', getNearbyComplaints);
router.get('/', getComplaints);
router.get('/:id', getComplaint);
router.post('/:id/upvote', protect, writeLimiter, upvoteComplaint);
router.post('/', protect, requireCitizen, writeLimiter, upload.single('image'), verifyImageContent, createComplaint);

module.exports = router;
