import { Router } from 'express';
import { Category } from '../models/Category.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await Category.find({ isActive: true }).sort({
      isPredefined: -1,
      name: 1,
    });
    return sendResponse(res, 200, { categories }, 'Categories retrieved.');
  })
);

export default router;
