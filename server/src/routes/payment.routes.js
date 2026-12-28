import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Payout } from '../models/Payout.js';
import { env } from '../config/env.js';
import { getRazorpayClient, isRazorpayConfigured } from '../config/razorpay.js';
import { REWARD_CONFIG } from '../config/rewards.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { awardTeachingPointsAndBadges } from './reward.routes.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createOrderSchema = z.object({
  body: z.object({
    bookingId: z.string().regex(objectIdRegex, 'Invalid booking ID'),
  }),
});

const verifyPaymentSchema = z.object({
  body: z.object({
    bookingId: z.string().regex(objectIdRegex, 'Invalid booking ID'),
    razorpay_order_id: z.string().min(5),
    razorpay_payment_id: z.string().min(5),
    razorpay_signature: z.string().min(10),
  }),
});

const failureSchema = z.object({
  body: z.object({
    bookingId: z.string().regex(objectIdRegex, 'Invalid booking ID'),
    razorpay_order_id: z.string().optional().default(''),
    reason: z.string().trim().max(300).optional().default('Payment failed or cancelled'),
  }),
});

// Create Razorpay order for an accepted booking
router.post(
  '/create-order',
  protect,
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      throw new ApiError(
        503,
        'Razorpay is not yet configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env.'
      );
    }

    const booking = await Booking.findById(req.body.bookingId).populate('service', 'title');
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (booking.learner.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Only the learner can pay for this booking.');
    }

    if (booking.bookingStatus !== 'accepted') {
      throw new ApiError(400, 'Payment is allowed only after the teacher accepts the booking.');
    }

    if (booking.paymentStatus === 'paid') {
      throw new ApiError(409, 'This booking has already been paid.');
    }

    const amountPaise = Math.round(booking.amountInr * 100);
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `sb_${booking._id.toString().slice(-12)}_${Date.now()}`,
      notes: {
        bookingId: booking._id.toString(),
        serviceTitle: booking.service?.title || 'Paid Learning Service',
      },
    });

    await Payment.create({
      booking: booking._id,
      service: booking.service._id,
      payer: req.user._id,
      teacher: booking.teacher,
      amountInr: booking.amountInr,
      amountPaise,
      currency: 'INR',
      gateway: 'razorpay',
      razorpayOrderId: order.id,
      status: 'created',
    });

    booking.paymentStatus = 'pending';
    await booking.save();

    return sendResponse(
      res,
      201,
      {
        orderId: order.id,
        amountPaise,
        amountInr: booking.amountInr,
        currency: 'INR',
        keyId: env.razorpay.keyId,
        serviceTitle: booking.service?.title,
      },
      'Razorpay order created.'
    );
  })
);

// Verify Razorpay payment signature securely with timing-safe comparison
router.post(
  '/verify',
  protect,
  validate(verifyPaymentSchema),
  asyncHandler(async (req, res) => {
    if (!isRazorpayConfigured()) {
      throw new ApiError(503, 'Razorpay is not configured on the server.');
    }

    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const payment = await Payment.findOne({ booking: bookingId, razorpayOrderId: razorpay_order_id });
    if (!payment) {
      throw new ApiError(404, 'Payment record not found.');
    }

    if (payment.payer.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Not authorized to verify this payment.');
    }

    const expectedSignature = crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
    const expBuffer = Buffer.from(expectedSignature, 'utf8');
    if (sigBuffer.length !== expBuffer.length || !crypto.timingSafeEqual(sigBuffer, expBuffer)) {
      payment.status = 'failed';
      payment.failureReason = 'Signature verification failed';
      await payment.save();
      await Booking.findByIdAndUpdate(bookingId, { $set: { paymentStatus: 'failed' } });
      throw new ApiError(400, 'Payment signature verification failed.');
    }

    payment.razorpayPaymentId = razorpay_payment_id;
    payment.status = 'paid';
    payment.paidAt = new Date();
    await payment.save();

    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: { paymentStatus: 'paid' } },
      { new: true }
    ).populate('service', 'title');

    // Create teacher payout tracking record (ready for manual transfer or RazorpayX/Route)
    const platformFeeInr = Math.round((payment.amountInr * env.platformFeePercent) / 100);
    const netAmountInr = Math.max(0, payment.amountInr - platformFeeInr);

    const existingPayout = await Payout.findOne({ payment: payment._id });
    if (!existingPayout) {
      await Payout.create({
        payment: payment._id,
        booking: booking._id,
        teacher: payment.teacher,
        grossAmountInr: payment.amountInr,
        platformFeeInr,
        netAmountInr,
        currency: 'INR',
        status: 'pending',
        provider: 'manual_tracking',
      });
    }

    const io = req.app.get('io');
    await awardTeachingPointsAndBadges({
      io,
      userId: payment.teacher,
      points: REWARD_CONFIG.pointsPerPaidTeachingBooking,
      activityTitle: `Paid Service: ${booking.service?.title || 'Learning Service'}`,
      description: `Completed booking payment (₹${payment.amountInr}).`,
    });

    await createNotification(io, {
      recipient: payment.teacher,
      type: 'account_activity',
      title: 'Payment Received for Booking',
      message: `₹${payment.amountInr} received for "${booking.service?.title}". Payout of ₹${netAmountInr} queued.`,
      link: '/bookings',
      metadata: { bookingId: booking._id, paymentId: payment._id },
    });

    return sendResponse(
      res,
      200,
      { payment: payment.toJSON(), booking: booking.toJSON() },
      'Payment verified successfully!'
    );
  })
);

// Record payment failure cleanly
router.post(
  '/failure',
  protect,
  validate(failureSchema),
  asyncHandler(async (req, res) => {
    const { bookingId, razorpay_order_id, reason } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.learner.toString() !== req.user._id.toString()) {
      throw new ApiError(404, 'Booking not found.');
    }

    booking.paymentStatus = 'failed';
    await booking.save();

    if (razorpay_order_id) {
      await Payment.findOneAndUpdate(
        { booking: bookingId, razorpayOrderId: razorpay_order_id },
        { $set: { status: 'failed', failureReason: reason } }
      );
    }

    return sendResponse(res, 200, { booking: booking.toJSON() }, 'Payment failure recorded.');
  })
);

// Current user's payment & teacher payout history
router.get(
  '/my',
  protect,
  asyncHandler(async (req, res) => {
    const [payments, payouts] = await Promise.all([
      Payment.find({ $or: [{ payer: req.user._id }, { teacher: req.user._id }] })
        .populate('service', 'title')
        .populate('payer', 'fullName')
        .populate('teacher', 'fullName')
        .sort({ createdAt: -1 }),
      Payout.find({ teacher: req.user._id })
        .populate('booking', 'preferredDateTime amountInr')
        .sort({ createdAt: -1 }),
    ]);

    return sendResponse(
      res,
      200,
      {
        payments: payments.map((p) => p.toJSON()),
        payouts: payouts.map((p) => p.toJSON()),
      },
      'Payment history retrieved.'
    );
  })
);

export default router;
