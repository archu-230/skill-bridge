import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { getFirebaseAuth } from '../config/firebase.js';
import { ApiError } from '../utils/ApiError.js';
import { createRandomToken, hashToken, signAccessToken } from '../utils/token.js';
import { sendPasswordResetEmail, sendVerificationEmail } from './email.service.js';

const BCRYPT_ROUNDS = 12;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

const buildAuthResult = (user) => {
  const token = signAccessToken(user);
  return {
    token,
    user: user.toJSON(),
  };
};

const ensureAccountActive = (user) => {
  if (user.status === 'suspended') {
    throw new ApiError(
      403,
      user.suspensionReason
        ? `Your account is suspended: ${user.suspensionReason}`
        : 'Your account has been suspended. Please contact support.'
    );
  }
  if (user.status === 'deactivated') {
    throw new ApiError(403, 'Your account has been deactivated.');
  }
};

const issueEmailVerification = async (user) => {
  const { rawToken, tokenHash } = createRandomToken();
  user.emailVerificationTokenHash = tokenHash;
  user.emailVerificationExpires = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);
  await user.save({ validateBeforeSave: false });

  const verificationUrl = `${env.primaryClientUrl}/verify-email?token=${rawToken}`;
  const delivery = await sendVerificationEmail({
    to: user.email,
    fullName: user.fullName,
    verificationUrl,
  });

  return {
    delivery,
    ...(env.isProduction ? {} : { devVerificationUrl: verificationUrl }),
  };
};

export const registerUser = async ({ fullName, email, password, participationRole, phoneNumber }) => {
  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const normalizedPhone = phoneNumber ? phoneNumber.trim() : undefined;
  if (normalizedPhone) {
    const existingPhone = await User.findOne({ phoneNumber: normalizedPhone });
    if (existingPhone) {
      throw new ApiError(409, 'An account with this phone number already exists.');
    }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    fullName,
    email,
    passwordHash,
    participationRole: participationRole || 'both',
    phoneNumber: normalizedPhone,
    authProviders: ['local'],
    isEmailVerified: false,
    lastLoginAt: new Date(),
  });

  const verificationInfo = await issueEmailVerification(user);
  const auth = buildAuthResult(user);

  return {
    ...auth,
    emailDelivery: verificationInfo.delivery,
    ...(verificationInfo.devVerificationUrl
      ? { devVerificationUrl: verificationInfo.devVerificationUrl }
      : {}),
  };
};

export const loginUser = async ({ email, password, requireAdmin = false }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  ensureAccountActive(user);

  if (requireAdmin && user.role !== 'admin') {
    throw new ApiError(403, 'Admin access required.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return buildAuthResult(user);
};

export const verifyEmailToken = async (rawToken) => {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return buildAuthResult(user);
};

export const resendVerification = async ({ user, email }) => {
  const targetUser = user || (email ? await User.findOne({ email }) : null);

  if (!targetUser) {
    // Avoid user enumeration when called publicly
    return { sent: true };
  }

  if (!targetUser.email) {
    throw new ApiError(400, 'No email address is linked to this account.');
  }

  if (targetUser.isEmailVerified) {
    return { alreadyVerified: true, sent: false };
  }

  const verificationInfo = await issueEmailVerification(targetUser);
  return {
    sent: true,
    emailDelivery: verificationInfo.delivery,
    ...(verificationInfo.devVerificationUrl
      ? { devVerificationUrl: verificationInfo.devVerificationUrl }
      : {}),
  };
};

export const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    // Return uniform response to prevent email enumeration
    return { sent: true };
  }

  const { rawToken, tokenHash } = createRandomToken();
  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.primaryClientUrl}/reset-password?token=${rawToken}`;
  const delivery = await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    resetUrl,
  });

  return {
    sent: true,
    emailDelivery: delivery,
    ...(env.isProduction ? {} : { devResetUrl: resetUrl }),
  };
};

export const resetPassword = async ({ token, password }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +passwordHash');

  if (!user) {
    throw new ApiError(400, 'Password reset link is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  if (!user.authProviders.includes('local')) {
    user.authProviders.push('local');
  }
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return buildAuthResult(user);
};

const verifyFirebaseIdToken = async (idToken) => {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) {
    throw new ApiError(
      503,
      'Firebase authentication is not yet configured on the server. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to server/.env.'
    );
  }

  try {
    return await firebaseAuth.verifyIdToken(idToken, true);
  } catch {
    throw new ApiError(401, 'Invalid or expired Firebase authentication token.');
  }
};

export const signInWithFirebaseGoogle = async ({ idToken, participationRole }) => {
  const decoded = await verifyFirebaseIdToken(idToken);
  if (!decoded.email) {
    throw new ApiError(400, 'Google account did not return an email address.');
  }

  const normalizedEmail = decoded.email.toLowerCase();
  let user = await User.findOne({
    $or: [{ firebaseUid: decoded.uid }, { email: normalizedEmail }],
  });

  if (!user) {
    user = await User.create({
      fullName: decoded.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      firebaseUid: decoded.uid,
      authProviders: ['google'],
      participationRole: participationRole || 'both',
      isEmailVerified: Boolean(decoded.email_verified),
      profilePicture: { url: decoded.picture || '', publicId: '' },
      lastLoginAt: new Date(),
    });
  } else {
    ensureAccountActive(user);
    if (!user.firebaseUid) user.firebaseUid = decoded.uid;
    if (!user.authProviders.includes('google')) user.authProviders.push('google');
    if (decoded.email_verified) user.isEmailVerified = true;
    if (!user.profilePicture?.url && decoded.picture) {
      user.profilePicture = { url: decoded.picture, publicId: '' };
    }
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });
  }

  return buildAuthResult(user);
};

export const signInWithFirebasePhone = async ({ idToken, fullName, email, participationRole }) => {
  const decoded = await verifyFirebaseIdToken(idToken);
  const phoneNumber = decoded.phone_number;
  if (!phoneNumber) {
    throw new ApiError(400, 'Firebase token does not contain a verified phone number.');
  }

  let user = await User.findOne({
    $or: [{ firebaseUid: decoded.uid }, { phoneNumber }],
  });

  let verificationInfo = null;

  if (!user) {
    if (!email) {
      throw new ApiError(
        400,
        'An email address is required to finish creating your account with phone OTP.'
      );
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      throw new ApiError(409, 'An account with this email already exists. Please log in with email first.');
    }

    user = await User.create({
      fullName: fullName || `Learner ${phoneNumber.slice(-4)}`,
      email,
      phoneNumber,
      firebaseUid: decoded.uid,
      authProviders: ['phone'],
      participationRole: participationRole || 'both',
      isPhoneVerified: true,
      isEmailVerified: false,
      lastLoginAt: new Date(),
    });

    verificationInfo = await issueEmailVerification(user);
  } else {
    ensureAccountActive(user);
    if (!user.firebaseUid) user.firebaseUid = decoded.uid;
    if (!user.authProviders.includes('phone')) user.authProviders.push('phone');
    user.isPhoneVerified = true;
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });
  }

  const auth = buildAuthResult(user);
  return {
    ...auth,
    ...(verificationInfo?.devVerificationUrl
      ? { devVerificationUrl: verificationInfo.devVerificationUrl }
      : {}),
  };
};
