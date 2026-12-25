const express = require('express');
const {
    getAnalytics,
    createUser,
    getUsers,
    updateUser,
    deleteUser,
    getDepartments,
    createDepartment,
    deleteDepartment,
    getAllComplaints,
    deleteComplaint,
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { writeLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);
router.use(requireAdmin);

router.get('/analytics', getAnalytics);

// User routes
router.get('/users', getUsers);
router.post('/users', writeLimiter, createUser);
router.put('/users/:id', writeLimiter, updateUser);
router.delete('/users/:id', writeLimiter, deleteUser);

// Department routes
router.get('/departments', getDepartments);
router.post('/departments', writeLimiter, createDepartment);
router.delete('/departments/:id', writeLimiter, deleteDepartment);

// Complaint routes
router.get('/complaints', getAllComplaints);
router.delete('/complaints/:id', writeLimiter, deleteComplaint);

module.exports = router;
