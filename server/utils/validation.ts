import { z } from 'zod';
import { ITEM_CATEGORIES } from '../../shared/types/findora';
import type { InternalReport, PublicReport } from '../../shared/types/findora';

export const createReportSchema = z.object({
  type: z.enum(['lost', 'found']),
  itemName: z.string().trim().min(2, 'Item name must be at least 2 characters').max(120),
  category: z.string().trim().min(2).max(60).refine(
    (val) => ITEM_CATEGORIES.includes(val as (typeof ITEM_CATEGORIES)[number]) || val.length >= 2,
    'Please select a valid category'
  ),
  publicDescription: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  visibleCharacteristics: z.array(z.string().trim().min(1).max(80)).max(10).optional().default([]),
  imageUrl: z.string().trim().max(2_000_000).optional().default(''),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format'),
  location: z.string().trim().min(2, 'Location is required').max(160),
  reporterDisplayName: z.string().trim().min(1, 'Name is required').max(80),
  privateContact: z.string().trim().min(3, 'Private contact detail is required').max(200),
  hiddenIdentifyingDetails: z.string().trim().min(3, 'Hidden identifying detail is required for private verification').max(1000),
  mode: z.enum(['demo', 'live']).optional().default('demo'),
});

export const runMatchingSchema = z.object({
  reportId: z.string().trim().min(3).max(128).optional(),
  mode: z.enum(['demo', 'live']).optional().default('demo'),
  weights: z
    .object({
      visual: z.number().min(0).max(1),
      description: z.number().min(0).max(1),
      location: z.number().min(0).max(1),
      date: z.number().min(0).max(1),
    })
    .optional(),
  reports: z.array(z.any()).optional(),
});

export const createVerificationSchema = z.object({
  matchId: z.string().trim().min(3).max(128),
  mode: z.enum(['demo', 'live']).optional().default('demo'),
});

export const submitVerificationSchema = z.object({
  sessionId: z.string().trim().min(3).max(128),
  answers: z.array(z.string().trim().min(1).max(500)).min(1).max(5),
  mode: z.enum(['demo', 'live']).optional().default('demo'),
});

export const reviewVerificationSchema = z.object({
  sessionId: z.string().trim().min(3).max(128),
  decision: z.enum(['approved', 'rejected']),
  reviewerNote: z.string().trim().max(500).optional().default(''),
});

export const confirmRecoverySchema = z.object({
  matchId: z.string().trim().min(3).max(128),
  actor: z.enum(['claimant', 'finder']),
  action: z.enum(['arrange', 'confirm_return']),
  handoffNotes: z.string().trim().max(1000).optional().default(''),
});

export const assistantChatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
  mode: z.enum(['demo', 'live']).optional().default('demo'),
  liveReportsContext: z.array(z.any()).max(40).optional(),
  liveMatchesContext: z.array(z.any()).max(20).optional(),
});

/**
 * Strips private contact info and withheld verification clues before sending
 * any report to public listings or API responses.
 */
export function toPublicReport(report: InternalReport | PublicReport): PublicReport {
  return {
    id: report.id,
    referenceCode: report.referenceCode,
    type: report.type,
    itemName: report.itemName,
    category: report.category,
    publicDescription: report.publicDescription,
    visibleCharacteristics: [...report.visibleCharacteristics],
    imageUrl: report.imageUrl,
    ...(report.svgIllustrationKey ? { svgIllustrationKey: report.svgIllustrationKey } : {}),
    date: report.date,
    location: report.location,
    reporterDisplayName: report.reporterDisplayName,
    status: report.status,
    ownerUid: report.ownerUid,
    ...(report.isSample !== undefined ? { isSample: report.isSample } : {}),
    ...(report.visualAnalysis !== undefined ? { visualAnalysis: report.visualAnalysis } : {}),
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
}
