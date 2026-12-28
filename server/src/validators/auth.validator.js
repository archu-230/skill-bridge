import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: passwordSchema,
    participationRole: z.enum(['teach', 'learn', 'both']).default('both'),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, 'Please enter a valid phone number')
      .optional()
      .or(z.literal('')),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const verifyEmailSchema = z.object({
  body: z.object({
    token: z.string().trim().min(10, 'Verification token is required'),
  }),
});

export const resendVerificationSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase().optional(),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().trim().min(10, 'Reset token is required'),
    password: passwordSchema,
  }),
});

export const firebaseGoogleSchema = z.object({
  body: z.object({
    idToken: z.string().trim().min(20, 'Firebase ID token is required'),
    participationRole: z.enum(['teach', 'learn', 'both']).optional(),
  }),
});

export const firebasePhoneSchema = z.object({
  body: z.object({
    idToken: z.string().trim().min(20, 'Firebase ID token is required'),
    fullName: z.string().trim().min(2).max(80).optional(),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase().optional(),
    participationRole: z.enum(['teach', 'learn', 'both']).optional(),
  }),
});
