const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { cloudinary } = require('../config/cloudinary');
const streamifier = require('streamifier');
const { getIO } = require('../sockets/socket');
const {
    escapeRegex,
    isValidObjectId,
    isValidCoordinate,
    sanitizeSort,
    clampPagination,
} = require('../utils/validators');

const ALLOWED_STATUSES = new Set(['Reported', 'Assigned', 'In Progress', 'Resolved']);
const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'status', 'category', 'title'];

// @desc    Create a new complaint
// @route   POST /api/complaints
// @access  Private (Citizen only)
exports.createComplaint = async (req, res, next) => {
    try {
        const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
        const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
        const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';
        const address = typeof req.body.address === 'string' ? req.body.address.trim() : '';
        const { latitude, longitude } = req.body;
        const force = req.body.force === true || req.body.force === 'true';

        if (!title || !description || !category || latitude === undefined || longitude === undefined || latitude === '' || longitude === '') {
            return res.status(400).json({ success: false, message: 'Please provide all required fields including location.' });
        }
        if (title.length < 3 || title.length > 150) {
            return res.status(400).json({ success: false, message: 'Title must be between 3 and 150 characters.' });
        }
        if (description.length < 10 || description.length > 3000) {
            return res.status(400).json({ success: false, message: 'Description must be between 10 and 3000 characters.' });
        }
        if (category.length > 100 || address.length > 300) {
            return res.status(400).json({ success: false, message: 'Category or address exceeds maximum allowed length.' });
        }
        if (!isValidCoordinate(latitude, longitude)) {
            return res.status(400).json({ success: false, message: 'Invalid latitude or longitude coordinates.' });
        }

        const latNum = parseFloat(latitude);
        const lngNum = parseFloat(longitude);

        // Duplicate Check
        if (!force) {
            const rad = 0.1 / 6378; // 100 meters
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const duplicates = await Complaint.find({
                category: new RegExp(`^${escapeRegex(category)}$`, 'i'),
                createdAt: { $gte: sevenDaysAgo },
                location: {
                    $geoWithin: {
                        $centerSphere: [[lngNum, latNum], rad],
                    },
                },
            }).select('title category status createdAt address');

            if (duplicates.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Possible duplicate complaints found nearby. Pass force=true to bypass.',
                    possibleDuplicates: duplicates,
                });
            }
        }

        // Determine department based on category
        let departmentId = null;

        // 1. Direct name match (escaped regex)
        let department = await Department.findOne({ name: new RegExp(`^${escapeRegex(category)}$`, 'i') });

        // 2. Keyword & Alias mapping
        if (!department) {
            const lowerCat = category.toLowerCase();
            const deptKeywords = [
                {
                    deptNames: ['Electricity Department', 'Electricity', 'Electrical'],
                    keywords: ['electricity', 'streetlight', 'street light', 'light', 'lamp', 'power', 'electrical', 'wire', 'wiring', 'transformer', 'pole'],
                },
                {
                    deptNames: ['Road Department', 'Road', 'Roads'],
                    keywords: ['road', 'roads', 'pothole', 'potholes', 'road damage', 'pavement', 'footpath', 'sidewalk', 'asphalt', 'divider'],
                },
                {
                    deptNames: ['Water Department', 'Water', 'Water Supply'],
                    keywords: ['water', 'water leakage', 'pipe', 'pipeline', 'leakage', 'leak', 'water supply', 'contamination', 'drinking water'],
                },
                {
                    deptNames: ['Sanitation Department', 'Sanitation', 'Waste Management'],
                    keywords: ['garbage', 'waste', 'trash', 'sanitation', 'dump', 'dumping', 'rubbish', 'dustbin', 'litter', 'cleaning', 'cleanliness'],
                },
                {
                    deptNames: ['Traffic & Transport Department', 'Traffic', 'Transport'],
                    keywords: ['traffic', 'traffic signal', 'traffic light', 'signal', 'signals', 'signboard', 'road sign', 'signage', 'zebra crossing'],
                },
                {
                    deptNames: ['Public Health & Drainage Department', 'Health & Drainage', 'Drainage', 'Public Health'],
                    keywords: ['drain', 'drainage', 'sewage', 'sewer', 'gutter', 'open drain', 'stagnant water', 'pest', 'mosquito', 'public health'],
                },
            ];

            for (const group of deptKeywords) {
                const isMatch = group.keywords.some((kw) => lowerCat === kw || lowerCat.includes(kw) || kw.includes(lowerCat));
                if (isMatch) {
                    department = await Department.findOne({
                        name: { $in: group.deptNames.map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i')) },
                    });
                    if (department) break;
                }
            }
        }

        // 3. Fallback: escaped partial match against first token
        if (!department) {
            const firstToken = category.split(/\s+/)[0];
            if (firstToken && firstToken.length >= 3) {
                department = await Department.findOne({
                    name: new RegExp(escapeRegex(firstToken), 'i'),
                });
            }
        }

        if (department) {
            departmentId = department._id;
        }

        let imageUrl = null;
        if (req.file) {
            const streamUpload = (buffer) => {
                return new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        { folder: 'civicfix/complaints', resource_type: 'image' },
                        (error, result) => {
                            if (result) resolve(result);
                            else reject(error);
                        }
                    );
                    streamifier.createReadStream(buffer).pipe(stream);
                });
            };

            const result = await streamUpload(req.file.buffer);
            imageUrl = result.secure_url;
        }

        const complaint = await Complaint.create({
            title,
            description,
            category,
            images: imageUrl ? [imageUrl] : [],
            location: {
                type: 'Point',
                coordinates: [lngNum, latNum],
            },
            address,
            createdBy: req.user.id,
            department: departmentId,
        });

        await Notification.create({
            user: req.user.id,
            message: `Your complaint "${complaint.title}" has been successfully submitted.`,
            type: 'complaint_created',
            relatedComplaint: complaint._id,
        });

        if (departmentId) {
            const authorities = await User.find({ department: departmentId, role: 'authority' }).select('_id');
            if (authorities.length > 0) {
                const notifications = authorities.map((auth) => ({
                    user: auth._id,
                    message: `A new complaint "${complaint.title}" has been reported in your department.`,
                    type: 'new_complaint',
                    relatedComplaint: complaint._id,
                }));
                await Notification.insertMany(notifications);
            }
        }

        getIO().to(`user_${req.user.id}`).emit('complaintCreated', complaint);
        if (departmentId) {
            getIO().to(`department_${departmentId}`).emit('complaintCreated', complaint);
        }
        getIO().to('role_admin').emit('complaintCreated', complaint);

        res.status(201).json({
            success: true,
            data: complaint,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all complaints (strictly whitelisted filters to prevent NoSQL injection)
// @route   GET /api/complaints
// @access  Public
exports.getComplaints = async (req, res, next) => {
    try {
        const filter = {};

        if (typeof req.query.status === 'string' && ALLOWED_STATUSES.has(req.query.status)) {
            filter.status = req.query.status;
        }
        if (typeof req.query.category === 'string' && req.query.category.trim()) {
            filter.category = new RegExp(`^${escapeRegex(req.query.category.trim())}$`, 'i');
        }
        if (req.query.department !== undefined) {
            if (!isValidObjectId(req.query.department)) {
                return res.status(400).json({ success: false, message: 'Invalid department ID filter.' });
            }
            filter.department = req.query.department;
        }
        if (req.query.createdBy !== undefined) {
            if (!isValidObjectId(req.query.createdBy)) {
                return res.status(400).json({ success: false, message: 'Invalid createdBy ID filter.' });
            }
            filter.createdBy = req.query.createdBy;
        }

        const sortBy = sanitizeSort(req.query.sort, ALLOWED_SORT_FIELDS, '-createdAt');
        const { page, limit, skip } = clampPagination(req.query.page, req.query.limit, 100);

        const complaints = await Complaint.find(filter)
            .sort(sortBy)
            .skip(skip)
            .limit(limit);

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

// @desc    Get single complaint
// @route   GET /api/complaints/:id
// @access  Public
exports.getComplaint = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
        }

        const complaint = await Complaint.findById(req.params.id)
            .populate('department', 'name description')
            .populate('createdBy', 'name');

        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found' });
        }

        res.status(200).json({
            success: true,
            data: complaint,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get complaints within a radius
// @route   GET /api/complaints/nearby
// @access  Public
exports.getNearbyComplaints = async (req, res, next) => {
    try {
        const { latitude, longitude, radius } = req.query;

        if (!latitude || !longitude || !radius) {
            return res.status(400).json({ success: false, message: 'Please provide latitude, longitude, and radius (in km).' });
        }
        if (!isValidCoordinate(latitude, longitude)) {
            return res.status(400).json({ success: false, message: 'Invalid latitude or longitude coordinates.' });
        }

        const radiusKm = Number(radius);
        if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
            return res.status(400).json({ success: false, message: 'Radius must be between 0 and 100 km.' });
        }

        const rad = radiusKm / 6378;

        const complaints = await Complaint.find({
            location: {
                $geoWithin: {
                    $centerSphere: [[parseFloat(longitude), parseFloat(latitude)], rad],
                },
            },
        }).limit(100);

        res.status(200).json({
            success: true,
            count: complaints.length,
            data: complaints,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Upvote or remove upvote from a complaint
// @route   POST /api/complaints/:id/upvote
// @access  Private
exports.upvoteComplaint = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid complaint ID.' });
        }

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found' });
        }

        const userIdStr = req.user.id.toString();
        const existingIndex = complaint.upvotes.findIndex((id) => id.toString() === userIdStr);

        if (existingIndex === -1) {
            complaint.upvotes.push(req.user.id);
        } else {
            complaint.upvotes.splice(existingIndex, 1);
        }

        await complaint.save();

        res.status(200).json({
            success: true,
            upvoteCount: complaint.upvotes.length,
            hasUpvoted: existingIndex === -1,
        });
    } catch (error) {
        next(error);
    }
};
