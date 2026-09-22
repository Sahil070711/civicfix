const app = require('./app');
const http = require('http');
const { init } = require('./sockets/socket');

const PORT = process.env.PORT || 5000;

// Create HTTP server instead of directly binding express
const server = http.createServer(app);

// Initialize Socket.io
init(server);

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
