/**
 * AgriConnect AI – Server Entry Point
 *
 * Starts the HTTP server, connects to MongoDB and initialises Socket.IO.
 */
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import app from './app.js';
import config from './config/env.js';
import connectDB from './config/db.js';
import { setupSocketHandlers } from './sockets/index.js';

const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Create HTTP server
  const httpServer = createServer(app);

  const allowedOrigins = (config.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  // Initialise Socket.IO
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Make io accessible to request handlers via app.locals
  app.set('io', io);

  // Set up Socket.IO event handlers
  setupSocketHandlers(io);

  httpServer.listen(config.PORT, () => {
    console.log('');
    console.log('🌾 ============================================');
    console.log('🌾  AgriConnect AI Server');
    console.log(`🌾  Environment : ${config.NODE_ENV}`);
    console.log(`🌾  Port        : ${config.PORT}`);
    console.log(`🌾  Client URL  : ${config.CLIENT_URL}`);
    console.log('🌾 ============================================');
    console.log('');
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
