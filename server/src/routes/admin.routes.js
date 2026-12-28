import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Skill } from '../models/Skill.js';
import { ExchangeRequest } from '../models/ExchangeRequest.js';
import { Report } from '../models/Report.js';
import { PaidService } from '../models/PaidService.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Payout } from '../models/Payout.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/notification.service.js';
import { slugify } from '../utils/slugify.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

// Every admin endpoint requires authentication + admin role
router.use(protect, authorize('admin'));

const updateUserStatusSchema = z.object({
  body: z.object({
    status: z.enum(['active', 'suspended', 'deactivated']),
    reason: z.string().trim().max(300).optional().default(''),
  }),
});

const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).optional().default(''),
    color: z.string().trim().max(20).optional().default('#5B4BFF'),
  }),
});

const updateReportSchema = z.object({
  body: z.object({
    status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']),
    adminNote: z.string().trim().max(400).optional().default(''),
  }),
});

const updatePayoutSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'processing', 'transferred', 'failed']),
    transferReference: z.string().trim().max(120).optional().default(''),
    notes: z.string().trim().max(300).optional().default(''),
  }),
});

// Dashboard stats & Recharts series
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      deactivatedUsers,
      totalSkills,
      totalCategories,
      totalExchanges,
      pendingExchanges,
      acceptedExchanges,
      rejectedExchanges,
      totalServices,
      totalBookings,
      openReports,
      paymentAgg,
      payoutPendingAgg,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'suspended' }),
      User.countDocuments({ status: 'deactivated' }),
      Skill.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
      ExchangeRequest.countDocuments({}),
      ExchangeRequest.countDocuments({ status: 'pending' }),
      ExchangeRequest.countDocuments({ status: 'accepted' }),
      ExchangeRequest.countDocuments({ status: 'rejected' }),
      PaidService.countDocuments({}),
      Booking.countDocuments({}),
      Report.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, totalInr: { $sum: '$amountInr' }, count: { $sum: 1 } } },
      ]),
      Payout.aggregate([
        { $match: { status: { $in: ['pending', 'processing'] } } },
        { $group: { _id: null, totalInr: { $sum: '$netAmountInr' }, count: { $sum: 1 } } },
      ]),
    ]);

    return sendResponse(
      res,
      200,
      {
        stats: {
          users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers, deactivated: deactivatedUsers },
          skills: totalSkills,
          categories: totalCategories,
          exchanges: { total: totalExchanges, pending: pendingExchanges, accepted: acceptedExchanges, rejected: rejectedExchanges },
          paidServices: totalServices,
          bookings: totalBookings,
          openReports,
          payments: {
            paidCount: paymentAgg[0]?.count || 0,
            totalRevenueInr: paymentAgg[0]?.totalInr || 0,
            pendingPayoutCount: payoutPendingAgg[0]?.count || 0,
            pendingPayoutInr: payoutPendingAgg[0]?.totalInr || 0,
          },
        },
        charts: {
          exchangeStatus: [
            { name: 'Pending', count: pendingExchanges },
            { name: 'Accepted', count: acceptedExchanges },
            { name: 'Rejected', count: rejectedExchanges },
          ],
          platformOverview: [
            { name: 'Users', count: totalUsers },
            { name: 'Skills', count: totalSkills },
            { name: 'Exchanges', count: totalExchanges },
            { name: 'Services', count: totalServices },
            { name: 'Bookings', count: totalBookings },
          ],
        },
      },
      'Admin statistics retrieved.'
    );
  })
);

// Users management
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { search = '', status = 'all' } = req.query;
    const filter = {};
    if (status !== 'all' && ['active', 'suspended', 'deactivated'].includes(status)) {
      filter.status = status;
    }
    if (search.trim()) {
      filter.$or = [
        { fullName: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
        { location: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .select('fullName email phoneNumber role participationRole status suspensionReason location pointsBalance averageRating createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    return sendResponse(res, 200, { users: users.map((u) => u.toJSON()) }, 'Users retrieved.');
  })
);

router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid user ID.');
    }
    if (req.params.id === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot suspend or deactivate your own admin account.');
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: req.body.status,
          suspensionReason: req.body.status === 'active' ? '' : req.body.reason,
        },
      },
      { new: true }
    );

    if (!user) throw new ApiError(404, 'User not found.');

    await createNotification(req.app.get('io'), {
      recipient: user._id,
      type: 'account_activity',
      title: `Account status: ${req.body.status}`,
      message: req.body.reason || `Your account status has been updated to ${req.body.status}.`,
    });

    return sendResponse(res, 200, { user: user.toJSON() }, 'User status updated.');
  })
);

// Categories & Skills management
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await Category.find({}).sort({ name: 1 });
    return sendResponse(res, 200, { categories }, 'All categories retrieved.');
  })
);

router.post(
  '/categories',
  validate(createCategorySchema),
  asyncHandler(async (req, res) => {
    const slug = slugify(req.body.name);
    const existing = await Category.findOne({ slug });
    if (existing) throw new ApiError(409, 'Category already exists.');
    const category = await Category.create({
      name: req.body.name,
      slug,
      description: req.body.description,
      color: req.body.color,
      isPredefined: false,
      isActive: true,
    });
    return sendResponse(res, 201, { category }, 'Category created.');
  })
);

router.patch(
  '/categories/:id/toggle',
  asyncHandler(async (req, res) => {
    const cat = await Category.findById(req.params.id);
    if (!cat) throw new ApiError(404, 'Category not found.');
    cat.isActive = !cat.isActive;
    await cat.save();
    return sendResponse(res, 200, { category: cat }, 'Category updated.');
  })
);

router.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    const skills = await Skill.find({}).populate('category', 'name color').sort({ name: 1 }).limit(300);
    return sendResponse(res, 200, { skills }, 'All skills retrieved.');
  })
);

router.patch(
  '/skills/:id/toggle',
  asyncHandler(async (req, res) => {
    const skill = await Skill.findById(req.params.id);
    if (!skill) throw new ApiError(404, 'Skill not found.');
    skill.isActive = !skill.isActive;
    await skill.save();
    return sendResponse(res, 200, { skill }, 'Skill updated.');
  })
);

// Exchanges oversight
router.get(
  '/exchanges',
  asyncHandler(async (_req, res) => {
    const exchanges = await ExchangeRequest.find({})
      .populate('sender', 'fullName email')
      .populate('receiver', 'fullName email')
      .populate('offeredSkill', 'name')
      .populate('requestedSkill', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
    return sendResponse(res, 200, { exchanges }, 'Exchanges retrieved.');
  })
);

// Reports management
router.get(
  '/reports',
  asyncHandler(async (_req, res) => {
    const reports = await Report.find({})
      .populate('reporter', 'fullName email')
      .populate('reportedUser', 'fullName email status')
      .sort({ createdAt: -1 })
      .limit(100);
    return sendResponse(res, 200, { reports }, 'Reports retrieved.');
  })
);

router.patch(
  '/reports/:id',
  validate(updateReportSchema),
  asyncHandler(async (req, res) => {
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: req.body.status,
          adminNote: req.body.adminNote,
          handledBy: req.user._id,
        },
      },
      { new: true }
    );
    if (!report) throw new ApiError(404, 'Report not found.');
    return sendResponse(res, 200, { report }, 'Report updated.');
  })
);

// Paid services, bookings, payments & payouts management
router.get(
  '/commerce',
  asyncHandler(async (_req, res) => {
    const [services, bookings, payments, payouts] = await Promise.all([
      PaidService.find({}).populate('teacher', 'fullName').populate('category', 'name').sort({ createdAt: -1 }).limit(100),
      Booking.find({}).populate('service', 'title').populate('learner', 'fullName').populate('teacher', 'fullName').sort({ createdAt: -1 }).limit(100),
      Payment.find({}).populate('service', 'title').populate('payer', 'fullName').populate('teacher', 'fullName').sort({ createdAt: -1 }).limit(100),
      Payout.find({}).populate('teacher', 'fullName email').sort({ createdAt: -1 }).limit(100),
    ]);
    return sendResponse(res, 200, { services, bookings, payments, payouts }, 'Commerce data retrieved.');
  })
);

router.patch(
  '/services/:id/toggle',
  asyncHandler(async (req, res) => {
    const svc = await PaidService.findById(req.params.id);
    if (!svc) throw new ApiError(404, 'Service not found.');
    svc.isActive = !svc.isActive;
    await svc.save();
    return sendResponse(res, 200, { service: svc }, 'Service status updated.');
  })
);

router.patch(
  '/payouts/:id',
  validate(updatePayoutSchema),
  asyncHandler(async (req, res) => {
    const payout = await Payout.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: req.body.status,
          transferReference: req.body.transferReference,
          notes: req.body.notes,
          processedBy: req.user._id,
          ...(req.body.status === 'transferred' ? { transferredAt: new Date() } : {}),
        },
      },
      { new: true }
    );
    if (!payout) throw new ApiError(404, 'Payout not found.');
    return sendResponse(res, 200, { payout }, 'Payout updated.');
  })
);

export default router;
