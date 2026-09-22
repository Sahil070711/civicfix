const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
        role: {
            type: String,
            enum: ['citizen', 'authority', 'admin'],
            default: 'citizen',
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
        },
    },
    {
        timestamps: true,
    }
);

userSchema.pre('save', function(next) {
    if (this.role === 'citizen' || this.role === 'admin') {
        this.department = undefined;
    }
    if (this.role === 'authority' && !this.department) {
        return next(new Error('Authority users must have a department reference'));
    }
    next();
});

module.exports = mongoose.model('User', userSchema);
