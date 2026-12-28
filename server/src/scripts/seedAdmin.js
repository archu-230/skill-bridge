import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';

const run = async () => {
  const email = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || '';
  const fullName = (process.env.SEED_ADMIN_NAME || 'Skill Bridge Admin').trim();

  if (!email || !password) {
    console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env before running this script.');
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    process.exit(1);
  }

  const existing = await User.findOne({ email });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.role = 'admin';
    existing.passwordHash = passwordHash;
    existing.isEmailVerified = true;
    existing.status = 'active';
    if (!existing.authProviders.includes('local')) {
      existing.authProviders.push('local');
    }
    await existing.save();
    console.log(`[SeedAdmin] Updated existing user to admin: ${email}`);
  } else {
    await User.create({
      fullName,
      email,
      passwordHash,
      role: 'admin',
      participationRole: 'both',
      authProviders: ['local'],
      isEmailVerified: true,
      status: 'active',
    });
    console.log(`[SeedAdmin] Created admin account: ${email}`);
  }

  await disconnectDatabase();
};

run().catch((err) => {
  console.error('[SeedAdmin] Failed:', err.message);
  process.exit(1);
});
