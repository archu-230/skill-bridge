import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Booking } from '../models/Booking.js';
import { PaidService } from '../models/PaidService.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createBookingSchema = z.object({
  body: z.object({
    serviceId: z.string().regex(objectIdRegex, 'Invalid service ID'),
    preferredDateTime: z.string().min(1, 'Please select a preferred date and time'),
    notes: z.string().trim().max(500).optional().default(''),
  }),
});

const respondBookingSchema = z.object({
  body: z.object({
    bookingStatus: z.enum(['accepted', 'declined']),
    meetingLink: z.string().trim().optional().default(''),
  }),
});

const BOOKING_POPULATE = [
  { path: 'service', select: 'title priceInr durationMinutes category' },
  { path: 'teacher', select: 'fullName profilePicture' },
  { path: 'learner', select: 'fullName profilePicture' },
];

// Learner requests a booking for a paid service
router.post(
  '/',
  protect,
  validate(createBookingSchema),
  asyncHandler(async (req, res) => {
    const { serviceId, preferredDateTime, notes } = req.body;

    const service = await PaidService.findOne({ _id: serviceId, isActive: true });
    if (!service) {
      throw new ApiError(404, 'Paid service is not available.');
    }

    if (service.teacher.toString() === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot book your own service.');
    }

    const dt = new Date(preferredDateTime);
    if (Number.isNaN(dt.getTime())) {
      throw new ApiError(400, 'Invalid date and time.');
    }

    const booking = await Booking.create({
      service: service._id,
      teacher: service.teacher,
      learner: req.user._id,
      preferredDateTime: dt,
      notes,
      amountInr: service.priceInr,
      bookingStatus: 'pending',
      paymentStatus: 'unpaid',
    });

    await booking.populate(BOOKING_POPULATE);

    await createNotification(req.app.get('io'), {
      recipient: service.teacher,
      type: 'account_activity',
      title: 'New Paid Service Booking Request',
      message: `${req.user.fullName} requested a booking for "${service.title}" (₹${service.priceInr}).`,
      link: '/bookings',
      metadata: { bookingId: booking._id },
    });

    return sendResponse(
      res,
      201,
      { booking: booking.toJSON() },
      'Booking request submitted.'
    );
  })
);

// List current user's bookings (as learner or teacher)
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { role = 'all' } = req.query;
    const filter =
      role === 'learner'
        ? { learner: req.user._id }
        : role === 'teacher'
        ? { teacher: req.user._id }
        : { $or: [{ learner: req.user._id }, { teacher: req.user._id }] };

    const bookings = await Booking.find(filter)
      .populate(BOOKING_POPULATE)
      .sort({ createdAt: -1 })
      .limit(100);

    return sendResponse(
      res,
      200,
      { bookings: bookings.map((b) => b.toJSON()) },
      'Bookings retrieved.'
    );
  })
);

// Teacher accepts or declines a booking request
router.patch(
  '/:id/respond',
  protect,
  validate(respondBookingSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid booking ID.');
    }

    const booking = await Booking.findById(req.params.id).populate('service', 'title');
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (booking.teacher.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Only the service teacher can respond to this booking.');
    }

    if (booking.bookingStatus !== 'pending') {
      throw new ApiError(400, `Booking is already ${booking.bookingStatus}.`);
    }

    booking.bookingStatus = req.body.bookingStatus;
    if (req.body.meetingLink) booking.meetingLink = req.body.meetingLink;
    await booking.save();
    await booking.populate(BOOKING_POPULATE);

    await createNotification(req.app.get('io'), {
      recipient: booking.learner._id,
      type: 'account_activity',
      title: `Booking ${req.body.bookingStatus === 'accepted' ? 'Accepted' : 'Declined'}`,
      message: `${req.user.fullName} ${req.body.bookingStatus} your booking for "${booking.service.title}".`,
      link: '/bookings',
      metadata: { bookingId: booking._id },
    });

    return sendResponse(
      res,
      200,
      { booking: booking.toJSON() },
      `Booking ${req.body.bookingStatus}.`
    );
  })
);

export default router;
