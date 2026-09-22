const mongoose = require('mongoose');
require('dotenv').config();

async function cleanUsers() {
    await mongoose.connect(process.env.MONGO_URI);
    const User = require('../models/User');
    const Complaint = require('../models/Complaint');
    const Notification = require('../models/Notification');

    const userRes = await User.deleteMany({ role: { $in: ['citizen', 'authority'] } });
    const compRes = await Complaint.deleteMany({});
    const notifRes = await Notification.deleteMany({});

    console.log('Successfully cleaned database:');
    console.log(`- Deleted ${userRes.deletedCount} users (citizens and authorities)`);
    console.log(`- Deleted ${compRes.deletedCount} complaints`);
    console.log(`- Deleted ${notifRes.deletedCount} notifications`);

    const remaining = await User.find().select('name email role');
    console.log('Remaining users (Admin preserved):', remaining);

    await mongoose.disconnect();
}

cleanUsers().catch(err => {
    console.error('Error cleaning users:', err);
    process.exit(1);
});
