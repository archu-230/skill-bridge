import { Router } from 'express';
import mongoose from 'mongoose';
import { ExchangeRequest } from '../models/ExchangeRequest.js';
import { User } from '../models/User.js';
import { Skill } from '../models/Skill.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminOverrideExchangeSchema,
  createExchangeSchema,
  rejectExchangeSchema,
} from '../validators/exchange.validator.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

const EXCHANGE_POPULATE = [
  { path: 'sender', select: 'fullName profilePicture location isOnlineAvailable averageRating totalReviews' },
  { path: 'receiver', select: 'fullName profilePicture location isOnlineAvailable averageRating totalReviews' },
  {
    path: 'offeredSkill',
    select: 'name slug category',
    populate: { path: 'category', select: 'name color' },
  },
  {
    path: 'requestedSkill',
    select: 'name slug category',
    populate: { path: 'category', select: 'name color' },
  },
];

// Send a skill exchange request (mutual or one-way)
router.post(
  '/',
  protect,
  validate(createExchangeSchema),
  asyncHandler(async (req, res) => {
    const { receiverId, requestType, offeredSkillId, requestedSkillId, message } = req.body;

    if (receiverId === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot send an exchange request to yourself.');
    }

    const receiver = await User.findOne({ _id: receiverId, status: 'active' });
    if (!receiver) {
      throw new ApiError(404, 'Recipient user not found or unavailable.');
    }

    // Check blocking in either direction
    const meBlocked = (req.user.blockedUsers || []).some((id) => id.toString() === receiverId);
    const theyBlocked = (receiver.blockedUsers || []).some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (meBlocked || theyBlocked) {
      throw new ApiError(403, 'You cannot send an exchange request to this user.');
    }

    const requestedSkill = await Skill.findOne({ _id: requestedSkillId, isActive: true });
    if (!requestedSkill) {
      throw new ApiError(400, 'Selected skill to learn is invalid.');
    }

    let offeredSkill = null;
    if (offeredSkillId) {
      offeredSkill = await Skill.findOne({ _id: offeredSkillId, isActive: true });
      if (!offeredSkill) {
        throw new ApiError(400, 'Selected skill to offer is invalid.');
      }
    }

    // Prevent duplicate active pending or accepted request between the same pair.
    // Users ARE allowed to send a new request after a previous request was rejected.
    const existingActive = await ExchangeRequest.findOne({
      $or: [
        { sender: req.user._id, receiver: receiver._id },
        { sender: receiver._id, receiver: req.user._id },
      ],
      status: { $in: ['pending', 'accepted'] },
    });

    if (existingActive) {
      throw new ApiError(
        409,
        existingActive.status === 'accepted'
          ? 'You already have an accepted skill exchange with this user.'
          : 'There is already a pending exchange request between you and this user.'
      );
    }

    const exchange = await ExchangeRequest.create({
      sender: req.user._id,
      receiver: receiver._id,
      requestType,
      offeredSkill: offeredSkill ? offeredSkill._id : null,
      requestedSkill: requestedSkill._id,
      message,
      status: 'pending',
    });

    await exchange.populate(EXCHANGE_POPULATE);

    await createNotification(req.app.get('io'), {
      recipient: receiver._id,
      type: 'exchange_request',
      title: 'New Exchange Request',
      message: `${req.user.fullName} sent you a ${
        requestType === 'mutual' ? 'mutual' : 'one-way'
      } exchange request for ${requestedSkill.name}.`,
      link: '/exchanges',
      metadata: { exchangeId: exchange._id },
    });

    return sendResponse(
      res,
      201,
      { exchange: exchange.toJSON() },
      'Exchange request sent successfully.'
    );
  })
);

// List current user's exchange requests
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { box = 'all', status = 'all', page = 1, limit = 30 } = req.query;
    const myId = req.user._id;
    const filter = {};

    if (box === 'incoming') {
      filter.receiver = myId;
    } else if (box === 'outgoing') {
      filter.sender = myId;
    } else {
      filter.$or = [{ sender: myId }, { receiver: myId }];
    }

    if (['pending', 'accepted', 'rejected'].includes(status)) {
      filter.status = status;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));

    const [exchanges, total] = await Promise.all([
      ExchangeRequest.find(filter)
        .populate(EXCHANGE_POPULATE)
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      ExchangeRequest.countDocuments(filter),
    ]);

    return sendResponse(
      res,
      200,
      {
        exchanges: exchanges.map((e) => e.toJSON()),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
      'Exchange requests retrieved.'
    );
  })
);

// Check latest exchange relationship with another user
router.get(
  '/with/:otherUserId',
  protect,
  asyncHandler(async (req, res) => {
    const { otherUserId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
      throw new ApiError(400, 'Invalid user ID.');
    }

    const latest = await ExchangeRequest.findOne({
      $or: [
        { sender: req.user._id, receiver: otherUserId },
        { sender: otherUserId, receiver: req.user._id },
      ],
    })
      .populate(EXCHANGE_POPULATE)
      .sort({ createdAt: -1 });

    return sendResponse(
      res,
      200,
      { exchange: latest ? latest.toJSON() : null },
      'Exchange status retrieved.'
    );
  })
);

// Accept a pending exchange request (receiver only)
router.patch(
  '/:id/accept',
  protect,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid exchange request ID.');
    }

    const exchange = await ExchangeRequest.findById(req.params.id);
    if (!exchange) {
      throw new ApiError(404, 'Exchange request not found.');
    }

    if (exchange.receiver.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Only the recipient can accept this exchange request.');
    }

    if (exchange.status !== 'pending') {
      throw new ApiError(400, `Cannot accept a request that is already ${exchange.status}.`);
    }

    exchange.status = 'accepted';
    exchange.respondedAt = new Date();
    await exchange.save();
    await exchange.populate(EXCHANGE_POPULATE);

    await createNotification(req.app.get('io'), {
      recipient: exchange.sender._id,
      type: 'exchange_accepted',
      title: 'Exchange Request Accepted!',
      message: `${req.user.fullName} accepted your exchange request for ${exchange.requestedSkill.name}. You can now chat together!`,
      link: '/exchanges',
      metadata: { exchangeId: exchange._id },
    });

    return sendResponse(
      res,
      200,
      { exchange: exchange.toJSON() },
      'Exchange request accepted. Accepted exchanges cannot be cancelled by users.'
    );
  })
);

// Reject a pending exchange request (receiver only)
router.patch(
  '/:id/reject',
  protect,
  validate(rejectExchangeSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid exchange request ID.');
    }

    const exchange = await ExchangeRequest.findById(req.params.id);
    if (!exchange) {
      throw new ApiError(404, 'Exchange request not found.');
    }

    if (exchange.receiver.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Only the recipient can reject this exchange request.');
    }

    if (exchange.status !== 'pending') {
      throw new ApiError(
        400,
        exchange.status === 'accepted'
          ? 'Accepted exchanges cannot be cancelled or rejected by users. Contact an administrator if needed.'
          : 'This exchange request has already been rejected.'
      );
    }

    exchange.status = 'rejected';
    exchange.rejectionReason = req.body.reason || '';
    exchange.respondedAt = new Date();
    await exchange.save();
    await exchange.populate(EXCHANGE_POPULATE);

    await createNotification(req.app.get('io'), {
      recipient: exchange.sender._id,
      type: 'exchange_rejected',
      title: 'Exchange Request Declined',
      message: `${req.user.fullName} declined your exchange request for ${exchange.requestedSkill.name}. You may send a new request later if needed.`,
      link: '/exchanges',
      metadata: { exchangeId: exchange._id },
    });

    return sendResponse(
      res,
      200,
      { exchange: exchange.toJSON() },
      'Exchange request rejected.'
    );
  })
);

// Administrative exceptional handling for exchanges
router.patch(
  '/:id/admin-override',
  protect,
  authorize('admin'),
  validate(adminOverrideExchangeSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid exchange request ID.');
    }

    const exchange = await ExchangeRequest.findById(req.params.id);
    if (!exchange) {
      throw new ApiError(404, 'Exchange request not found.');
    }

    exchange.status = req.body.status;
    exchange.adminNote = req.body.adminNote;
    exchange.adminHandledBy = req.user._id;
    await exchange.save();
    await exchange.populate(EXCHANGE_POPULATE);

    return sendResponse(
      res,
      200,
      { exchange: exchange.toJSON() },
      'Exchange updated by administrator.'
    );
  })
);

export default router;
