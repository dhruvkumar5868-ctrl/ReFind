import { Type } from '@google/genai';
import crypto from 'crypto';
import type {
  DataMode,
  MatchingWeights,
  PotentialMatch,
  PublicReport,
} from '../../shared/types/findora';
import { GEMINI_MODEL } from '../config/env';
import { getGeminiClient, withGeminiRetry } from '../config/gemini';
import { evaluateDeterministicMatch } from '../utils/matchingEngine';

const OWNERSHIP_DISCLAIMER =
  'This correspondence score is an investigative signal based on public traits only and does not verify ownership.';

/**
 * AGENT B — MATCHING AGENT
 * Evaluates lost and found pairs using the configurable weighted baseline (40/30/20/10)
 * and, in Live Mode, refines semantic characteristics, differences, and neutral explanations via Gemini.
 */
export async function evaluateMatchCandidate(params: {
  lostReport: PublicReport;
  foundReport: PublicReport;
  weights?: Partial<MatchingWeights>;
  mode: DataMode;
}): Promise<PotentialMatch> {
  const baseline = evaluateDeterministicMatch(
    params.lostReport,
    params.foundReport,
    params.weights
  );

  const ai = getGeminiClient();
  let matchingCharacteristics = baseline.matchingCharacteristics;
  let differences = baseline.differences;
  let explanation = baseline.explanation;
  let analysisSource: 'gemini-live' | 'demo-baseline' = 'demo-baseline';

  if (params.mode === 'live') {
    if (!ai) {
      throw new Error('GEMINI_NOT_CONFIGURED: Live AI matching requires GEMINI_API_KEY on the server.');
    }

    const prompt = [
      'You are FINDORA Matching Agent (Agent B). Compare the LOST report and FOUND report strictly using observable public facts.',
      'NEVER assume ownership or invent matching traits not supported by the reports.',
      `Baseline scores — Overall: ${baseline.overallScore}%, Visual: ${baseline.breakdown.visualScore}%, Description: ${baseline.breakdown.descriptionScore}%, Location: ${baseline.breakdown.locationScore}%, Date: ${baseline.breakdown.dateScore}%.`,
      `LOST REPORT: ${JSON.stringify({
        itemName: params.lostReport.itemName,
        category: params.lostReport.category,
        description: params.lostReport.publicDescription,
        visibleCharacteristics: params.lostReport.visibleCharacteristics,
        visualAnalysis: params.lostReport.visualAnalysis,
        location: params.lostReport.location,
        date: params.lostReport.date,
      })}`,
      `FOUND REPORT: ${JSON.stringify({
        itemName: params.foundReport.itemName,
        category: params.foundReport.category,
        description: params.foundReport.publicDescription,
        visibleCharacteristics: params.foundReport.visibleCharacteristics,
        visualAnalysis: params.foundReport.visualAnalysis,
        location: params.foundReport.location,
        date: params.foundReport.date,
      })}`,
      'Return JSON with matchingCharacteristics (array), differences (array), and a concise, objective explanation noting why private ownership verification is still required.',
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
              matchingCharacteristics: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              differences: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              explanation: { type: Type.STRING },
            },
            required: ['matchingCharacteristics', 'differences', 'explanation'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      matchingCharacteristics?: string[];
      differences?: string[];
      explanation?: string;
    };

    if (Array.isArray(parsed.matchingCharacteristics) && parsed.matchingCharacteristics.length > 0) {
      matchingCharacteristics = parsed.matchingCharacteristics.slice(0, 8);
    }
    if (Array.isArray(parsed.differences) && parsed.differences.length > 0) {
      differences = parsed.differences.slice(0, 8);
    }
    if (parsed.explanation) {
      explanation = parsed.explanation;
    }
    analysisSource = 'gemini-live';
  }

  const now = new Date().toISOString();
  return {
    id: `match_${crypto.randomBytes(5).toString('hex')}`,
    lostReportId: params.lostReport.id,
    foundReportId: params.foundReport.id,
    lostReport: params.lostReport,
    foundReport: params.foundReport,
    participantUids: [params.lostReport.ownerUid, params.foundReport.ownerUid],
    overallScore: baseline.overallScore,
    breakdown: baseline.breakdown,
    confidenceLevel: baseline.confidenceLevel,
    matchingCharacteristics,
    differences,
    explanation,
    analysisSource,
    ownershipDisclaimer: OWNERSHIP_DISCLAIMER,
    status: 'detected',
    isSample: params.mode === 'demo',
    createdAt: now,
    updatedAt: now,
  };
}
