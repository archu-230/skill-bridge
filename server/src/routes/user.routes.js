import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Skill } from '../models/Skill.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadCertificate, uploadImage } from '../middleware/upload.js';
import {
  addCertificateSchema,
  updateProfileSchema,
  updateUserSkillsSchema,
} from '../validators/profile.validator.js';
import { deleteStoredFile, uploadBuffer } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';

const router = Router();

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

// Get current authenticated user's full profile
router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate(SKILL_POPULATE);
    return sendResponse(res, 200, { user: user.toJSON() }, 'Profile retrieved.');
  })
);

// Update current user's profile fields
router.patch(
  '/me',
  protect,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const updates = { ...req.body };

    if ('phoneNumber' in updates) {
      const normalized = updates.phoneNumber ? updates.phoneNumber.trim() : '';
      if (!normalized) {
        updates.phoneNumber = undefined;
      } else {
        const conflict = await User.findOne({
          phoneNumber: normalized,
          _id: { $ne: req.user._id },
        });
        if (conflict) {
          throw new ApiError(409, 'This phone number is already linked to another account.');
        }
        updates.phoneNumber = normalized;
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true }).populate(
      SKILL_POPULATE
    );

    return sendResponse(res, 200, { user: user.toJSON() }, 'Profile updated successfully.');
  })
);

// Update current user's teaching & learning skills
router.put(
  '/me/skills',
  protect,
  validate(updateUserSkillsSchema),
  asyncHandler(async (req, res) => {
    const uniqueTeach = [...new Set(req.body.skillsToTeach)];
    const uniqueLearn = [...new Set(req.body.skillsToLearn)];
    const allIds = [...new Set([...uniqueTeach, ...uniqueLearn])];

    if (allIds.length > 0) {
      const foundCount = await Skill.countDocuments({
        _id: { $in: allIds },
        isActive: true,
      });
      if (foundCount !== allIds.length) {
        throw new ApiError(400, 'One or more selected skills are invalid or inactive.');
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          skillsToTeach: uniqueTeach,
          skillsToLearn: uniqueLearn,
        },
      },
      { new: true }
    ).populate(SKILL_POPULATE);

    return sendResponse(res, 200, { user: user.toJSON() }, 'Skills updated successfully.');
  })
);

// Upload / replace profile picture
router.post(
  '/me/avatar',
  protect,
  uploadImage.single('avatar'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Please choose an image file to upload.');
    }

    const uploaded = await uploadBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      folder: 'avatars',
      resourceType: 'image',
    });

    const user = await User.findById(req.user._id);
    const oldPublicId = user.profilePicture?.publicId;
    user.profilePicture = uploaded;
    await user.save({ validateBeforeSave: false });
    await user.populate(SKILL_POPULATE);

    if (oldPublicId) {
      await deleteStoredFile(oldPublicId, 'image');
    }

    return sendResponse(res, 200, { user: user.toJSON() }, 'Profile picture updated.');
  })
);

// Upload optional certificate / proof of skill
router.post(
  '/me/certificates',
  protect,
  uploadCertificate.single('certificate'),
  validate(addCertificateSchema),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Please attach a certificate image or PDF file.');
    }

    const resourceType = req.file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const uploaded = await uploadBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      folder: 'certificates',
      resourceType,
    });

    const user = await User.findById(req.user._id);
    user.certificates.push({
      title: req.body.title,
      issuer: req.body.issuer || '',
      url: uploaded.url,
      publicId: uploaded.publicId,
      uploadedAt: new Date(),
    });
    await user.save({ validateBeforeSave: false });
    await user.populate(SKILL_POPULATE);

    return sendResponse(res, 201, { user: user.toJSON() }, 'Certificate added.');
  })
);

// Delete certificate
router.delete(
  '/me/certificates/:certificateId',
  protect,
  asyncHandler(async (req, res) => {
    const { certificateId } = req.params;
    const user = await User.findById(req.user._id);
    const cert = user.certificates.id(certificateId);
    if (!cert) {
      throw new ApiError(404, 'Certificate not found.');
    }

    const publicId = cert.publicId;
    cert.deleteOne();
    await user.save({ validateBeforeSave: false });
    await user.populate(SKILL_POPULATE);

    if (publicId) {
      await deleteStoredFile(publicId, 'auto');
    }

    return sendResponse(res, 200, { user: user.toJSON() }, 'Certificate removed.');
  })
);

// View another user's public profile
router.get(
  '/:userId',
  protect,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, 'Invalid user ID.');
    }

    const user = await User.findOne({ _id: userId, status: 'active' })
      .select(
        'fullName profilePicture bio location participationRole isOnlineAvailable skillsToTeach skillsToLearn certificates averageRating totalReviews pointsBalance createdAt'
      )
      .populate(SKILL_POPULATE);

    if (!user) {
      throw new ApiError(404, 'User profile not found.');
    }

    return sendResponse(res, 200, { user: user.toJSON() }, 'User profile retrieved.');
  })
);

export default router;
