import { Badge } from '../models/Badge.js';
import { slugify } from './slugify.js';

const DEFAULT_BADGES = [
  {
    name: 'First Lesson Taught',
    description: 'Earned your very first teaching points on Skill Bridge.',
    color: '#00B894',
    requiredPoints: 50,
  },
  {
    name: 'Helpful Mentor',
    description: 'Reached 150 teaching points by actively sharing your skills.',
    color: '#5B4BFF',
    requiredPoints: 150,
  },
  {
    name: 'Community Guide',
    description: 'Reached 300 teaching points helping learners grow.',
    color: '#FF5C8A',
    requiredPoints: 300,
  },
  {
    name: 'Master Educator',
    description: 'Reached 500 teaching points as a standout Skill Bridge teacher.',
    color: '#FF9F1C',
    requiredPoints: 500,
  },
];

export const seedBadges = async () => {
  try {
    for (const item of DEFAULT_BADGES) {
      const slug = slugify(item.name);
      await Badge.findOneAndUpdate(
        { slug },
        {
          $setOnInsert: {
            name: item.name,
            slug,
            description: item.description,
            color: item.color,
            requiredPoints: item.requiredPoints,
            isActive: true,
          },
        },
        { upsert: true }
      );
    }
    console.log('[Seed] Teaching badges verified.');
  } catch (error) {
    console.error('[Seed] Failed to seed badges:', error.message);
  }
};
