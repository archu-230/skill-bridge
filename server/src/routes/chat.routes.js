import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { ExchangeRequest } from '../models/ExchangeRequest.js';
import { User } from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadAudio, uploadImage } from '../middleware/upload.js';
import { uploadBuffer } from '../services/storage.service.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

const textMessageSchema = z.object({
  body: z.object({
    text: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  }),
});

const CONVERSATION_POPULATE = [
  { path: 'participants', select: 'fullName profilePicture isOnlineAvailable blockedUsers status' },
  {
    path: 'exchangeRequest',
    select: 'requestType offeredSkill requestedSkill status',
    populate: [
      { path: 'offeredSkill', select: 'name' },
      { path: 'requestedSkill', select: 'name' },
    ],
  },
];

const ensureConversationForExchange = async (exchange) => {
  const existing = await Conversation.findOne({ exchangeRequest: exchange._id });
  if (existing) return existing;
  return Conversation.create({
    participants: [exchange.sender, exchange.receiver],
    exchangeRequest: exchange._id,
    lastMessageAt: exchange.respondedAt || exchange.updatedAt || new Date(),
  });
};

const verifyAuthorizedConversation = async (conversationId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, 'Invalid conversation ID.');
  }

  const conv = await Conversation.findById(conversationId).populate(CONVERSATION_POPULATE);
  if (!conv) {
    throw new ApiError(404, 'Conversation not found.');
  }

  const isParticipant = conv.participants.some((p) => p._id.toString() === userId.toString());
  if (!isParticipant) {
    throw new ApiError(403, 'You are not authorized to access this conversation.');
  }

  return conv;
};

const checkBlockState = (conv, myId) => {
  const me = conv.participants.find((p) => p._id.toString() === myId.toString());
  const other = conv.participants.find((p) => p._id.toString() !== myId.toString());
  const blockedByMe = (me?.blockedUsers || []).some((id) => id.toString() === other?._id?.toString());
  const blockedByOther = (other?.blockedUsers || []).some((id) => id.toString() === myId.toString());
  return { me, other, blockedByMe, blockedByOther, isBlocked: blockedByMe || blockedByOther };
};

const formatConversation = (conv, myId, unreadCount = 0) => {
  const { other, blockedByMe, blockedByOther } = checkBlockState(conv, myId);
  const safeOther = other
    ? {
        _id: other._id,
        fullName: other.fullName,
        profilePicture: other.profilePicture,
        isOnlineAvailable: other.isOnlineAvailable,
        status: other.status,
      }
    : null;

  return {
    _id: conv._id,
    otherUser: safeOther,
    exchangeRequest: conv.exchangeRequest,
    lastMessage: conv.lastMessage,
    lastMessageAt: conv.lastMessageAt,
    unreadCount,
    blockedByMe,
    blockedByOther,
  };
};

const persistAndEmitMessage = async ({ req, conv, type, text = '', media = {} }) => {
  const { other, isBlocked } = checkBlockState(conv, req.user._id);

  if (conv.exchangeRequest?.status !== 'accepted') {
    throw new ApiError(403, 'Chat is enabled only after an exchange request is accepted.');
  }

  if (isBlocked) {
    throw new ApiError(403, 'Messaging is unavailable because a user has blocked the other.');
  }

  const message = await Message.create({
    conversation: conv._id,
    sender: req.user._id,
    type,
    text,
    media,
    readBy: [req.user._id],
  });

  await message.populate('sender', 'fullName profilePicture');

  const previewText =
    type === 'text' ? text.slice(0, 120) : type === 'image' ? 'Sent an image' : 'Sent a voice message';

  conv.lastMessage = {
    text: previewText,
    type,
    sender: req.user._id,
    createdAt: message.createdAt,
  };
  conv.lastMessageAt = message.createdAt;
  await conv.save();

  const io = req.app.get('io');
  const payload = message.toJSON();
  if (io) {
    io.to(`conv:${conv._id.toString()}`).emit('message:new', payload);
    if (other) {
      io.to(`user:${other._id.toString()}`).emit('conversation:updated', {
        conversationId: conv._id.toString(),
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
      });
    }
  }

  if (other) {
    await createNotification(io, {
      recipient: other._id,
      type: 'new_message',
      title: `New message from ${req.user.fullName}`,
      message: previewText,
      link: `/chat/${conv._id}`,
      metadata: { conversationId: conv._id, messageId: message._id },
    });
  }

  return payload;
};

// List current user's conversations (auto-creates conversations for accepted exchanges)
router.get(
  '/conversations',
  protect,
  asyncHandler(async (req, res) => {
    const myId = req.user._id;

    // Ensure conversations exist for accepted exchange requests
    const acceptedExchanges = await ExchangeRequest.find({
      $or: [{ sender: myId }, { receiver: myId }],
      status: 'accepted',
    }).select('_id sender receiver respondedAt updatedAt');

    for (const ex of acceptedExchanges) {
      await ensureConversationForExchange(ex);
    }

    const conversations = await Conversation.find({ participants: myId })
      .populate(CONVERSATION_POPULATE)
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    const convIds = conversations.map((c) => c._id);
    const unreadAgg = await Message.aggregate([
      {
        $match: {
          conversation: { $in: convIds },
          sender: { $ne: myId },
          readBy: { $ne: myId },
        },
      },
      { $group: { _id: '$conversation', count: { $sum: 1 } } },
    ]);

    const unreadMap = new Map(unreadAgg.map((row) => [row._id.toString(), row.count]));

    return sendResponse(
      res,
      200,
      {
        conversations: conversations.map((c) =>
          formatConversation(c, myId, unreadMap.get(c._id.toString()) || 0)
        ),
      },
      'Conversations retrieved.'
    );
  })
);

// Get or create conversation for a specific accepted exchange request
router.post(
  '/conversations/for-exchange/:exchangeId',
  protect,
  asyncHandler(async (req, res) => {
    const { exchangeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(exchangeId)) {
      throw new ApiError(400, 'Invalid exchange ID.');
    }

    const exchange = await ExchangeRequest.findById(exchangeId);
    if (!exchange) {
      throw new ApiError(404, 'Exchange request not found.');
    }

    const isMember =
      exchange.sender.toString() === req.user._id.toString() ||
      exchange.receiver.toString() === req.user._id.toString();
    if (!isMember) {
      throw new ApiError(403, 'You are not authorized to access this exchange.');
    }

    if (exchange.status !== 'accepted') {
      throw new ApiError(403, 'Chat is only available after the exchange request is accepted.');
    }

    const conv = await ensureConversationForExchange(exchange);
    await conv.populate(CONVERSATION_POPULATE);

    return sendResponse(
      res,
      200,
      { conversation: formatConversation(conv, req.user._id, 0) },
      'Conversation ready.'
    );
  })
);

// Fetch messages for an authorized conversation (marks incoming read)
router.get(
  '/conversations/:conversationId/messages',
  protect,
  asyncHandler(async (req, res) => {
    const { conversationId } = req.params;
    const conv = await verifyAuthorizedConversation(conversationId, req.user._id);

    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const messages = await Message.find({ conversation: conv._id })
      .populate('sender', 'fullName profilePicture')
      .sort({ createdAt: 1 })
      .limit(limit);

    // Mark incoming messages read
    await Message.updateMany(
      {
        conversation: conv._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      },
      { $addToSet: { readBy: req.user._id } }
    );

    return sendResponse(
      res,
      200,
      {
        conversation: formatConversation(conv, req.user._id, 0),
        messages: messages.map((m) => m.toJSON()),
      },
      'Messages retrieved.'
    );
  })
);

// Send text message
router.post(
  '/conversations/:conversationId/messages',
  protect,
  validate(textMessageSchema),
  asyncHandler(async (req, res) => {
    const conv = await verifyAuthorizedConversation(req.params.conversationId, req.user._id);
    const message = await persistAndEmitMessage({
      req,
      conv,
      type: 'text',
      text: req.body.text,
    });
    return sendResponse(res, 201, { message }, 'Message sent.');
  })
);

// Send image message
router.post(
  '/conversations/:conversationId/messages/image',
  protect,
  uploadImage.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Please select an image to send.');
    }

    const conv = await verifyAuthorizedConversation(req.params.conversationId, req.user._id);
    const { isBlocked } = checkBlockState(conv, req.user._id);
    if (isBlocked) {
      throw new ApiError(403, 'Messaging is unavailable because a user has blocked the other.');
    }

    const uploaded = await uploadBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      folder: 'chat-images',
      resourceType: 'image',
    });

    const message = await persistAndEmitMessage({
      req,
      conv,
      type: 'image',
      text: (req.body.caption || '').trim().slice(0, 500),
      media: {
        url: uploaded.url,
        publicId: uploaded.publicId,
        mimeType: req.file.mimetype,
      },
    });

    return sendResponse(res, 201, { message }, 'Image sent.');
  })
);

// Send voice message
router.post(
  '/conversations/:conversationId/messages/voice',
  protect,
  uploadAudio.single('audio'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Please attach a voice recording.');
    }

    const conv = await verifyAuthorizedConversation(req.params.conversationId, req.user._id);
    const { isBlocked } = checkBlockState(conv, req.user._id);
    if (isBlocked) {
      throw new ApiError(403, 'Messaging is unavailable because a user has blocked the other.');
    }

    const uploaded = await uploadBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      folder: 'chat-voice',
      resourceType: 'video', // Cloudinary stores audio under video resource type
    });

    const message = await persistAndEmitMessage({
      req,
      conv,
      type: 'voice',
      media: {
        url: uploaded.url,
        publicId: uploaded.publicId,
        mimeType: req.file.mimetype,
        durationSeconds: Math.max(0, Number(req.body.durationSeconds) || 0),
      },
    });

    return sendResponse(res, 201, { message }, 'Voice message sent.');
  })
);

export default router;
