const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
        },
        category: {
            type: String,
            required: true,
        },
        images: [
            {
                type: String, // URLs to the images
            },
        ],
        location: {
            type: {
                type: String,
                enum: ['Point'],
                default: 'Point',
                required: true,
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                required: true,
            },
        },
        address: {
            type: String,
        },
        status: {
            type: String,
            enum: ['Reported', 'Assigned', 'In Progress', 'Resolved'],
            default: 'Reported',
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        assignedAuthority: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
        },
        upvotes: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        }],
        resolutionImage: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

// Add geospatial index on the location field
complaintSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Complaint', complaintSchema);
