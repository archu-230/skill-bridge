import { Category } from '../models/Category.js';
import { Skill } from '../models/Skill.js';
import { slugify } from './slugify.js';

const PREDEFINED_CATEGORIES = [
  {
    name: 'Technology',
    description: 'Programming, web development, data, AI, and digital tools.',
    color: '#5B4BFF',
    skills: ['JavaScript', 'Python', 'React.js', 'Node.js', 'UI/UX Design', 'Data Science', 'SQL'],
  },
  {
    name: 'Languages',
    description: 'Spoken and written languages from around the world.',
    color: '#FF5C8A',
    skills: ['English', 'Spanish', 'French', 'Hindi', 'Tamil', 'Japanese', 'German'],
  },
  {
    name: 'Art',
    description: 'Drawing, painting, illustration, photography, and crafts.',
    color: '#FF9F1C',
    skills: ['Digital Illustration', 'Watercolor Painting', 'Sketching', 'Photography', 'Calligraphy'],
  },
  {
    name: 'Cooking',
    description: 'Baking, cuisines, meal prep, and culinary skills.',
    color: '#00B894',
    skills: ['Indian Cooking', 'Baking', 'Italian Cuisine', 'Healthy Meal Prep', 'Desserts'],
  },
  {
    name: 'Music',
    description: 'Instruments, singing, production, and music theory.',
    color: '#00A8E8',
    skills: ['Guitar', 'Piano', 'Vocals', 'Music Production', 'Drums'],
  },
  {
    name: 'Business',
    description: 'Marketing, finance, leadership, communication, and strategy.',
    color: '#7B61FF',
    skills: ['Digital Marketing', 'Public Speaking', 'Personal Finance', 'Excel', 'Project Management'],
  },
  {
    name: 'Other',
    description: 'Fitness, hobbies, lifestyle, and other unique skills.',
    color: '#64748B',
    skills: ['Yoga', 'Chess', 'Video Editing', 'Content Writing'],
  },
];

export const seedCategoriesAndSkills = async () => {
  try {
    for (const entry of PREDEFINED_CATEGORIES) {
      const catSlug = slugify(entry.name);
      const category = await Category.findOneAndUpdate(
        { slug: catSlug },
        {
          $setOnInsert: {
            name: entry.name,
            slug: catSlug,
            description: entry.description,
            color: entry.color,
            isPredefined: true,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );

      for (const skillName of entry.skills) {
        const sSlug = slugify(skillName);
        await Skill.findOneAndUpdate(
          { slug: sSlug, category: category._id },
          {
            $setOnInsert: {
              name: skillName,
              slug: sSlug,
              category: category._id,
              isCustom: false,
              isActive: true,
            },
          },
          { upsert: true }
        );
      }
    }
    console.log('[Seed] Predefined categories and starter skills verified.');
  } catch (error) {
    console.error('[Seed] Failed to seed categories/skills:', error.message);
  }
};
