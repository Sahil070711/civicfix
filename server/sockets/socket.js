const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

module.exports = {
    init: (server) => {
        io = socketIo(server, {
            cors: {
                origin: '*',
                methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
            }
        });

        io.use(async (socket, next) => {
            const token = socket.handshake.auth?.token;
            if (!token) {
                return next(new Error('Authentication error: No token provided'));
            }
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const User = require('../models/User');
                const user = await User.findById(decoded.id);
                if (!user) {
                    return next(new Error('Authentication error: User not found'));
                }
                socket.user = {
                    id: user._id.toString(),
                    role: user.role,
                    department: user.department ? user.department.toString() : null
                };
                next();
            } catch (err) {
                next(new Error('Authentication error: Invalid token'));
            }
        });
        
        io.on('connection', (socket) => {
            console.log(`Socket Connected: ${socket.id} (User: ${socket.user.id})`);
            
            // Join personal private room
            socket.join(`user_${socket.user.id}`);
            
            // Join role-based room
            socket.join(`role_${socket.user.role}`);

            // Join department room if applicable
            if (socket.user.role === 'authority' && socket.user.department) {
                socket.join(`department_${socket.user.department}`);
            }
            
            socket.on('disconnect', () => {
                console.log(`Socket Disconnected: ${socket.id}`);
            });
        });
        
        return io;
    },
    getIO: () => {
        if (!io) {
            throw new Error('Socket.io is not initialized!');
        }
        return io;
    }
};
