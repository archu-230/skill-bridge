import { Router } from 'express';
import { Skill } from '../models/Skill.js';
import { Category } from '../models/Category.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCustomSkillSchema } from '../validators/skill.validator.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { slugify } from '../utils/slugify.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { category, search = '', page = 1, limit = 100 } = req.query;
    const filter = { isActive: true };

    if (category) {
      filter.category = category;
    }

    if (search.trim()) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 100));

    const [skills, total] = await Promise.all([
      Skill.find(filter)
        .populate('category', 'name slug color')
        .sort({ isCustom: 1, name: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Skill.countDocuments(filter),
    ]);

    return sendResponse(
      res,
      200,
      {
        skills,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
      'Skills retrieved.'
    );
  })
);

router.post(
  '/',
  protect,
  validate(createCustomSkillSchema),
  asyncHandler(async (req, res) => {
    const { name, categoryId, description } = req.body;

    const category = await Category.findOne({ _id: categoryId, isActive: true });
    if (!category) {
      throw new ApiError(404, 'Selected category does not exist.');
    }

    const slug = slugify(name);
    if (!slug) {
      throw new ApiError(400, 'Please enter a valid skill name.');
    }

    let existing = await Skill.findOne({ slug, category: category._id }).populate(
      'category',
      'name slug color'
    );

    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        await existing.save();
      }
      return sendResponse(res, 200, { skill: existing, existed: true }, 'Skill already exists.');
    }

    const skill = await Skill.create({
      name,
      slug,
      category: category._id,
      description,
      isCustom: true,
      createdBy: req.user._id,
      isActive: true,
    });

    await skill.populate('category', 'name slug color');

    return sendResponse(res, 201, { skill, existed: false }, 'Custom skill created.');
  })
);

export default router;
