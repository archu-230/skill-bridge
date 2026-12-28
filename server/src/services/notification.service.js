import { Notification } from '../models/Notification.js';

export const createNotification = async (
  io,
  { recipient, type, title, message, link = '', metadata = {} }
) => {
  try {
    const notification = await Notification.create({
      recipient,
      type,
      title,
      message,
      link,
      metadata,
    });

    if (io) {
      io.to(`user:${recipient.toString()}`).emit('notification:new', notification.toJSON());
    }

    return notification;
  } catch (error) {
    console.error('[Notification] Failed to create notification:', error.message);
    return null;
  }
};
