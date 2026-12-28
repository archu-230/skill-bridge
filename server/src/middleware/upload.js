import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const CERTIFICATE_MIME_TYPES = [...IMAGE_MIME_TYPES, 'application/pdf'];
const AUDIO_MIME_TYPES = ['audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav'];

const memoryStorage = multer.memoryStorage();

const createUploader = ({ allowedTypes, maxSizeMb, label }) =>
  multer({
    storage: memoryStorage,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new ApiError(
            400,
            `Invalid ${label} file type (${file.mimetype}). Allowed types: ${allowedTypes.join(', ')}`
          )
        );
      }
    },
  });

export const uploadImage = createUploader({
  allowedTypes: IMAGE_MIME_TYPES,
  maxSizeMb: 5,
  label: 'image',
});

export const uploadCertificate = createUploader({
  allowedTypes: CERTIFICATE_MIME_TYPES,
  maxSizeMb: 8,
  label: 'certificate',
});

export const uploadAudio = createUploader({
  allowedTypes: AUDIO_MIME_TYPES,
  maxSizeMb: 10,
  label: 'audio',
});
