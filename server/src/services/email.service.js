import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

const isSmtpConfigured = () => {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
};

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }

  return transporter;
};

export const sendEmail = async ({ to, subject, html, text, devPreviewUrl }) => {
  const smtpTransporter = getTransporter();

  if (!smtpTransporter) {
    console.log('\n========================================');
    console.log(`[Email DEV Preview] To: ${to}`);
    console.log(`[Email DEV Preview] Subject: ${subject}`);
    if (devPreviewUrl) {
      console.log(`[Email DEV Preview] Action Link: ${devPreviewUrl}`);
    } else if (text) {
      console.log(`[Email DEV Preview] Body: ${text}`);
    }
    console.log('========================================\n');
    return { delivered: false, mode: 'dev-log' };
  }

  const info = await smtpTransporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, mode: 'smtp', messageId: info.messageId };
};

export const sendVerificationEmail = async ({ to, fullName, verificationUrl }) => {
  const subject = 'Verify your email — Skill Bridge';
  const text = `Hi ${fullName},\n\nWelcome to Skill Bridge! Please verify your email address by clicking this link:\n${verificationUrl}\n\nThis link expires in 24 hours.`;
  const html = `
    <div style="font-family: Georgia, 'Times New Roman', Times, serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e6e9f4; border-radius: 12px;">
      <h2 style="color: #5B4BFF; margin-top: 0;">Welcome to Skill Bridge!</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>Please verify your email address to activate all Skill Bridge features.</p>
      <p style="margin: 28px 0;">
        <a href="${verificationUrl}" style="background: #5B4BFF; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold;">
          Verify Email Address
        </a>
      </p>
      <p style="color: #5B627A; font-size: 13px;">Or paste this link into your browser:<br />${verificationUrl}</p>
      <p style="color: #5B627A; font-size: 12px;">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html, devPreviewUrl: verificationUrl });
};

export const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  const subject = 'Reset your password — Skill Bridge';
  const text = `Hi ${fullName},\n\nWe received a request to reset your Skill Bridge password. Click the link below to set a new password:\n${resetUrl}\n\nThis link expires in 1 hour.`;
  const html = `
    <div style="font-family: Georgia, 'Times New Roman', Times, serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e6e9f4; border-radius: 12px;">
      <h2 style="color: #5B4BFF; margin-top: 0;">Password Reset Request</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>Click the button below to reset your Skill Bridge password.</p>
      <p style="margin: 28px 0;">
        <a href="${resetUrl}" style="background: #FF5C8A; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold;">
          Reset Password
        </a>
      </p>
      <p style="color: #5B627A; font-size: 13px;">Or paste this link into your browser:<br />${resetUrl}</p>
      <p style="color: #5B627A; font-size: 12px;">This link expires in 1 hour. If you did not request a password reset, please ignore this email.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html, devPreviewUrl: resetUrl });
};
