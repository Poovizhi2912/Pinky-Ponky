import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import multer, { FileFilterCallback } from 'multer';

export const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

const MAX_FILE_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME_PREFIXES = ['image/', 'video/'];
const ALLOWED_MIME_EXACT = new Set([
  'application/pdf',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

export const ensureUploadDir = (): void => {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDir();
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 16);
    cb(null, `${randomUUID()}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const mime = file.mimetype || '';
  const allowed =
    ALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix)) || ALLOWED_MIME_EXACT.has(mime);

  if (!allowed) {
    cb(new Error('File type is not allowed.'));
    return;
  }
  cb(null, true);
};

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: MAX_FILE_BYTES },
  fileFilter,
});

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const avatarFileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (!file.mimetype.startsWith('image/')) {
    cb(new Error('Profile photo must be an image.'));
    return;
  }
  cb(null, true);
};

export const avatarUploadMiddleware = multer({
  storage,
  limits: { fileSize: MAX_AVATAR_BYTES },
  fileFilter: avatarFileFilter,
});

export type AttachmentMessageType = 'image' | 'video' | 'file';

export const messageTypeFromMime = (mime: string): AttachmentMessageType => {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  return 'file';
};