import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    state: READY_STATES[readyState] || 'unknown',
    isConnected: readyState === 1,
    name: mongoose.connection.name || null,
  };
};

export const connectDatabase = async () => {
  if (!env.mongodbUri) {
    console.warn('[DB] MONGODB_URI is not set. Server will run without a database connection.');
    return false;
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    return false;
  }
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[DB] MongoDB connection closed.');
  }
};
