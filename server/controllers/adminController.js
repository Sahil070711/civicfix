const bcrypt = require('bcryptjs');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Department = require('../models/Department');
const {
    isValidObjectId,
    normalizeEmail,
    isValidEmail,
    validatePassword,
} = require('../utils/validators');

// @desc    Get admin analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
exports.getAnalytics = async (req, res, next) => {
    try {
        const [
            totalComplaints,
            resolvedComplaints,
            categoryGroups,
            statusGroups,
            areaGroups,
            resolutionTime,
        ] = await Promise.all([
            Complaint.countDocuments(),
            Complaint.countDocuments({ status: 'Resolved' }),
            Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
            Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Complaint.aggregate([{ $group: { _id: '$address', count: { $sum: 1 } } }]),
            Complaint.aggregate([
                { $match: { status: 'Resolved' } },
                {
                    $group: {
                        _id: null,
                        avgTimeMs: { $avg: { $subtract: ['$updatedAt', '$createdAt'] } },
                    },
                },
            ]),
        ]);

        let avgResolutionTimeHours = 0;
        if (resolutionTime.length > 0 && resolutionTime[0].avgTimeMs != null) {
            avgResolutionTimeHours = resolutionTime[0].avgTimeMs / (1000 * 60 * 60);
        }

        res.status(200).json({
            success: true,
            data: {
                totalComplaints,
                resolvedComplaints,
                byCategory: categoryGroups,
                byStatus: statusGroups,
                byArea: areaGroups,
                averageResolutionTimeHours: parseFloat(avgResolutionTimeHours.toFixed(2)),
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new user (Authority or Admin)
// @route   POST /api/admin/users
// @access  Private (Admin only)
exports.createUser = async (req, res, next) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email = normalizeEmail(req.body.email);
        const { password, role, department } = req.body;

        if (!name || name.length < 2 || name.length > 80) {
            return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
        }
        const pwCheck = validatePassword(password);
        if (!pwCheck.valid) {
            return res.status(400).json({ success: false, message: pwCheck.message });
        }
        if (!['authority', 'admin'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Invalid role specified for admin creation.' });
        }
        if (role === 'authority') {
            if (!isValidObjectId(department)) {
                return res.status(400).json({ success: false, message: 'A valid department ID is required for authority accounts.' });
            }
            const deptExists = await Department.findById(department);
            if (!deptExists) {
                return res.status(404).json({ success: false, message: 'Selected department does not exist.' });
            }
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(409).json({ success: false, message: 'User already exists.' });
        }

        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role,
            department: role === 'authority' ? department : undefined,
        });

        res.status(201).json({
            success: true,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin only)
exports.getUsers = async (req, res, next) => {
    try {
        const users = await User.find().select('-password').populate('department');
        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user (whitelisted fields only to prevent mass assignment)
// @route   PUT /api/admin/users/:id
// @access  Private (Admin only)
exports.updateUser = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID.' });
        }

        const updates = {};
        if (typeof req.body.name === 'string') {
            const trimmed = req.body.name.trim();
            if (trimmed.length < 2 || trimmed.length > 80) {
                return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
            }
            updates.name = trimmed;
        }
        if (req.body.role !== undefined) {
            if (!['citizen', 'authority', 'admin'].includes(req.body.role)) {
                return res.status(400).json({ success: false, message: 'Invalid role value.' });
            }
            updates.role = req.body.role;
        }
        if (req.body.department !== undefined) {
            if (req.body.department === '' || req.body.department === null) {
                updates.department = null;
            } else {
                if (!isValidObjectId(req.body.department)) {
                    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
                }
                const deptExists = await Department.findById(req.body.department);
                if (!deptExists) {
                    return res.status(404).json({ success: false, message: 'Department not found.' });
                }
                updates.department = req.body.department;
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
        }

        const user = await User.findByIdAndUpdate(req.params.id, { $set: updates }, {
            new: true,
            runValidators: true,
        }).select('-password').populate('department');

        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID.' });
        }
        if (req.params.id === req.user.id.toString()) {
            return res.status(400).json({ success: false, message: 'You cannot delete your own admin account.' });
        }

        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all departments
// @route   GET /api/admin/departments
// @access  Private (Admin only)
exports.getDepartments = async (req, res, next) => {
    try {
        const departments = await Department.find();
        res.status(200).json({ success: true, count: departments.length, data: departments });
    } catch (error) {
        next(error);
    }
};

// @desc    Create department (whitelisted fields)
// @route   POST /api/admin/departments
// @access  Private (Admin only)
exports.createDepartment = async (req, res, next) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';

        if (!name || name.length < 2 || name.length > 100) {
            return res.status(400).json({ success: false, message: 'Department name must be between 2 and 100 characters.' });
        }
        if (description.length > 500) {
            return res.status(400).json({ success: false, message: 'Description must be at most 500 characters.' });
        }

        const department = await Department.create({ name, description });
        res.status(201).json({ success: true, data: department });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete department
// @route   DELETE /api/admin/departments/:id
// @access  Private (Admin only)
exports.deleteDepartment = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid department ID.' });
        }
        const department = await Department.findByIdAndDelete(req.params.id);
        if (!department) return res.status(404).json({ success: false, message: 'Department not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all complaints (admin view)
// @route   GET /api/admin/complaints
// @access  Private (Admin only)
exports.getAllComplaints = async (req, res, next) => {
    try {
        const complaints = await Complaint.find()
            .populate('department', 'name')
            .populate('createdBy', 'name email')
            .sort('-createdAt')
            .limit(500);
        res.status(200).json({ success: true, count: complaints.length, data: complaints });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete complaint
// @route   DELETE /api/admin/complaints/:id
// @access  Private (Admin only)
exports.deleteComplaint = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
        }
        const complaint = await Complaint.findByIdAndDelete(req.params.id);
        if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        next(error);
    }
};
