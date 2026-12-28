import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  setAuthCookie(res, result.token);
  return sendResponse(
    res,
    201,
    result,
    'Account created! Please verify your email address.'
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Logged in successfully.');
});

export const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({ ...req.body, requireAdmin: true });
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Admin login successful.');
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  return sendResponse(res, 200, null, 'Logged out successfully.');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendResponse(res, 200, { user: req.user.toJSON() }, 'Current user retrieved.');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmailToken(req.body.token);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Email address verified successfully.');
});

export const resendVerificationEmail = asyncHandler(async (req, res) => {
  const result = await authService.resendVerification({
    user: req.user || null,
    email: req.body.email,
  });
  return sendResponse(
    res,
    200,
    result,
    result.alreadyVerified
      ? 'Your email address is already verified.'
      : 'If the account exists, a verification link has been sent.'
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  return sendResponse(
    res,
    200,
    result,
    'If an account exists with that email, a password reset link has been sent.'
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Password reset successfully.');
});

export const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.signInWithFirebaseGoogle(req.body);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Signed in with Google successfully.');
});

export const phoneLogin = asyncHandler(async (req, res) => {
  const result = await authService.signInWithFirebasePhone(req.body);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, result, 'Signed in with phone OTP successfully.');
});
