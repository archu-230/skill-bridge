import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createReviewSchema = z.object({
  body: z.object({
    revieweeId: z.string().regex(objectIdRegex, 'Invalid user ID'),
    rating: z.coerce.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
    feedback: z.string().trim().max(800, 'Feedback cannot exceed 800 characters').optional().default(''),
  }),
});

const recalculateUserRating = async (userId) => {
  const agg = await Review.aggregate([
    { $match: { reviewee: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$reviewee',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const averageRating = agg.length > 0 ? Math.round(agg[0].averageRating * 10) / 10 : 0;
  const totalReviews = agg.length > 0 ? agg[0].totalReviews : 0;

  await User.findByIdAndUpdate(userId, {
    $set: { averageRating, totalReviews },
  });

  return { averageRating, totalReviews };
};

// Submit a rating (1-5 stars) & written feedback at any time
router.post(
  '/',
  protect,
  validate(createReviewSchema),
  asyncHandler(async (req, res) => {
    const { revieweeId, rating, feedback } = req.body;

    if (revieweeId === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot review yourself.');
    }

    const reviewee = await User.findOne({ _id: revieweeId, status: 'active' });
    if (!reviewee) {
      throw new ApiError(404, 'User not found.');
    }

    const review = await Review.create({
      reviewer: req.user._id,
      reviewee: reviewee._id,
      rating,
      feedback,
    });

    await review.populate('reviewer', 'fullName profilePicture');
    const summary = await recalculateUserRating(reviewee._id);

    await createNotification(req.app.get('io'), {
      recipient: reviewee._id,
      type: 'new_review',
      title: `New ${rating}-Star Review`,
      message: `${req.user.fullName} left you a ${rating}-star review${
        feedback ? `: "${feedback.slice(0, 80)}"` : '.'
      }`,
      link: '/profile',
      metadata: { reviewId: review._id, rating },
    });

    return sendResponse(
      res,
      201,
      { review: review.toJSON(), summary },
      'Review submitted successfully.'
    );
  })
);

// Get reviews for any user profile
router.get(
  '/user/:userId',
  protect,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, 'Invalid user ID.');
    }

    const [reviews, targetUser] = await Promise.all([
      Review.find({ reviewee: userId })
        .populate('reviewer', 'fullName profilePicture')
        .sort({ createdAt: -1 })
        .limit(50),
      User.findById(userId).select('averageRating totalReviews'),
    ]);

    return sendResponse(
      res,
      200,
      {
        reviews: reviews.map((r) => r.toJSON()),
        summary: {
          averageRating: targetUser?.averageRating || 0,
          totalReviews: targetUser?.totalReviews || 0,
        },
      },
      'Reviews retrieved.'
    );
  })
);

// Current user's received and given reviews
router.get(
  '/my',
  protect,
  asyncHandler(async (req, res) => {
    const [received, given] = await Promise.all([
      Review.find({ reviewee: req.user._id })
        .populate('reviewer', 'fullName profilePicture')
        .sort({ createdAt: -1 }),
      Review.find({ reviewer: req.user._id })
        .populate('reviewee', 'fullName profilePicture')
        .sort({ createdAt: -1 }),
    ]);

    return sendResponse(
      res,
      200,
      {
        received: received.map((r) => r.toJSON()),
        given: given.map((r) => r.toJSON()),
      },
      'Your reviews retrieved.'
    );
  })
);

export default router;
