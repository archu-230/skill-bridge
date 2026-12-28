import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createCustomSkillSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Skill name must be at least 2 characters').max(60),
    categoryId: z.string().regex(objectIdRegex, 'Please select a valid category'),
    description: z.string().trim().max(240).optional().default(''),
  }),
});
