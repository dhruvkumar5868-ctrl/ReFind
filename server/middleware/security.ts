import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { getAllowedOrigins } from '../config/env';

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow same-origin / server-to-server / curl without Origin header
    if (!origin) {
      return callback(null, true);
    }
    const allowed = getAllowedOrigins();
    const isAiStudioPreview = /^https:\/\/ais-(dev|pre)-[a-z0-9-]+\.[a-z0-9.-]+\.run\.app$/i.test(origin);
    if (allowed.includes(origin) || isAiStudioPreview || origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    return callback(new Error('CORS_NOT_ALLOWED'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: 'Too many requests from this client. Please pause briefly and try again.',
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'AI_RATE_LIMITED',
    message: 'AI Detective request quota reached for this minute. Please try again shortly.',
  },
});

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('INVALID_FILE_TYPE: Only JPEG, PNG, and WebP images are permitted.'));
      return;
    }
    cb(null, true);
  },
});

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: 'Uploaded image exceeds the 5 MB size limit.',
      });
      return;
    }
    res.status(400).json({ error: 'UPLOAD_ERROR', message: err.message });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';

  if (message === 'CORS_NOT_ALLOWED') {
    res.status(403).json({ error: 'CORS_FORBIDDEN', message: 'Origin is not permitted by CORS policy.' });
    return;
  }
  if (message.startsWith('INVALID_FILE_TYPE')) {
    res.status(400).json({ error: 'INVALID_FILE_TYPE', message });
    return;
  }
  if (message.startsWith('GEMINI_NOT_CONFIGURED')) {
    res.status(503).json({ error: 'GEMINI_NOT_CONFIGURED', message });
    return;
  }
  if (message.startsWith('IMAGE_REQUIRED')) {
    res.status(400).json({ error: 'IMAGE_REQUIRED', message });
    return;
  }
  if (message.includes('503') || message.includes('UNAVAILABLE')) {
    res.status(503).json({
      error: 'GEMINI_TEMPORARILY_UNAVAILABLE',
      message: 'The Gemini AI service is experiencing temporary high demand. Please retry in a few seconds.',
    });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'GEMINI_QUOTA_EXCEEDED',
      message: 'Gemini API quota temporarily exceeded. Please check your API plan or retry shortly.',
    });
    return;
  }
  if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'GEMINI_API_KEY_ERROR',
      message: 'Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  console.error('[FINDORA API Error]:', message);
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred. Please try again.',
  });
}
