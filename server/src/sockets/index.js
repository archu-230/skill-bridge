import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { AUTH_COOKIE_NAME, verifyAccessToken } from '../utils/token.js';
import { env } from '../config/env.js';

const parseCookies = (cookieHeader = '') => {
  return cookieHeader.split(';').reduce((acc, part) => {
    const [key, ...rest] = part.trim().split('=');
    if (key) acc[key] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});
};

export const initializeSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const cookies = parseCookies(socket.handshake.headers?.cookie || '');
      const token = authToken || cookies[AUTH_COOKIE_NAME];

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select('fullName role status');
      if (!user || user.status !== 'active') {
        return next(new Error('Unauthorized account'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (!env.isProduction) {
      console.log(`[Socket] Connected user ${userId} (${socket.id})`);
    }

    socket.on('conversation:join', async (conversationId, ack) => {
      try {
        if (!conversationId) return;
        const conv = await Conversation.findOne({
          _id: conversationId,
          participants: socket.user._id,
        }).select('_id');

        if (!conv) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Unauthorized conversation' });
          return;
        }

        socket.join(`conv:${conversationId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'Failed to join conversation' });
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('typing:start', ({ conversationId }) => {
      if (!conversationId) return;
      if (socket.rooms.has(`conv:${conversationId}`)) {
        socket.to(`conv:${conversationId}`).emit('typing:update', {
          conversationId,
          userId,
          isTyping: true,
        });
      }
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (!conversationId) return;
      if (socket.rooms.has(`conv:${conversationId}`)) {
        socket.to(`conv:${conversationId}`).emit('typing:update', {
          conversationId,
          userId,
          isTyping: false,
        });
      }
    });

    socket.on('disconnect', () => {
      if (!env.isProduction) {
        console.log(`[Socket] Disconnected user ${userId}`);
      }
    });
  });
};
