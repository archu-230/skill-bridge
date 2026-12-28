import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Report } from '../models/Report.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createReportSchema = z.object({
  body: z.object({
    reportedUserId: z.string().regex(objectIdRegex, 'Invalid user ID'),
    conversationId: z.string().regex(objectIdRegex).optional().nullable(),
    reason: z.enum(['spam', 'harassment', 'inappropriate_content', 'scam', 'other']),
    description: z.string().trim().max(500).optional().default(''),
  }),
});

router.get(
  '/blocked',
  protect,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate(
      'blockedUsers',
      'fullName profilePicture location'
    );
    return sendResponse(
      res,
      200,
      { blockedUsers: user.blockedUsers || [] },
      'Blocked users retrieved.'
    );
  })
);

router.post(
  '/block/:userId',
  protect,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, 'Invalid user ID.');
    }
    if (userId === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot block yourself.');
    }

    const target = await User.findById(userId).select('_id');
    if (!target) {
      throw new ApiError(404, 'User not found.');
    }

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { blockedUsers: target._id },
    });

    return sendResponse(res, 200, { blockedUserId: userId }, 'User blocked.');
  })
);

router.delete(
  '/block/:userId',
  protect,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, 'Invalid user ID.');
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { blockedUsers: userId },
    });

    return sendResponse(res, 200, { unblockedUserId: userId }, 'User unblocked.');
  })
);

router.post(
  '/reports',
  protect,
  validate(createReportSchema),
  asyncHandler(async (req, res) => {
    const { reportedUserId, conversationId, reason, description } = req.body;

    if (reportedUserId === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot report yourself.');
    }

    const target = await User.findById(reportedUserId).select('_id');
    if (!target) {
      throw new ApiError(404, 'Reported user not found.');
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUserId,
      conversation: conversationId || null,
      reason,
      description,
      status: 'open',
    });

    return sendResponse(
      res,
      201,
      { report: report.toJSON() },
      'Report submitted. Our admin team will review it shortly.'
    );
  })
);

export default router;
