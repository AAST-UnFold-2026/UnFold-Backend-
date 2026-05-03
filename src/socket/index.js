const jwt = require('jsonwebtoken');
const User = require('../modules/user/models/User');
const { Conversation, Message } = require('../modules/messaging/message.model');

/**
 * Initialize Socket.IO on the given HTTP server.
 * Returns the io instance so it can be attached to req for REST routes.
 */
module.exports = function initSocket(server) {
  const { Server } = require('socket.io');

  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // ─── Authentication Middleware ─────────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('firstName lastName role avatarUrl profileImage');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      socket.userId = String(user._id);
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  // ─── Connection Handler ───────────────────────────────────────────────────
  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`⚡ Socket connected: ${socket.user.firstName} (${userId})`);

    // Join personal room for notifications
    socket.join(`user_${userId}`);

    // Auto-join all conversation rooms
    const conversations = await Conversation.find({ participants: userId });
    conversations.forEach((conv) => {
      socket.join(`conv_${conv._id}`);
    });

    // ── Chat Events ──────────────────────────────────────────────────────────

    socket.on('join_conversation', (conversationId) => {
      socket.join(`conv_${conversationId}`);
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conv_${conversationId}`);
    });

    socket.on('typing', ({ conversationId }) => {
      socket.to(`conv_${conversationId}`).emit('user_typing', {
        conversationId,
        userId,
        userName: `${socket.user.firstName} ${socket.user.lastName}`,
      });
    });

    socket.on('stop_typing', ({ conversationId }) => {
      socket.to(`conv_${conversationId}`).emit('user_stop_typing', {
        conversationId,
        userId,
      });
    });

    // ── WebRTC Call Signaling ────────────────────────────────────────────────

    socket.on('call_initiate', ({ conversationId, callType }) => {
      socket.to(`conv_${conversationId}`).emit('incoming_call', {
        conversationId,
        callType, // 'audio' | 'video'
        caller: {
          id: userId,
          name: `${socket.user.firstName} ${socket.user.lastName}`,
          avatar: socket.user.avatarUrl || socket.user.profileImage,
        },
      });
    });

    socket.on('call_answer', ({ conversationId, to }) => {
      io.to(`user_${to}`).emit('call_answered', {
        conversationId,
        by: userId,
      });
    });

    socket.on('call_reject', ({ conversationId, to }) => {
      io.to(`user_${to}`).emit('call_rejected', {
        conversationId,
        by: userId,
      });
    });

    socket.on('call_end', ({ conversationId }) => {
      socket.to(`conv_${conversationId}`).emit('call_ended', {
        conversationId,
        by: userId,
      });
    });

    // WebRTC SDP/ICE exchange
    socket.on('webrtc_offer', ({ to, offer }) => {
      io.to(`user_${to}`).emit('webrtc_offer', {
        from: userId,
        offer,
      });
    });

    socket.on('webrtc_answer', ({ to, answer }) => {
      io.to(`user_${to}`).emit('webrtc_answer', {
        from: userId,
        answer,
      });
    });

    socket.on('webrtc_ice_candidate', ({ to, candidate }) => {
      io.to(`user_${to}`).emit('webrtc_ice_candidate', {
        from: userId,
        candidate,
      });
    });

    // ── Presence ─────────────────────────────────────────────────────────────

    // Broadcast online status
    socket.broadcast.emit('user_online', { userId });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.user.firstName}`);
      socket.broadcast.emit('user_offline', { userId });
    });
  });

  return io;
};
