import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { seedCategoriesAndSkills } from './utils/seedCategoriesAndSkills.js';
import { seedBadges } from './utils/seedBadges.js';
import { initializeSocketHandlers } from './sockets/index.js';
import { startSessionReminderScheduler } from './services/sessionReminder.service.js';

const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.clientUrls,
    credentials: true,
    methods: ['GET', 'POST'],
  },
});

app.set('io', io);
initializeSocketHandlers(io);

const startServer = async () => {
  const dbConnected = await connectDatabase();
  if (dbConnected) {
    await seedCategoriesAndSkills();
    await seedBadges();
    startSessionReminderScheduler(io);
  }

  httpServer.listen(env.port, () => {
    console.log(`[Server] Skill Bridge API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

const shutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  io.close();
  httpServer.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection:', reason);
});

startServer();
