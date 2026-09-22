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
    deleteComplaint 
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(requireAdmin);

router.get('/analytics', getAnalytics);

// User routes
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Department routes
router.get('/departments', getDepartments);
router.post('/departments', createDepartment);
router.delete('/departments/:id', deleteDepartment);

// Complaint routes
router.get('/complaints', getAllComplaints);
router.delete('/complaints/:id', deleteComplaint);

module.exports = router;
