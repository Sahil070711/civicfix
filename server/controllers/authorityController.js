const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const { cloudinary } = require('../config/cloudinary');
const streamifier = require('streamifier');
const { getIO } = require('../sockets/socket');

// @desc    Get all complaints for the authority's department
// @route   GET /api/authority/complaints
// @access  Private (Authority only)
exports.getDepartmentComplaints = async (req, res) => {
    try {
        if (!req.user.department) {
            return res.status(400).json({ success: false, message: 'Authority is not assigned to any department.' });
        }

        let query = Complaint.find({ department: req.user.department });

        // Pagination and Sorting
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const skip = (page - 1) * limit;

        if (req.query.sort) {
            const sortBy = req.query.sort.split(',').join(' ');
            query = query.sort(sortBy);
        } else {
            query = query.sort('-createdAt');
        }

        query = query.skip(skip).limit(limit).populate('createdBy', 'name');
        
        const complaints = await query;

        res.status(200).json({
            success: true,
            count: complaints.length,
            pagination: { page, limit },
            data: complaints
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Assign a complaint to the current authority
// @route   PUT /api/authority/complaints/:id/assign
// @access  Private (Authority only)
exports.assignComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found.' });
        }

        // Must belong to authority's department
        if (complaint.department && complaint.department.toString() !== req.user.department.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to manage complaints outside your department.' });
        }

        // Validate state
        if (complaint.status !== 'Reported') {
            return res.status(400).json({ success: false, message: `Cannot assign. Current status is ${complaint.status}.` });
        }

        complaint.assignedAuthority = req.user.id;
        complaint.status = 'Assigned';
        await complaint.save();

        // Create Notification
        await Notification.create({
            user: complaint.createdBy,
            message: `Your complaint "${complaint.title}" has been assigned to an authority.`,
            type: 'complaint_assigned',
            relatedComplaint: complaint._id
        });

        // Emit socket event
        getIO().to(`user_${complaint.createdBy}`).emit('complaintAssigned', complaint);
        if (complaint.department) {
            getIO().to(`department_${complaint.department}`).emit('complaintAssigned', complaint);
        }
        getIO().to('role_admin').emit('complaintAssigned', complaint);

        res.status(200).json({
            success: true,
            data: complaint
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update complaint status
// @route   PUT /api/authority/complaints/:id/status
// @access  Private (Authority only)
exports.updateComplaintStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found.' });
        }

        // Must belong to authority's department
        if (complaint.department && complaint.department.toString() !== req.user.department.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to manage complaints outside your department.' });
        }

        // Verify assignment
        if (complaint.assignedAuthority && complaint.assignedAuthority.toString() !== req.user.id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized. Complaint is assigned to another authority.' });
        }

        // Must be assigned to someone before updating status (except assigning, which is a different route)
        if (!complaint.assignedAuthority) {
             return res.status(403).json({ success: false, message: 'Not authorized. Complaint must be assigned to you first.' });
        }

        // Validate state transitions
        const currentStatus = complaint.status;
        const validTransitions = {
            'Reported': ['Assigned'],
            'Assigned': ['In Progress'],
            'In Progress': ['Resolved']
        };

        if (!validTransitions[currentStatus] || !validTransitions[currentStatus].includes(status)) {
            return res.status(400).json({ 
                success: false, 
                message: `Invalid status transition from ${currentStatus} to ${status}.` 
            });
        }

        // Resolution logic
        if (status === 'Resolved') {
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'Resolution image proof is required when marking as Resolved.' });
            }

            // Upload image to Cloudinary
            const streamUpload = (req) => {
                return new Promise((resolve, reject) => {
                    let stream = cloudinary.uploader.upload_stream(
                        { folder: 'civicfix/resolutions' },
                        (error, result) => {
                            if (result) resolve(result);
                            else reject(error);
                        }
                    );
                    streamifier.createReadStream(req.file.buffer).pipe(stream);
                });
            };

            const result = await streamUpload(req);
            complaint.resolutionImage = result.secure_url;
        }

        complaint.status = status;
        await complaint.save();

        // Create Notification
        await Notification.create({
            user: complaint.createdBy,
            message: `The status of your complaint "${complaint.title}" has been updated to: ${status}.`,
            type: 'status_update',
            relatedComplaint: complaint._id
        });

        // Emit socket event
        getIO().to(`user_${complaint.createdBy}`).emit('complaintStatusUpdated', complaint);
        if (complaint.department) {
            getIO().to(`department_${complaint.department}`).emit('complaintStatusUpdated', complaint);
        }
        getIO().to('role_admin').emit('complaintStatusUpdated', complaint);

        res.status(200).json({
            success: true,
            data: complaint
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
