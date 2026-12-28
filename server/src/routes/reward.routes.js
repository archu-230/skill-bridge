import { Router } from 'express';
import { z } from 'zod';
import { Badge } from '../models/Badge.js';
import { UserReward } from '../models/UserReward.js';
import { User } from '../models/User.js';
import { ExchangeRequest } from '../models/ExchangeRequest.js';
import { REWARD_CONFIG } from '../config/rewards.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const recordTeachingSchema = z.object({
  body: z.object({
    activityType: z.enum(['teaching']).default('teaching'),
    activityTitle: z.string().trim().min(3, 'Activity title is required').max(140),
    description: z.string().trim().max(400).optional().default(''),
    skillId: z.string().regex(objectIdRegex).optional().nullable().or(z.literal('')),
    exchangeRequestId: z.string().regex(objectIdRegex).optional().nullable().or(z.literal('')),
  }),
});

export const awardTeachingPointsAndBadges = async ({
  io,
  userId,
  points,
  activityTitle,
  description = '',
  skillId = null,
  exchangeRequestId = null,
}) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { pointsBalance: points } },
    { new: true }
  );

  const rewardEntry = await UserReward.create({
    user: userId,
    entryType: 'teaching_points',
    points,
    activityTitle,
    description,
    skill: skillId || null,
    exchangeRequest: exchangeRequestId || null,
  });

  await createNotification(io, {
    recipient: userId,
    type: 'points_earned',
    title: `+${points} Teaching Points Earned!`,
    message: `You earned ${points} points for teaching: ${activityTitle}.`,
    link: '/rewards',
    metadata: { points, rewardId: rewardEntry._id },
  });

  // Check and unlock any newly eligible badges
  const [allBadges, earnedBadgeRecords] = await Promise.all([
    Badge.find({ isActive: true, requiredPoints: { $lte: user.pointsBalance } }).sort({
      requiredPoints: 1,
    }),
    UserReward.find({ user: userId, entryType: 'badge_unlocked' }).select('badge'),
  ]);

  const earnedSet = new Set(
    earnedBadgeRecords.map((r) => r.badge?.toString()).filter(Boolean)
  );
  const newlyUnlocked = [];

  for (const badge of allBadges) {
    if (!earnedSet.has(badge._id.toString())) {
      await UserReward.create({
        user: userId,
        entryType: 'badge_unlocked',
        points: 0,
        activityTitle: `Unlocked Badge: ${badge.name}`,
        description: badge.description,
        badge: badge._id,
      });
      newlyUnlocked.push(badge.toJSON());

      await createNotification(io, {
        recipient: userId,
        type: 'badge_earned',
        title: `New Badge Unlocked: ${badge.name}`,
        message: badge.description,
        link: '/rewards',
        metadata: { badgeId: badge._id },
      });
    }
  }

  return {
    pointsBalance: user.pointsBalance,
    rewardEntry: rewardEntry.toJSON(),
    newlyUnlockedBadges: newlyUnlocked,
  };
};

// Get current user's teaching points, activity history, and badges
router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const [user, badges, history] = await Promise.all([
      User.findById(req.user._id).select('pointsBalance participationRole'),
      Badge.find({ isActive: true }).sort({ requiredPoints: 1 }),
      UserReward.find({ user: req.user._id })
        .populate('skill', 'name')
        .populate('badge', 'name description color requiredPoints')
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    const earnedBadgeIds = new Set(
      history
        .filter((h) => h.entryType === 'badge_unlocked' && h.badge)
        .map((h) => h.badge._id.toString())
    );

    const formattedBadges = badges.map((b) => ({
      ...b.toJSON(),
      unlocked: earnedBadgeIds.has(b._id.toString()),
    }));

    return sendResponse(
      res,
      200,
      {
        pointsBalance: user?.pointsBalance || 0,
        config: REWARD_CONFIG,
        badges: formattedBadges,
        history: history.map((h) => h.toJSON()),
      },
      'Rewards retrieved.'
    );
  })
);

// Record a teaching activity (points awarded ONLY for teaching activities)
router.post(
  '/teaching-activity',
  protect,
  validate(recordTeachingSchema),
  asyncHandler(async (req, res) => {
    const { activityTitle, description, skillId, exchangeRequestId } = req.body;

    if (exchangeRequestId) {
      const exchange = await ExchangeRequest.findById(exchangeRequestId);
      if (!exchange || exchange.status !== 'accepted') {
        throw new ApiError(400, 'Selected exchange must be accepted.');
      }
      const isMember =
        exchange.sender.toString() === req.user._id.toString() ||
        exchange.receiver.toString() === req.user._id.toString();
      if (!isMember) {
        throw new ApiError(403, 'You are not part of this exchange.');
      }
    }

    const result = await awardTeachingPointsAndBadges({
      io: req.app.get('io'),
      userId: req.user._id,
      points: REWARD_CONFIG.pointsPerTeachingSession,
      activityTitle,
      description,
      skillId: skillId || null,
      exchangeRequestId: exchangeRequestId || null,
    });

    return sendResponse(
      res,
      201,
      result,
      `Earned ${REWARD_CONFIG.pointsPerTeachingSession} teaching points!`
    );
  })
);

export default router;
