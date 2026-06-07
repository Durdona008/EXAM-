// src/upload/upload.constants.ts
import { BadRequestException } from '@nestjs/common';
import { Request } from 'express';

/** 5 MB in bytes */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Allowed MIME types */
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

/** Allowed extensions (for the error message) */
export const ALLOWED_EXTENSIONS = 'jpg, jpeg, png, webp';

/**
 * Multer fileFilter that rejects any MIME type not in ALLOWED_MIME_TYPES.
 * Calling cb(new Error(...), false) bubbles the error up as a 400 via
 * NestJS's global exception filter.
 */
export const imageFileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
): void => {
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
    return cb(
      new BadRequestException(
        `Invalid file type "${file.mimetype}". Allowed types: ${ALLOWED_EXTENSIONS}`,
      ),
      false,
    );
  }
  cb(null, true);
};
