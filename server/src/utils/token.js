import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export const AUTH_COOKIE_NAME = 'sb_token';

const ensureJwtSecret = () => {
  if (!env.jwtSecret || env.jwtSecret === 'replace_with_a_long_random_secret_string') {
    if (env.isProduction) {
      throw new ApiError(500, 'JWT_SECRET is not securely configured');
    }
  }
  return env.jwtSecret;
};

export const signAccessToken = (user) => {
  const secret = ensureJwtSecret();
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn: env.jwtExpiresIn }
  );
};

export const verifyAccessToken = (token) => {
  const secret = ensureJwtSecret();
  return jwt.verify(token, secret);
};

export const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
};

export const createRandomToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
};

export const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};
