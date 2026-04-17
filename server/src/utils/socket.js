import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

let io;

const defaultClientUrls = 'http://localhost:5173,http://localhost:5174';
const allowedOrigins = (process.env.CLIENT_URL || defaultClientUrls).split(',').map(u => u.trim());

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins.includes('*') ? true : allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.use((socket, next) => {
    // Debug Logging
    const logFile = (msg) => {
      try {
        const fs = require('fs');
        fs.appendFileSync('socket_debug.log', `${new Date().toISOString()} - ${msg}\n`);
      } catch (e) { } // Ignore
    };

    const token = socket.handshake.auth.token;
    logFile(`Handshake from ${socket.id}, Token present: ${!!token}`);

    if (!token) {
      logFile(`Auth failed: No token for ${socket.id}`);
      return next(new Error('Authentication error: No token provided'));
    }

    // Ensure dotenv is loaded
    if (!process.env.JWT_SECRET) {
      logFile(`CRITICAL: JWT_SECRET missing in socket env`);
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        logFile(`Auth failed: Invalid token for ${socket.id} - ${err.message}`);
        return next(new Error('Authentication error: Invalid token'));
      }
      logFile(`Auth success for user ${decoded.userId}`);
      socket.user = decoded;
      next();
    });
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.user.userId} (Socket ID: ${socket.id})`);

    // Join a room for the user to receive private notifications/messages
    socket.join(`user_${socket.user.userId}`);

    // Join a specific conversation room
    socket.on('join_conversation', (conversationId) => {
      socket.join(`conv_${conversationId}`);
      console.log(`[Socket] User ${socket.user.userId} joined conversation: ${conversationId}`);
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conv_${conversationId}`);
      console.log(`[Socket] User ${socket.user.userId} left conversation: ${conversationId}`);
    });

    socket.on('typing', ({ conversationId, isTyping }) => {
      socket.to(`conv_${conversationId}`).emit('user_typing', {
        userId: socket.user.userId,
        isTyping
      });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${socket.user.userId}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
  }
};

export const emitToConversation = (conversationId, event, data) => {
  if (io) {
    io.to(`conv_${conversationId}`).emit(event, data);
  }
};
