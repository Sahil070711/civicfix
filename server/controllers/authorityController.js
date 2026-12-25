const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const { cloudinary } = require('../config/cloudinary');
const streamifier = require('streamifier');
const { getIO } = require('../sockets/socket');
const { isValidObjectId, sanitizeSort, clampPagination } = require('../utils/validators');

const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'status', 'category', 'title'];

// @desc    Get all complaints for the authority's department
// @route   GET /api/authority/complaints
// @access  Private (Authority only)
exports.getDepartmentComplaints = async (req, res, next) => {
    try {
        if (!req.user.department) {
            return res.status(400).json({ success: false, message: 'Authority is not assigned to any department.' });
        }

        const { page, limit, skip } = clampPagination(req.query.page, req.query.limit, 100);
        const sortBy = sanitizeSort(req.query.sort, ALLOWED_SORT_FIELDS, '-createdAt');

        const complaints = await Complaint.find({ department: req.user.department })
            .sort(sortBy)
            .skip(skip)
            .limit(limit)
            .populate('createdBy', 'name');

        res.status(200).json({
            success: true,
            count: complaints.length,
            pagination: { page, limit },
            data: complaints,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Assign a complaint to the current authority
// @route   PUT /api/authority/complaints/:id/assign
// @access  Private (Authority only)
exports.assignComplaint = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
        }
        if (!req.user.department) {
            return res.status(403).json({ success: false, message: 'Authority is not assigned to any department.' });
        }

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found.' });
        }

        if (!complaint.department || complaint.department.toString() !== req.user.department.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to manage complaints outside your department.' });
        }

        if (complaint.status !== 'Reported') {
            return res.status(400).json({ success: false, message: `Cannot assign. Current status is ${complaint.status}.` });
        }

        complaint.assignedAuthority = req.user.id;
        complaint.status = 'Assigned';
        await complaint.save();

        await Notification.create({
            user: complaint.createdBy,
            message: `Your complaint "${complaint.title}" has been assigned to an authority.`,
            type: 'complaint_assigned',
            relatedComplaint: complaint._id,
        });

        getIO().to(`user_${complaint.createdBy}`).emit('complaintAssigned', complaint);
        getIO().to(`department_${complaint.department}`).emit('complaintAssigned', complaint);
        getIO().to('role_admin').emit('complaintAssigned', complaint);

        res.status(200).json({
            success: true,
            data: complaint,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update complaint status
// @route   PUT /api/authority/complaints/:id/status
// @access  Private (Authority only)
exports.updateComplaintStatus = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
        }
        if (!req.user.department) {
            return res.status(403).json({ success: false, message: 'Authority is not assigned to any department.' });
        }

        const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found.' });
        }

        if (!complaint.department || complaint.department.toString() !== req.user.department.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to manage complaints outside your department.' });
        }

        if (!complaint.assignedAuthority) {
            return res.status(403).json({ success: false, message: 'Not authorized. Complaint must be assigned to you first.' });
        }

        if (complaint.assignedAuthority.toString() !== req.user.id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized. Complaint is assigned to another authority.' });
        }

        const validTransitions = {
            Reported: ['Assigned'],
            Assigned: ['In Progress'],
            'In Progress': ['Resolved'],
        };

        if (!validTransitions[complaint.status] || !validTransitions[complaint.status].includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status transition from ${complaint.status} to ${status}.`,
            });
        }

        if (status === 'Resolved') {
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'Resolution image proof is required when marking as Resolved.' });
            }

            const streamUpload = (buffer) => {
                return new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        { folder: 'civicfix/resolutions', resource_type: 'image' },
                        (error, result) => {
                            if (result) resolve(result);
                            else reject(error);
                        }
                    );
                    streamifier.createReadStream(buffer).pipe(stream);
                });
            };

            const result = await streamUpload(req.file.buffer);
            complaint.resolutionImage = result.secure_url;
        }

        complaint.status = status;
        await complaint.save();

        await Notification.create({
            user: complaint.createdBy,
            message: `The status of your complaint "${complaint.title}" has been updated to: ${status}.`,
            type: 'status_update',
            relatedComplaint: complaint._id,
        });

        getIO().to(`user_${complaint.createdBy}`).emit('complaintStatusUpdated', complaint);
        getIO().to(`department_${complaint.department}`).emit('complaintStatusUpdated', complaint);
        getIO().to('role_admin').emit('complaintStatusUpdated', complaint);

        res.status(200).json({
            success: true,
            data: complaint,
        });
    } catch (error) {
        next(error);
    }
};
