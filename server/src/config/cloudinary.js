import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

let configured = false;

export const isCloudinaryConfigured = () => {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
};

export const getCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
};
