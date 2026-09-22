const express = require('express');
const { getDepartmentComplaints, assignComplaint, updateComplaintStatus } = require('../controllers/authorityController');
const { protect, requireAuthority } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);
router.use(requireAuthority);

router.get('/complaints', getDepartmentComplaints);
router.put('/complaints/:id/assign', assignComplaint);
router.put('/complaints/:id/status', upload.single('resolutionImage'), updateComplaintStatus);

module.exports = router;
