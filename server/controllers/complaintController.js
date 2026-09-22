const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { cloudinary } = require('../config/cloudinary');
const streamifier = require('streamifier');
const { getIO } = require('../sockets/socket');

// @desc    Create a new complaint
// @route   POST /api/complaints
// @access  Private (Citizen only)
exports.createComplaint = async (req, res) => {
    try {
        const { title, description, category, latitude, longitude, address, force } = req.body;

        // Validation
        if (!title || !description || !category || !latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'Please provide all required fields including location.' });
        }

        // Duplicate Check
        if (!force) {
            const rad = 0.1 / 6378; // 100 meters
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const duplicates = await Complaint.find({
                category: new RegExp(`^${category}$`, 'i'),
                createdAt: { $gte: sevenDaysAgo },
                location: {
                    $geoWithin: {
                        $centerSphere: [[parseFloat(longitude), parseFloat(latitude)], rad]
                    }
                }
            });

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
        const cleanCat = category.trim();

        // 1. Direct name match (e.g. 'Road Department' or exact name)
        let department = await Department.findOne({ name: new RegExp(`^${cleanCat.replace('&', '\\&')}$`, 'i') });

        // 2. Keyword & Alias mapping
        if (!department) {
            const lowerCat = cleanCat.toLowerCase();
            const deptKeywords = [
                {
                    deptNames: ['Electricity Department', 'Electricity', 'Electrical'],
                    keywords: ['electricity', 'streetlight', 'street light', 'light', 'lamp', 'power', 'electrical', 'wire', 'wiring', 'transformer', 'pole']
                },
                {
                    deptNames: ['Road Department', 'Road', 'Roads'],
                    keywords: ['road', 'roads', 'pothole', 'potholes', 'road damage', 'pavement', 'footpath', 'sidewalk', 'asphalt', 'divider']
                },
                {
                    deptNames: ['Water Department', 'Water', 'Water Supply'],
                    keywords: ['water', 'water leakage', 'pipe', 'pipeline', 'leakage', 'leak', 'water supply', 'contamination', 'drinking water']
                },
                {
                    deptNames: ['Sanitation Department', 'Sanitation', 'Waste Management'],
                    keywords: ['garbage', 'waste', 'trash', 'sanitation', 'dump', 'dumping', 'rubbish', 'dustbin', 'litter', 'cleaning', 'cleanliness']
                },
                {
                    deptNames: ['Traffic & Transport Department', 'Traffic', 'Transport'],
                    keywords: ['traffic', 'traffic signal', 'traffic light', 'signal', 'signals', 'signboard', 'road sign', 'signage', 'zebra crossing']
                },
                {
                    deptNames: ['Public Health & Drainage Department', 'Health & Drainage', 'Drainage', 'Public Health'],
                    keywords: ['drain', 'drainage', 'sewage', 'sewer', 'gutter', 'open drain', 'stagnant water', 'pest', 'mosquito', 'public health']
                }
            ];

            for (const group of deptKeywords) {
                const isMatch = group.keywords.some(kw => lowerCat === kw || lowerCat.includes(kw) || kw.includes(lowerCat));
                if (isMatch) {
                    department = await Department.findOne({
                        name: { $in: group.deptNames.map(n => new RegExp(`^${n.replace('&', '\\&')}$`, 'i')) }
                    });
                    if (department) break;
                }
            }
        }

        // 3. Fallback: partial match against department names
        if (!department) {
            department = await Department.findOne({
                name: new RegExp(cleanCat.split(' ')[0], 'i')
            });
        }

        if (department) {
            departmentId = department._id;
        }

        let imageUrl = null;
        // Upload image to Cloudinary if provided
        if (req.file) {
            const streamUpload = (req) => {
                return new Promise((resolve, reject) => {
                    let stream = cloudinary.uploader.upload_stream(
                        { folder: 'civicfix/complaints' },
                        (error, result) => {
                            if (result) {
                                resolve(result);
                            } else {
                                reject(error);
                            }
                        }
                    );
                    streamifier.createReadStream(req.file.buffer).pipe(stream);
                });
            };

            const result = await streamUpload(req);
            imageUrl = result.secure_url;
        }

        const complaint = await Complaint.create({
            title,
            description,
            category,
            images: imageUrl ? [imageUrl] : [],
            location: {
                type: 'Point',
                coordinates: [parseFloat(longitude), parseFloat(latitude)],
            },
            address,
            createdBy: req.user.id,
            department: departmentId,
            // status defaults to 'Reported' automatically in the schema
        });

        // Create Notification for the Citizen
        await Notification.create({
            user: req.user.id,
            message: `Your complaint "${complaint.title}" has been successfully submitted.`,
            type: 'complaint_created',
            relatedComplaint: complaint._id
        });

        // Notify Department Authorities if department is matched
        if (departmentId) {
            const authorities = await User.find({ department: departmentId, role: 'authority' });
            if (authorities.length > 0) {
                const notifications = authorities.map(auth => ({
                    user: auth._id,
                    message: `A new complaint "${complaint.title}" has been reported in your department.`,
                    type: 'new_complaint',
                    relatedComplaint: complaint._id
                }));
                await Notification.insertMany(notifications);
            }
        }

        // Emit real-time events to targeted rooms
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
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Public
exports.getComplaints = async (req, res) => {
    try {
        let query;

        // Copy req.query
        const reqQuery = { ...req.query };

        // Fields to exclude from filtering
        const removeFields = ['sort', 'page', 'limit'];
        removeFields.forEach(param => delete reqQuery[param]);

        query = Complaint.find(reqQuery);

        // Sort
        if (req.query.sort) {
            const sortBy = req.query.sort.split(',').join(' ');
            query = query.sort(sortBy);
        } else {
            query = query.sort('-createdAt');
        }

        // Pagination
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const skip = (page - 1) * limit;

        query = query.skip(skip).limit(limit);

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

// @desc    Get single complaint
// @route   GET /api/complaints/:id
// @access  Public
exports.getComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id).populate('department').populate('createdBy', 'name');
        
        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found' });
        }

        res.status(200).json({
            success: true,
            data: complaint
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get complaints within a radius
// @route   GET /api/complaints/nearby
// @access  Public
exports.getNearbyComplaints = async (req, res) => {
    try {
        const { latitude, longitude, radius } = req.query;
        
        if (!latitude || !longitude || !radius) {
            return res.status(400).json({ success: false, message: 'Please provide latitude, longitude, and radius (in km).' });
        }

        // Calc radius using radians (Earth radius is 6378 km)
        const rad = radius / 6378;

        const complaints = await Complaint.find({
            location: {
                $geoWithin: {
                    $centerSphere: [[parseFloat(longitude), parseFloat(latitude)], rad]
                }
            }
        });

        res.status(200).json({
            success: true,
            count: complaints.length,
            data: complaints
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Upvote or remove upvote from a complaint
// @route   POST /api/complaints/:id/upvote
// @access  Private
exports.upvoteComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ success: false, message: 'Complaint not found' });
        }

        // Check if user already upvoted
        const index = complaint.upvotes.indexOf(req.user.id);
        
        if (index === -1) {
            // Not upvoted yet, add upvote
            complaint.upvotes.push(req.user.id);
        } else {
            // Already upvoted, remove upvote
            complaint.upvotes.splice(index, 1);
        }

        await complaint.save();

        res.status(200).json({
            success: true,
            upvoteCount: complaint.upvotes.length,
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
