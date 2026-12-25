const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

module.exports = {
    init: (server, allowedOrigins = []) => {
        const defaultOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'];
        const origins = allowedOrigins.length > 0
            ? allowedOrigins
            : (process.env.ALLOWED_ORIGINS
                ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
                : defaultOrigins);

        io = socketIo(server, {
            cors: {
                origin: origins,
                methods: ['GET', 'POST'],
                credentials: true,
            },
        });

        io.use(async (socket, next) => {
            const token = socket.handshake.auth?.token;
            if (!token || typeof token !== 'string') {
                return next(new Error('Authentication error: No token provided'));
            }
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET, {
                    algorithms: ['HS256'],
                });
                const User = require('../models/User');
                const user = await User.findById(decoded.id).select('-password');
                if (!user) {
                    return next(new Error('Authentication error: User not found'));
                }
                socket.user = {
                    id: user._id.toString(),
                    role: user.role,
                    department: user.department ? user.department.toString() : null,
                };
                next();
            } catch {
                next(new Error('Authentication error: Invalid token'));
            }
        });

        io.on('connection', (socket) => {
            // Join personal private room
            socket.join(`user_${socket.user.id}`);

            // Join role-based room
            socket.join(`role_${socket.user.role}`);

            // Join department room if applicable
            if (socket.user.role === 'authority' && socket.user.department) {
                socket.join(`department_${socket.user.department}`);
            }

            socket.on('disconnect', () => {
                // Connection closed cleanly
            });
        });

        return io;
    },
    getIO: () => {
        if (!io) {
            throw new Error('Socket.io is not initialized!');
        }
        return io;
    },
};
