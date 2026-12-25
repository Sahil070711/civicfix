const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const io = require('socket.io-client');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const BASE_URL = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

const results = [];

function record(testName, passed, details = '') {
    results.push({ testName, passed, details });
    const symbol = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} - ${testName} ${details ? '(' + details + ')' : ''}`);
}

async function apiRequest(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const res = await fetch(url, options);
    let data;
    try {
        data = await res.json();
    } catch {
        data = null;
    }
    return { status: res.status, ok: res.ok, data };
}

async function runAcceptanceTests() {
    if (process.env.NODE_ENV === 'production') {
        console.error('REFUSED: test_acceptance.js must never be executed in production.');
        process.exit(1);
    }
    console.log('====================================================');
    console.log('CIVICFIX PHASE 10: FINAL ACCEPTANCE TESTS');
    console.log('====================================================\n');

    await mongoose.connect(process.env.MONGO_URI);
    const User = require('./models/User');
    const Department = require('./models/Department');
    const Complaint = require('./models/Complaint');
    const Notification = require('./models/Notification');

    console.log('--- Step 0: Initializing Database & Roles ---');
    // 1. Ensure Road and Water departments exist
    let roadDept = await Department.findOne({ name: 'Road Department' });
    if (!roadDept) {
        roadDept = await Department.create({ name: 'Road Department', description: 'Handles roads and potholes' });
    }
    let waterDept = await Department.findOne({ name: 'Water Department' });
    if (!waterDept) {
        waterDept = await Department.create({ name: 'Water Department', description: 'Handles water leakage' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // 2. Setup Citizen User
    let citizenUser = await User.findOne({ email: 'citizen.test@civicfix.com' });
    if (!citizenUser) {
        citizenUser = await User.create({
            name: 'John Citizen',
            email: 'citizen.test@civicfix.com',
            password: hashedPassword,
            role: 'citizen'
        });
    }

    // 3. Setup Road Authority User
    let roadAuthUser = await User.findOne({ email: 'road.auth@civicfix.com' });
    if (!roadAuthUser) {
        roadAuthUser = await User.create({
            name: 'Road Inspector Alex',
            email: 'road.auth@civicfix.com',
            password: hashedPassword,
            role: 'authority',
            department: roadDept._id
        });
    } else {
        roadAuthUser.department = roadDept._id;
        await roadAuthUser.save();
    }

    // 4. Setup Water Authority User
    let waterAuthUser = await User.findOne({ email: 'water.auth@civicfix.com' });
    if (!waterAuthUser) {
        waterAuthUser = await User.create({
            name: 'Water Inspector Maya',
            email: 'water.auth@civicfix.com',
            password: hashedPassword,
            role: 'authority',
            department: waterDept._id
        });
    } else {
        waterAuthUser.department = waterDept._id;
        await waterAuthUser.save();
    }

    // 5. Setup Admin User
    let adminUser = await User.findOne({ email: 'admin.test@civicfix.com' });
    if (!adminUser) {
        adminUser = await User.create({
            name: 'System Admin',
            email: 'admin.test@civicfix.com',
            password: hashedPassword,
            role: 'admin'
        });
    }

    console.log('Database users and departments ready.\n');

    // ==========================================
    // 1. AUTHENTICATION TESTS
    // ==========================================
    console.log('--- Step 1: Authentication Tests ---');
    let citizenToken, roadAuthToken, waterAuthToken, adminToken;

    // 1.1 Citizen login
    const citizenLogin = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'citizen.test@civicfix.com', password: 'password123' })
    });
    citizenToken = citizenLogin.data?.token;
    record('Citizen login works', citizenLogin.status === 200 && citizenToken && citizenLogin.data?.user?.role === 'citizen');

    // 1.2 Road Authority login
    const roadAuthLogin = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'road.auth@civicfix.com', password: 'password123' })
    });
    roadAuthToken = roadAuthLogin.data?.token;
    record('Authority login works', roadAuthLogin.status === 200 && roadAuthToken && roadAuthLogin.data?.user?.role === 'authority');

    // Water authority login
    const waterAuthLogin = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'water.auth@civicfix.com', password: 'password123' })
    });
    waterAuthToken = waterAuthLogin.data?.token;

    // 1.3 Admin login
    const adminLogin = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin.test@civicfix.com', password: 'password123' })
    });
    adminToken = adminLogin.data?.token;
    record('Admin login works', adminLogin.status === 200 && adminToken && adminLogin.data?.user?.role === 'admin');

    // 1.4 Wrong credentials fail
    const wrongCreds = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'citizen.test@civicfix.com', password: 'wrongpassword' })
    });
    record('Wrong credentials fail', wrongCreds.status === 401, `Status: ${wrongCreds.status}`);

    // 1.5 Invalid JWT fails
    const invalidJwt = await apiRequest('/auth/me', {
        headers: { Authorization: 'Bearer invalid_garbage_token_12345' }
    });
    record('Invalid JWT fails', invalidJwt.status === 401, `Status: ${invalidJwt.status}`);

    // 1.6 Missing JWT fails
    const missingJwt = await apiRequest('/auth/me');
    record('Missing JWT fails', missingJwt.status === 401, `Status: ${missingJwt.status}`);

    // ==========================================
    // 2. SOCKET.IO EVENT VERIFICATION SETUP
    // ==========================================
    console.log('\n--- Step 2: Socket.io Connection & Room Setup ---');
    const citizenSocketEvents = [];
    const roadAuthSocketEvents = [];
    const adminSocketEvents = [];

    const citizenSocket = io(SOCKET_URL, { auth: { token: citizenToken } });
    const roadAuthSocket = io(SOCKET_URL, { auth: { token: roadAuthToken } });
    const adminSocket = io(SOCKET_URL, { auth: { token: adminToken } });

    await new Promise((resolve) => {
        let connected = 0;
        const check = () => {
            connected++;
            if (connected === 3) resolve();
        };
        citizenSocket.on('connect', check);
        roadAuthSocket.on('connect', check);
        adminSocket.on('connect', check);
    });

    citizenSocket.on('complaintCreated', (data) => citizenSocketEvents.push({ event: 'complaintCreated', data }));
    citizenSocket.on('complaintAssigned', (data) => citizenSocketEvents.push({ event: 'complaintAssigned', data }));
    citizenSocket.on('complaintStatusUpdated', (data) => citizenSocketEvents.push({ event: 'complaintStatusUpdated', data }));

    roadAuthSocket.on('complaintCreated', (data) => roadAuthSocketEvents.push({ event: 'complaintCreated', data }));
    roadAuthSocket.on('complaintAssigned', (data) => roadAuthSocketEvents.push({ event: 'complaintAssigned', data }));
    roadAuthSocket.on('complaintStatusUpdated', (data) => roadAuthSocketEvents.push({ event: 'complaintStatusUpdated', data }));

    adminSocket.on('complaintCreated', (data) => adminSocketEvents.push({ event: 'complaintCreated', data }));
    adminSocket.on('complaintAssigned', (data) => adminSocketEvents.push({ event: 'complaintAssigned', data }));
    adminSocket.on('complaintStatusUpdated', (data) => adminSocketEvents.push({ event: 'complaintStatusUpdated', data }));

    record('Socket.io connections established for Citizen, Road Authority, Admin', true);

    // ==========================================
    // 3. CITIZEN CREATES POTHOLE COMPLAINT
    // ==========================================
    console.log('\n--- Step 3: Citizen Creates Pothole Complaint ---');
    const dummyImageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const imageBlob = new Blob([dummyImageBytes], { type: 'image/png' });

    const formData = new FormData();
    formData.append('title', 'Dangerous Pothole on Main Highway');
    formData.append('description', 'Severe pothole near junction causing vehicle damage.');
    formData.append('category', 'Pothole');
    formData.append('latitude', '28.6139');
    formData.append('longitude', '77.2090');
    formData.append('address', 'Highway Junction, Block B');
    formData.append('force', 'true');
    formData.append('image', imageBlob, 'pothole.png');

    const createRes = await apiRequest('/complaints', {
        method: 'POST',
        headers: { Authorization: `Bearer ${citizenToken}` },
        body: formData
    });

    const createdComplaint = createRes.data?.data;
    const complaintId = createdComplaint?._id;

    record('Citizen creates pothole complaint', createRes.status === 201 && !!complaintId);
    record('Complaint created with status "Reported"', createdComplaint?.status === 'Reported', `Status: ${createdComplaint?.status}`);
    record('Complaint automatically routed to Road Department', createdComplaint?.department?.toString() === roadDept._id.toString());
    record('Complaint issue photo uploaded to Cloudinary', createdComplaint?.images?.[0]?.includes('cloudinary'), `URL: ${createdComplaint?.images?.[0]}`);

    // Wait 1s for socket events
    await new Promise(r => setTimeout(r, 1000));

    const citizenGotCreate = citizenSocketEvents.some(e => e.event === 'complaintCreated' && e.data?._id === complaintId);
    const roadAuthGotCreate = roadAuthSocketEvents.some(e => e.event === 'complaintCreated' && e.data?._id === complaintId);
    const adminGotCreate = adminSocketEvents.some(e => e.event === 'complaintCreated' && e.data?._id === complaintId);

    record('Socket.io: Citizen received complaintCreated event', citizenGotCreate);
    record('Socket.io: Road Authority received complaintCreated in Department Room', roadAuthGotCreate);
    record('Socket.io: Admin received complaintCreated in Role Room', adminGotCreate);

    // Notifications verification
    const cNotif = await Notification.findOne({ user: citizenUser._id, relatedComplaint: complaintId, type: 'complaint_created' });
    const rNotif = await Notification.findOne({ user: roadAuthUser._id, relatedComplaint: complaintId, type: 'new_complaint' });
    record('Database Notification: Citizen received creation confirmation', !!cNotif, cNotif?.message);
    record('Database Notification: Road Authority notified of new complaint in department', !!rNotif, rNotif?.message);

    // ==========================================
    // 4. CITIZEN RESTRICTIONS & SECURITY VERIFICATION
    // ==========================================
    console.log('\n--- Step 4: Citizen Role Restrictions & Enforcement ---');
    // Citizen cannot assign complaints
    const citizenAssign = await apiRequest(`/authority/complaints/${complaintId}/assign`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${citizenToken}` }
    });
    record('Citizen cannot access authority assign API (403 Forbidden)', citizenAssign.status === 403, `Status: ${citizenAssign.status}`);

    // Citizen cannot update complaint status
    const citizenUpdateStatus = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${citizenToken}` },
        body: JSON.stringify({ status: 'In Progress' })
    });
    record('Citizen cannot update complaint status (403 Forbidden)', citizenUpdateStatus.status === 403, `Status: ${citizenUpdateStatus.status}`);

    // Citizen cannot access Admin APIs
    const citizenAdminAnalytics = await apiRequest('/admin/analytics', {
        headers: { Authorization: `Bearer ${citizenToken}` }
    });
    record('Citizen cannot access Admin analytics API (403 Forbidden)', citizenAdminAnalytics.status === 403, `Status: ${citizenAdminAnalytics.status}`);

    const citizenAdminUsers = await apiRequest('/admin/users', {
        headers: { Authorization: `Bearer ${citizenToken}` }
    });
    record('Citizen cannot access Admin users API (403 Forbidden)', citizenAdminUsers.status === 403, `Status: ${citizenAdminUsers.status}`);

    // ==========================================
    // 5. ROAD AUTHORITY SEES COMPLAINT & ISOLATION
    // ==========================================
    console.log('\n--- Step 5: Road Authority Sees Complaint & Department Isolation ---');
    const roadComplaints = await apiRequest('/authority/complaints', {
        headers: { Authorization: `Bearer ${roadAuthToken}` }
    });
    const foundInRoad = roadComplaints.data?.data?.some(c => c._id === complaintId);
    record('Road authority sees complaint in Road Department dashboard', foundInRoad, `Count: ${roadComplaints.data?.count}`);

    const waterComplaints = await apiRequest('/authority/complaints', {
        headers: { Authorization: `Bearer ${waterAuthToken}` }
    });
    const foundInWater = waterComplaints.data?.data?.some(c => c._id === complaintId);
    record('Water authority CANNOT see Road complaint (Authority Isolation)', !foundInWater);

    // Water authority attempts to assign Road complaint -> MUST FAIL (403)
    const waterAssign = await apiRequest(`/authority/complaints/${complaintId}/assign`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${waterAuthToken}` }
    });
    record('Water authority cannot assign Road complaints (Department Barrier enforced)', waterAssign.status === 403, `Status: ${waterAssign.status}`);

    // ==========================================
    // 6. ROAD AUTHORITY ASSIGNS COMPLAINT
    // ==========================================
    console.log('\n--- Step 6: Road Authority Assigns Complaint ---');
    const assignRes = await apiRequest(`/authority/complaints/${complaintId}/assign`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${roadAuthToken}` }
    });
    const assignedStatus = assignRes.data?.data?.status;
    const assignedAuthId = assignRes.data?.data?.assignedAuthority;

    record('Road authority assigns complaint successfully', assignRes.status === 200);
    record('Status transitions to "Assigned"', assignedStatus === 'Assigned', `Status: ${assignedStatus}`);
    record('Assigned authority recorded as Road Inspector Alex', assignedAuthId === roadAuthUser._id.toString());

    await new Promise(r => setTimeout(r, 1000));
    const citizenGotAssigned = citizenSocketEvents.some(e => e.event === 'complaintAssigned' && e.data?._id === complaintId);
    record('Socket.io: Citizen received complaintAssigned event', citizenGotAssigned);

    const assignNotif = await Notification.findOne({ user: citizenUser._id, relatedComplaint: complaintId, type: 'complaint_assigned' });
    record('Database Notification: Citizen notified of assignment', !!assignNotif, assignNotif?.message);

    // ==========================================
    // 7. STATUS TRANSITION TO IN PROGRESS
    // ==========================================
    console.log('\n--- Step 7: Transition to In Progress ---');
    // Attempt invalid transition directly to Resolved
    const skipToResolved = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${roadAuthToken}` },
        body: JSON.stringify({ status: 'Resolved' })
    });
    record('Invalid transition directly from Assigned to Resolved rejected (400)', skipToResolved.status === 400, `Status: ${skipToResolved.status}`);

    // Another authority attempts to change status -> 403
    const unauthorizedStatusChange = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${waterAuthToken}` },
        body: JSON.stringify({ status: 'In Progress' })
    });
    record('Unauthorized authority cannot update status (403)', unauthorizedStatusChange.status === 403, `Status: ${unauthorizedStatusChange.status}`);

    // Valid transition: Assigned -> In Progress
    const inProgressRes = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${roadAuthToken}` },
        body: JSON.stringify({ status: 'In Progress' })
    });
    record('Status successfully transitions to "In Progress"', inProgressRes.status === 200 && inProgressRes.data?.data?.status === 'In Progress');

    await new Promise(r => setTimeout(r, 1000));
    const citizenGotInProgress = citizenSocketEvents.some(e => e.event === 'complaintStatusUpdated' && e.data?.status === 'In Progress');
    record('Socket.io: Citizen received complaintStatusUpdated ("In Progress")', citizenGotInProgress);

    // ==========================================
    // 8. AUTHORITY RESOLVES WITH PROOF UPLOAD
    // ==========================================
    console.log('\n--- Step 8: Authority Uploads Proof & Resolves ---');
    // Attempt resolve without proof
    const resolveNoProof = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${roadAuthToken}` },
        body: JSON.stringify({ status: 'Resolved' })
    });
    record('Resolve without proof image rejected (400 Proof Required)', resolveNoProof.status === 400, `Status: ${resolveNoProof.status}`);

    // Valid resolution with proof image upload
    const proofBlob = new Blob([dummyImageBytes], { type: 'image/png' });
    const proofForm = new FormData();
    proofForm.append('status', 'Resolved');
    proofForm.append('resolutionImage', proofBlob, 'pothole_repaired.png');

    const resolveRes = await apiRequest(`/authority/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${roadAuthToken}` },
        body: proofForm
    });

    const finalStatus = resolveRes.data?.data?.status;
    const resolutionImgUrl = resolveRes.data?.data?.resolutionImage;

    record('Authority uploads resolution proof and resolves complaint', resolveRes.status === 200 && finalStatus === 'Resolved');
    record('Resolution proof image uploaded and stored in Cloudinary', !!resolutionImgUrl && resolutionImgUrl.includes('cloudinary'), `URL: ${resolutionImgUrl}`);

    await new Promise(r => setTimeout(r, 1000));
    const citizenGotResolved = citizenSocketEvents.some(e => e.event === 'complaintStatusUpdated' && e.data?.status === 'Resolved');
    record('Socket.io: Citizen received complaintStatusUpdated ("Resolved")', citizenGotResolved);

    // ==========================================
    // 9. CITIZEN RECEIVES NOTIFICATIONS & SEES PROOF
    // ==========================================
    console.log('\n--- Step 9: Citizen Notifications & Resolution Verification ---');
    const citizenNotifications = await apiRequest('/notifications', {
        headers: { Authorization: `Bearer ${citizenToken}` }
    });
    const notifs = citizenNotifications.data?.data || [];
    const relatedNotifs = notifs.filter(n => n.relatedComplaint?._id?.toString() === complaintId.toString() || n.relatedComplaint === complaintId.toString());

    record('Citizen receives full notification lifecycle (Created, Assigned, Status Updates)', relatedNotifs.length >= 3, `Count: ${relatedNotifs.length}`);

    // Citizen views complaint details
    const complaintDetails = await apiRequest(`/complaints/${complaintId}`);
    const details = complaintDetails.data?.data;
    record('Citizen views complaint: Status is "Resolved"', details?.status === 'Resolved');
    record('Citizen views complaint: Original photo is preserved', details?.images?.length > 0);
    record('Citizen views complaint: Resolution proof is visible and accessible', !!details?.resolutionImage && details?.resolutionImage.includes('cloudinary'));

    // ==========================================
    // 10. ADMIN SEES COMPLAINT IN ANALYTICS
    // ==========================================
    console.log('\n--- Step 10: Admin System-Wide Analytics & Management ---');
    const analyticsRes = await apiRequest('/admin/analytics', {
        headers: { Authorization: `Bearer ${adminToken}` }
    });
    const analytics = analyticsRes.data?.data;

    record('Admin accesses system-wide analytics API', analyticsRes.status === 200);
    record('Analytics: Total complaints counted', analytics?.totalComplaints >= 1, `Total: ${analytics?.totalComplaints}`);
    record('Analytics: Resolved complaints reflects resolution', analytics?.resolvedComplaints >= 1, `Resolved: ${analytics?.resolvedComplaints}`);
    record('Analytics: Pothole category reflected in category breakdown', analytics?.byCategory?.some(c => c._id === 'Pothole'));
    record('Analytics: Resolved status reflected in status breakdown', analytics?.byStatus?.some(s => s._id === 'Resolved'));

    const adminComplaints = await apiRequest('/admin/complaints', {
        headers: { Authorization: `Bearer ${adminToken}` }
    });
    const adminFound = adminComplaints.data?.data?.some(c => c._id === complaintId);
    record('Admin sees the complaint in global master list', adminFound, `Global count: ${adminComplaints.data?.count}`);

    // Authority cannot access Admin analytics
    const authAdminAccess = await apiRequest('/admin/analytics', {
        headers: { Authorization: `Bearer ${roadAuthToken}` }
    });
    record('Authority cannot access Admin analytics (403 Forbidden)', authAdminAccess.status === 403, `Status: ${authAdminAccess.status}`);

    // Cleanup Sockets & Connection
    citizenSocket.disconnect();
    roadAuthSocket.disconnect();
    adminSocket.disconnect();
    await mongoose.disconnect();

    console.log('\n====================================================');
    console.log('ACCEPTANCE TEST SUMMARY');
    console.log('====================================================');
    const passedCount = results.filter(r => r.passed).length;
    const failedCount = results.filter(r => !r.passed).length;
    console.log(`Passed: ${passedCount} / ${results.length}`);
    console.log(`Failed: ${failedCount} / ${results.length}`);
    console.log(`Final Result: ${failedCount === 0 ? 'ALL FEATURES PASSED ✅' : 'SOME CHECKS FAILED ❌'}`);
    console.log('====================================================\n');

    process.exit(failedCount === 0 ? 0 : 1);
}

runAcceptanceTests().catch(err => {
    console.error('Acceptance test runner fatal exception:', err);
    process.exit(1);
});
