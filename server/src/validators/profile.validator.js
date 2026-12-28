import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const updateProfileSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80).optional(),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, 'Please enter a valid phone number')
      .optional()
      .or(z.literal('')),
    bio: z.string().trim().max(500, 'Biography cannot exceed 500 characters').optional(),
    location: z.string().trim().max(100, 'Location cannot exceed 100 characters').optional(),
    participationRole: z.enum(['teach', 'learn', 'both']).optional(),
    isOnlineAvailable: z.boolean().optional(),
  }),
});

export const updateUserSkillsSchema = z.object({
  body: z.object({
    skillsToTeach: z
      .array(z.string().regex(objectIdRegex, 'Invalid skill ID'))
      .max(50, 'You can select up to 50 teaching skills'),
    skillsToLearn: z
      .array(z.string().regex(objectIdRegex, 'Invalid skill ID'))
      .max(50, 'You can select up to 50 learning skills'),
  }),
});

export const addCertificateSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2, 'Certificate title is required').max(120),
    issuer: z.string().trim().max(120).optional().default(''),
  }),
});
