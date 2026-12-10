import { Type } from '@google/genai';
import crypto from 'crypto';
import type {
  DataMode,
  InternalReport,
  VerificationQuestion,
  VerificationSession,
} from '../../shared/types/findora';
import { GEMINI_MODEL } from '../config/env';
import { getGeminiClient, withGeminiRetry } from '../config/gemini';
import { evaluateVerificationAnswersBaseline } from '../utils/matchingEngine';

/**
 * AGENT C — VERIFICATION AGENT
 * Generates private ownership questions strictly from withheld identifying details,
 * never discloses hidden clues to the finder or public, and never declares ownership
 * solely on AI output (always requires human confirmation).
 */
export async function createVerificationChallenge(params: {
  matchId: string;
  lostReport: InternalReport;
  foundReport: InternalReport;
  mode: DataMode;
}): Promise<VerificationSession> {
  const ai = getGeminiClient();
  let questions: VerificationQuestion[] = [];

  // Use the found item's withheld secret details as primary ground truth for claimant challenge
  // (or combine both securely on server only — never sent in response!)
  const withheldContext = [
    `Found item hidden details: ${params.foundReport.hiddenIdentifyingDetails}`,
    `Lost item hidden details: ${params.lostReport.hiddenIdentifyingDetails}`,
  ].join('\n');

  if (params.mode === 'live') {
    if (!ai) {
      throw new Error('GEMINI_NOT_CONFIGURED: Live verification challenge generation requires GEMINI_API_KEY.');
    }

    const prompt = [
      'You are FINDORA Verification Agent (Agent C).',
      'Generate 3 short, specific ownership verification questions for the claimant based on the withheld identifying details below.',
      'CRITICAL SECURITY RULE: Never reveal or hint at the actual answers inside the question text! Ask open-ended factual questions only an owner would know.',
      `Public Item Name: ${params.foundReport.itemName}`,
      `Withheld Details (CONFIDENTIAL — DO NOT LEAK): ${withheldContext}`,
    ].join('\n\n');

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    focusArea: { type: Type.STRING },
                  },
                  required: ['prompt', 'focusArea'],
                },
              },
            },
            required: ['questions'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      questions?: Array<{ prompt: string; focusArea: string }>;
    };

    if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      questions = parsed.questions.slice(0, 3).map((q, idx) => ({
        id: `vq_${idx + 1}`,
        prompt: q.prompt,
        focusArea: q.focusArea || 'Private Detail',
      }));
    }
  }

  if (questions.length === 0) {
    questions = [
      {
        id: 'vq_1',
        prompt: `What unique personal mark, engraving, sticker, or serial detail is present on the ${params.foundReport.itemName} that was not listed publicly?`,
        focusArea: 'Identifying Mark',
      },
      {
        id: 'vq_2',
        prompt: 'Describe any contents, accessories, or attachments inside or attached to the item.',
        focusArea: 'Contents & Accessories',
      },
      {
        id: 'vq_3',
        prompt: `Approximately what time and exact spot around ${params.lostReport.location} did you last have the item?`,
        focusArea: 'Custody Context',
      },
    ];
  }

  const now = new Date().toISOString();
  return {
    id: `ver_${crypto.randomBytes(5).toString('hex')}`,
    matchId: params.matchId,
    lostReportId: params.lostReport.id,
    foundReportId: params.foundReport.id,
    claimantUid: params.lostReport.ownerUid,
    finderUid: params.foundReport.ownerUid,
    questions,
    claimantAnswers: [],
    score: 0,
    aiEvaluationSummary: 'Awaiting claimant answers for private verification review.',
    evaluationSource: params.mode === 'live' && ai ? 'gemini-live' : 'demo-baseline',
    status: 'pending_answers',
    requiresHumanConfirmation: true,
    isSample: params.mode === 'demo',
    createdAt: now,
    updatedAt: now,
  };
}

export async function evaluateVerificationSubmission(params: {
  session: VerificationSession;
  lostReport: InternalReport;
  foundReport: InternalReport;
  answers: string[];
  mode: DataMode;
}): Promise<VerificationSession> {
  const ai = getGeminiClient();
  const combinedSecret = `${params.foundReport.hiddenIdentifyingDetails} ${params.lostReport.hiddenIdentifyingDetails}`;
  const baseline = evaluateVerificationAnswersBaseline(combinedSecret, params.answers);

  let score = baseline.score;
  let summary = baseline.summary;
  let evaluationSource: 'gemini-live' | 'demo-baseline' = 'demo-baseline';

  if (params.mode === 'live') {
    if (!ai) {
      throw new Error('GEMINI_NOT_CONFIGURED: Live verification evaluation requires GEMINI_API_KEY.');
    }

    const prompt = [
      'You are FINDORA Verification Agent (Agent C). Evaluate the claimant answers against the confidential hidden identifying details.',
      'CRITICAL RULES:',
      '1. Never declare ownership as an absolute fact; recommend human confirmation.',
      '2. Never reveal confidential finder secrets verbatim in the summary.',
      `Questions & Claimant Answers: ${JSON.stringify(
        params.session.questions.map((q, idx) => ({
          question: q.prompt,
          answer: params.answers[idx] || '',
        }))
      )}`,
      `Confidential Reference Details: ${combinedSecret}`,
      'Return JSON with score (0-100 integer) and summary (concise 1-2 sentence evaluation for manual review).',
    ].join('\n\n');

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              summary: { type: Type.STRING },
            },
            required: ['score', 'summary'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      score?: number;
      summary?: string;
    };

    if (typeof parsed.score === 'number') {
      score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    }
    if (parsed.summary) {
      summary = parsed.summary;
    }
    evaluationSource = 'gemini-live';
  }

  return {
    ...params.session,
    claimantAnswers: params.answers,
    score,
    aiEvaluationSummary: summary,
    evaluationSource,
    status: 'under_review', // Always requires human review before approval
    requiresHumanConfirmation: true,
    updatedAt: new Date().toISOString(),
  };
}
