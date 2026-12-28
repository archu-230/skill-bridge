import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { PaidService } from '../models/PaidService.js';
import { Category } from '../models/Category.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createServiceSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3, 'Title is required').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
    categoryId: z.string().regex(objectIdRegex, 'Please select a valid category'),
    skillId: z.string().regex(objectIdRegex).optional().nullable().or(z.literal('')),
    priceInr: z.coerce.number().min(1, 'Price must be at least ₹1').max(500000),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional().default(60),
  }),
});

const updateServiceSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(1500).optional(),
    priceInr: z.coerce.number().min(1).max(500000).optional(),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
    isActive: z.boolean().optional(),
  }),
});

const SERVICE_POPULATE = [
  { path: 'teacher', select: 'fullName profilePicture location averageRating totalReviews isOnlineAvailable' },
  { path: 'category', select: 'name slug color' },
  { path: 'skill', select: 'name' },
];

// Browse active paid learning services (separate from free skill exchanges)
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { category = '', search = '', mine = 'false' } = req.query;
    const filter = {};

    if (mine === 'true') {
      filter.teacher = req.user._id;
    } else {
      filter.isActive = true;
    }

    if (category && mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    }

    if (search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const services = await PaidService.find(filter)
      .populate(SERVICE_POPULATE)
      .sort({ createdAt: -1 })
      .limit(100);

    return sendResponse(
      res,
      200,
      { services: services.map((s) => s.toJSON()) },
      'Paid services retrieved.'
    );
  })
);

// Get single paid service details
router.get(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid service ID.');
    }

    const service = await PaidService.findById(req.params.id).populate(SERVICE_POPULATE);
    if (!service) {
      throw new ApiError(404, 'Paid service not found.');
    }

    return sendResponse(res, 200, { service: service.toJSON() }, 'Service details retrieved.');
  })
);

// Teacher creates a paid learning service
router.post(
  '/',
  protect,
  validate(createServiceSchema),
  asyncHandler(async (req, res) => {
    const { title, description, categoryId, skillId, priceInr, durationMinutes } = req.body;

    const category = await Category.findOne({ _id: categoryId, isActive: true });
    if (!category) {
      throw new ApiError(404, 'Selected category not found.');
    }

    const service = await PaidService.create({
      teacher: req.user._id,
      title,
      description,
      category: category._id,
      skill: skillId || null,
      priceInr,
      durationMinutes,
      isActive: true,
    });

    await service.populate(SERVICE_POPULATE);
    return sendResponse(res, 201, { service: service.toJSON() }, 'Paid service listing created.');
  })
);

// Teacher updates own paid service
router.patch(
  '/:id',
  protect,
  validate(updateServiceSchema),
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid service ID.');
    }

    const service = await PaidService.findById(req.params.id);
    if (!service) {
      throw new ApiError(404, 'Service not found.');
    }

    if (service.teacher.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new ApiError(403, 'You can only edit your own services.');
    }

    Object.assign(service, req.body);
    await service.save();
    await service.populate(SERVICE_POPULATE);

    return sendResponse(res, 200, { service: service.toJSON() }, 'Service updated.');
  })
);

export default router;
