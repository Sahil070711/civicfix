const app = require('./app');
const http = require('http');
const { init } = require('./sockets/socket');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io with same allowed origins as Express CORS
init(server, app.allowedOrigins);

server.listen(PORT, () => {
    logger.info('Server started', { port: PORT, env: process.env.NODE_ENV || 'development' });
});

process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection', { error: reason?.message || String(reason) });
});

process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
    process.exit(1);
});
