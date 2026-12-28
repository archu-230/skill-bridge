import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Skill } from '../models/Skill.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

const PUBLIC_USER_FIELDS =
  'fullName profilePicture bio location participationRole isOnlineAvailable skillsToTeach skillsToLearn averageRating totalReviews pointsBalance createdAt';

const SKILL_POPULATE = [
  {
    path: 'skillsToTeach',
    select: 'name slug category isCustom',
    populate: { path: 'category', select: 'name slug color' },
  },
  {
    path: 'skillsToLearn',
    select: 'name slug category isCustom',
    populate: { path: 'category', select: 'name slug color' },
  },
];

// Exclude self, non-active accounts, and users blocked in either direction
const buildVisibilityFilter = (currentUser) => {
  const blockedIds = (currentUser.blockedUsers || []).map((id) => id.toString());
  return {
    _id: { $ne: currentUser._id, $nin: blockedIds },
    status: 'active',
    blockedUsers: { $ne: currentUser._id },
  };
};

// Automatic mutual skill matching (no match percentages!)
router.get(
  '/matches',
  protect,
  asyncHandler(async (req, res) => {
    const currentUser = await User.findById(req.user._id).select(
      'skillsToTeach skillsToLearn blockedUsers'
    );

    const myTeachIds = (currentUser.skillsToTeach || []).map((id) => id.toString());
    const myLearnIds = (currentUser.skillsToLearn || []).map((id) => id.toString());

    if (myTeachIds.length === 0 && myLearnIds.length === 0) {
      return sendResponse(
        res,
        200,
        {
          mutualMatches: [],
          oneWayMatches: [],
          needsSkills: true,
        },
        'Add skills you can teach and want to learn to get personalized matches.'
      );
    }

    const baseFilter = buildVisibilityFilter(currentUser);

    // Find mutual matches: they teach something I want AND they want something I teach
    let mutualCandidates = [];
    if (myTeachIds.length > 0 && myLearnIds.length > 0) {
      mutualCandidates = await User.find({
        ...baseFilter,
        skillsToTeach: { $in: myLearnIds },
        skillsToLearn: { $in: myTeachIds },
      })
        .select(PUBLIC_USER_FIELDS)
        .populate(SKILL_POPULATE)
        .sort({ averageRating: -1, pointsBalance: -1, createdAt: -1 })
        .limit(40);
    }

    const myTeachSet = new Set(myTeachIds);
    const myLearnSet = new Set(myLearnIds);
    const mutualIds = new Set();

    const mutualMatches = mutualCandidates.map((u) => {
      mutualIds.add(u._id.toString());
      const obj = u.toJSON();
      return {
        user: obj,
        matchType: 'mutual',
        theyCanTeachYou: (obj.skillsToTeach || []).filter((s) => myLearnSet.has(s._id.toString())),
        youCanTeachThem: (obj.skillsToLearn || []).filter((s) => myTeachSet.has(s._id.toString())),
      };
    });

    // Secondary recommendations: users who teach at least one skill I want to learn
    let oneWayMatches = [];
    if (myLearnIds.length > 0) {
      const oneWayCandidates = await User.find({
        ...baseFilter,
        _id: {
          $ne: currentUser._id,
          $nin: [...(currentUser.blockedUsers || []).map((id) => id.toString()), ...mutualIds],
        },
        skillsToTeach: { $in: myLearnIds },
      })
        .select(PUBLIC_USER_FIELDS)
        .populate(SKILL_POPULATE)
        .sort({ averageRating: -1, pointsBalance: -1, createdAt: -1 })
        .limit(30);

      oneWayMatches = oneWayCandidates.map((u) => {
        const obj = u.toJSON();
        return {
          user: obj,
          matchType: 'one-way',
          theyCanTeachYou: (obj.skillsToTeach || []).filter((s) => myLearnSet.has(s._id.toString())),
          youCanTeachThem: [],
        };
      });
    }

    return sendResponse(
      res,
      200,
      {
        mutualMatches,
        oneWayMatches,
        needsSkills: false,
      },
      'Skill matches retrieved.'
    );
  })
);

// Manual search & filters
router.get(
  '/search',
  protect,
  asyncHandler(async (req, res) => {
    const {
      skill = '',
      category = '',
      location = '',
      online = 'all',
      role = 'all',
      page = 1,
      limit = 12,
    } = req.query;

    const currentUser = await User.findById(req.user._id).select('blockedUsers');
    const filter = buildVisibilityFilter(currentUser);

    // Filter by skill name and/or category against skillsToTeach
    const skillQuery = { isActive: true };
    let hasSkillFilter = false;

    if (skill.trim()) {
      skillQuery.name = { $regex: skill.trim(), $options: 'i' };
      hasSkillFilter = true;
    }

    if (category && mongoose.Types.ObjectId.isValid(category)) {
      skillQuery.category = category;
      hasSkillFilter = true;
    }

    if (hasSkillFilter) {
      const matchingSkills = await Skill.find(skillQuery).select('_id');
      const skillIds = matchingSkills.map((s) => s._id);
      if (skillIds.length === 0) {
        return sendResponse(
          res,
          200,
          {
            users: [],
            pagination: { total: 0, page: 1, limit: Number(limit) || 12, pages: 0 },
          },
          'No matching users found.'
        );
      }
      filter.$or = [
        { skillsToTeach: { $in: skillIds } },
        { skillsToLearn: { $in: skillIds } },
      ];
    }

    if (location.trim()) {
      filter.location = { $regex: location.trim(), $options: 'i' };
    }

    if (online === 'true') {
      filter.isOnlineAvailable = true;
    } else if (online === 'false') {
      filter.isOnlineAvailable = false;
    }

    if (role === 'teach') {
      filter.participationRole = { $in: ['teach', 'both'] };
    } else if (role === 'learn') {
      filter.participationRole = { $in: ['learn', 'both'] };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(PUBLIC_USER_FIELDS)
        .populate(SKILL_POPULATE)
        .sort({ averageRating: -1, pointsBalance: -1, createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    return sendResponse(
      res,
      200,
      {
        users: users.map((u) => u.toJSON()),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
      'Search results retrieved.'
    );
  })
);

export default router;
