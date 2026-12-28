import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Session } from '../models/Session.js';
import { ExchangeRequest } from '../models/ExchangeRequest.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const meetingLinkSchema = z
  .string()
  .trim()
  .url('Please enter a valid online meeting URL (e.g., https://meet.google.com/...)')
  .refine(
    (url) => url.startsWith('http://') || url.startsWith('https://'),
    'Meeting link must start with http:// or https://'
  );

const createSessionSchema = z.object({
  body: z.object({
    exchangeRequestId: z.string().regex(objectIdRegex, 'Please select an accepted exchange'),
    title: z.string().trim().min(2, 'Session title is required').max(120),
    description: z.string().trim().max(500).optional().default(''),
    skillId: z.string().regex(objectIdRegex).optional().nullable().or(z.literal('')),
    scheduledAt: z.string().min(1, 'Please select a date and time'),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional().default(60),
    meetingLink: meetingLinkSchema,
  }),
});

const updateSessionSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).optional(),
    scheduledAt: z.string().optional(),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
    meetingLink: meetingLinkSchema.optional(),
  }),
});

const SESSION_POPULATE = [
  { path: 'participants', select: 'fullName profilePicture location' },
  { path: 'createdBy', select: 'fullName' },
  { path: 'skill', select: 'name' },
  { path: 'exchangeRequest', select: 'requestType status' },
];

// Schedule a new online learning session
router.post(
  '/',
  protect,
  validate(createSessionSchema),
  asyncHandler(async (req, res) => {
    const {
      exchangeRequestId,
      title,
      description,
      skillId,
      scheduledAt,
      durationMinutes,
      meetingLink,
    } = req.body;

    const exchange = await ExchangeRequest.findById(exchangeRequestId);
    if (!exchange) {
      throw new ApiError(404, 'Accepted exchange not found.');
    }

    const isParticipant =
      exchange.sender.toString() === req.user._id.toString() ||
      exchange.receiver.toString() === req.user._id.toString();
    if (!isParticipant) {
      throw new ApiError(403, 'You are not authorized to schedule sessions for this exchange.');
    }

    if (exchange.status !== 'accepted') {
      throw new ApiError(400, 'Online sessions can only be scheduled for accepted exchanges.');
    }

    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new ApiError(400, 'Invalid date or time provided.');
    }

    const session = await Session.create({
      exchangeRequest: exchange._id,
      participants: [exchange.sender, exchange.receiver],
      createdBy: req.user._id,
      skill: skillId || exchange.requestedSkill || null,
      title,
      description,
      scheduledAt: parsedDate,
      durationMinutes,
      meetingLink,
      reminderSent: false,
    });

    await session.populate(SESSION_POPULATE);

    const otherParticipantId =
      exchange.sender.toString() === req.user._id.toString()
        ? exchange.receiver
        : exchange.sender;

    await createNotification(req.app.get('io'), {
      recipient: otherParticipantId,
      type: 'upcoming_session',
      title: 'New Online Session Scheduled',
      message: `${req.user.fullName} scheduled "${title}" for ${parsedDate.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}.`,
      link: '/sessions',
      metadata: { sessionId: session._id, meetingLink },
    });

    return sendResponse(
      res,
      201,
      { session: session.toJSON() },
      'Online learning session scheduled.'
    );
  })
);

// List current user's upcoming online sessions (no completed-session tracking)
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const sessions = await Session.find({
      participants: req.user._id,
      scheduledAt: { $gte: cutoff },
    })
      .populate(SESSION_POPULATE)
      .sort({ scheduledAt: 1 });

    return sendResponse(
      res,
      200,
      { sessions: sessions.map((s) => s.toJSON()) },
      'Upcoming online sessions retrieved.'
    );
  })
);

// Update session date/time, details, or meeting link
router.patch(
  '/:id',
  protect,
  validate(updateSessionSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid session ID.');
    }

    const session = await Session.findById(req.params.id);
    if (!session) {
      throw new ApiError(404, 'Session not found.');
    }

    const isParticipant = session.participants.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      throw new ApiError(403, 'You are not authorized to update this session.');
    }

    if (req.body.title !== undefined) session.title = req.body.title;
    if (req.body.description !== undefined) session.description = req.body.description;
    if (req.body.durationMinutes !== undefined) session.durationMinutes = req.body.durationMinutes;
    if (req.body.meetingLink !== undefined) session.meetingLink = req.body.meetingLink;
    if (req.body.scheduledAt !== undefined) {
      const nextDate = new Date(req.body.scheduledAt);
      if (Number.isNaN(nextDate.getTime())) {
        throw new ApiError(400, 'Invalid date or time provided.');
      }
      session.scheduledAt = nextDate;
      session.reminderSent = false;
    }

    await session.save();
    await session.populate(SESSION_POPULATE);

    return sendResponse(res, 200, { session: session.toJSON() }, 'Session updated.');
  })
);

// Send a manual reminder notification to the other participant
router.post(
  '/:id/remind',
  protect,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid session ID.');
    }

    const session = await Session.findById(req.params.id);
    if (!session) {
      throw new ApiError(404, 'Session not found.');
    }

    const isParticipant = session.participants.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      throw new ApiError(403, 'Not authorized.');
    }

    const otherId = session.participants.find(
      (id) => id.toString() !== req.user._id.toString()
    );
    if (otherId) {
      await createNotification(req.app.get('io'), {
        recipient: otherId,
        type: 'upcoming_session',
        title: `Session Reminder: ${session.title}`,
        message: `${req.user.fullName} reminded you about your online session on ${session.scheduledAt.toLocaleString(
          'en-IN',
          { dateStyle: 'medium', timeStyle: 'short' }
        )}.`,
        link: '/sessions',
        metadata: { sessionId: session._id, meetingLink: session.meetingLink },
      });
    }

    return sendResponse(res, 200, { sent: true }, 'Reminder notification sent.');
  })
);

export default router;
