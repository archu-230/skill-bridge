import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createExchangeSchema = z.object({
  body: z
    .object({
      receiverId: z.string().regex(objectIdRegex, 'Invalid receiver user ID'),
      requestType: z.enum(['mutual', 'one-way']),
      offeredSkillId: z
        .string()
        .regex(objectIdRegex, 'Invalid offered skill ID')
        .optional()
        .nullable()
        .or(z.literal('')),
      requestedSkillId: z.string().regex(objectIdRegex, 'Please select a skill you want to learn'),
      message: z.string().trim().max(400, 'Message cannot exceed 400 characters').optional().default(''),
    })
    .refine(
      (data) => data.requestType !== 'mutual' || Boolean(data.offeredSkillId),
      {
        message: 'Please select a skill you can teach for a mutual exchange.',
        path: ['offeredSkillId'],
      }
    ),
});

export const rejectExchangeSchema = z.object({
  body: z.object({
    reason: z.string().trim().max(240).optional().default(''),
  }),
});

export const adminOverrideExchangeSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'accepted', 'rejected']),
    adminNote: z.string().trim().min(3, 'Please provide an administrative note.').max(400),
  }),
});
