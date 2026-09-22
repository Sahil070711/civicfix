const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI;
        if (!uri) {
            console.warn('MongoDB URI is not defined. Skipping database connection for Phase 0.');
            return;
        }

        const conn = await mongoose.connect(uri);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        
        // Ensure standard municipal departments are seeded
        const { seedDepartments } = require('./seedDepartments');
        await seedDepartments();
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
