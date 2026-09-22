const express = require('express');
const { createComplaint, getComplaints, getComplaint, getNearbyComplaints, upvoteComplaint } = require('../controllers/complaintController');
const { protect, requireCitizen } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/nearby', getNearbyComplaints);
router.get('/', getComplaints);
router.get('/:id', getComplaint);
router.post('/:id/upvote', protect, upvoteComplaint);
router.post('/', protect, requireCitizen, upload.single('image'), createComplaint);

module.exports = router;
