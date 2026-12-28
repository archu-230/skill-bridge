import { Router } from 'express';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { protect } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { unreadOnly = 'false', limit = 50 } = req.query;
    const filter = { recipient: req.user._id };
    if (unreadOnly === 'true') {
      filter.isRead = false;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(Math.min(100, Number(limit) || 50)),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    return sendResponse(
      res,
      200,
      {
        notifications: notifications.map((n) => n.toJSON()),
        unreadCount,
      },
      'Notifications retrieved.'
    );
  })
);

router.get(
  '/unread-count',
  protect,
  asyncHandler(async (req, res) => {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    return sendResponse(res, 200, { unreadCount }, 'Unread count retrieved.');
  })
);

router.patch(
  '/read-all',
  protect,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return sendResponse(res, 200, { unreadCount: 0 }, 'All notifications marked as read.');
  })
);

router.patch(
  '/:id/read',
  protect,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid notification ID.');
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    return sendResponse(res, 200, { notification: notification.toJSON() }, 'Marked as read.');
  })
);

export default router;
