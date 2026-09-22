const Complaint = require('../models/Complaint');

// @desc    Get admin analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
exports.getAnalytics = async (req, res) => {
    try {
        const [
            totalComplaints,
            resolvedComplaints,
            categoryGroups,
            statusGroups,
            areaGroups,
            resolutionTime
        ] = await Promise.all([
            // 1. Total complaints
            Complaint.countDocuments(),
            
            // 2. Resolved complaints
            Complaint.countDocuments({ status: 'Resolved' }),
            
            // 3. Grouped by category
            Complaint.aggregate([
                { $group: { _id: '$category', count: { $sum: 1 } } }
            ]),
            
            // 4. Grouped by status
            Complaint.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            
            // 5. Grouped by area (address)
            Complaint.aggregate([
                { $group: { _id: '$address', count: { $sum: 1 } } }
            ]),
            
            // 6. Average resolution time
            Complaint.aggregate([
                { $match: { status: 'Resolved' } },
                { 
                    $group: { 
                        _id: null, 
                        avgTimeMs: { $avg: { $subtract: ['$updatedAt', '$createdAt'] } }
                    } 
                }
            ])
        ]);

        // Convert average resolution time from milliseconds to hours for better readability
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
                averageResolutionTimeHours: parseFloat(avgResolutionTimeHours.toFixed(2))
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create a new user (Authority or Admin)
// @route   POST /api/admin/users
// @access  Private (Admin only)
exports.createUser = async (req, res) => {
    try {
        const { name, email, password, role, department } = req.body;
        const User = require('../models/User'); // lazy load to avoid circular dependency if any, or just require at top

        // Validate role
        if (!['authority', 'admin'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Invalid role specified for admin creation' });
        }

        // Check if user exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        // Hash password
        const bcrypt = require('bcryptjs');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role,
            department
        });

        res.status(201).json({
            success: true,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin only)
exports.getUsers = async (req, res) => {
    try {
        const User = require('../models/User');
        const users = await User.find().select('-password').populate('department');
        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update user
// @route   PUT /api/admin/users/:id
// @access  Private (Admin only)
exports.updateUser = async (req, res) => {
    try {
        const User = require('../models/User');
        const user = await User.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }).select('-password').populate('department');
        
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res) => {
    try {
        const User = require('../models/User');
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all departments
// @route   GET /api/admin/departments
// @access  Private (Admin only)
exports.getDepartments = async (req, res) => {
    try {
        const Department = require('../models/Department');
        const departments = await Department.find();
        res.status(200).json({ success: true, count: departments.length, data: departments });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create department
// @route   POST /api/admin/departments
// @access  Private (Admin only)
exports.createDepartment = async (req, res) => {
    try {
        const Department = require('../models/Department');
        const department = await Department.create(req.body);
        res.status(201).json({ success: true, data: department });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete department
// @route   DELETE /api/admin/departments/:id
// @access  Private (Admin only)
exports.deleteDepartment = async (req, res) => {
    try {
        const Department = require('../models/Department');
        const department = await Department.findByIdAndDelete(req.params.id);
        if (!department) return res.status(404).json({ success: false, message: 'Department not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all complaints (admin view)
// @route   GET /api/admin/complaints
// @access  Private (Admin only)
exports.getAllComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find()
            .populate('department', 'name')
            .populate('createdBy', 'name email')
            .sort('-createdAt');
        res.status(200).json({ success: true, count: complaints.length, data: complaints });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete complaint
// @route   DELETE /api/admin/complaints/:id
// @access  Private (Admin only)
exports.deleteComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findByIdAndDelete(req.params.id);
        if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
