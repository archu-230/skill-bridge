import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { getCloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const LOCAL_UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

const MIME_EXT_MAP = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'audio/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
  'audio/wav': '.wav',
};

const uploadToCloudinary = (cloudinary, fileBuffer, folder, resourceType) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `skill-bridge/${folder}`,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(fileBuffer);
  });
};

export const uploadBuffer = async ({
  buffer,
  mimeType,
  folder = 'misc',
  resourceType = 'auto',
}) => {
  const cloudinary = getCloudinary();

  if (cloudinary) {
    return uploadToCloudinary(cloudinary, buffer, folder, resourceType);
  }

  if (env.isProduction) {
    throw new ApiError(
      503,
      'Cloud storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  // Safe development fallback inside gitignored server/uploads/<folder>/
  const ext = MIME_EXT_MAP[mimeType] || '';
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${crypto.randomUUID()}${ext}`;
  const targetDir = path.join(LOCAL_UPLOADS_ROOT, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, filename), buffer);

  return {
    url: `/uploads/${safeFolder}/${filename}`,
    publicId: `local:${safeFolder}/${filename}`,
  };
};

export const deleteStoredFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const relative = publicId.replace('local:', '');
    const resolved = path.resolve(LOCAL_UPLOADS_ROOT, relative);
    if (resolved.startsWith(LOCAL_UPLOADS_ROOT)) {
      await fs.unlink(resolved).catch(() => {});
    }
    return;
  }

  const cloudinary = getCloudinary();
  if (cloudinary) {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }).catch(() => {});
  }
};
