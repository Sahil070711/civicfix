const express = require('express');
const { getDepartmentComplaints, assignComplaint, updateComplaintStatus } = require('../controllers/authorityController');
const { protect, requireAuthority } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { verifyImageContent } = require('../middleware/uploadMiddleware');
const { writeLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);
router.use(requireAuthority);

router.get('/complaints', getDepartmentComplaints);
router.put('/complaints/:id/assign', writeLimiter, assignComplaint);
router.put('/complaints/:id/status', writeLimiter, upload.single('resolutionImage'), verifyImageContent, updateComplaintStatus);

module.exports = router;
