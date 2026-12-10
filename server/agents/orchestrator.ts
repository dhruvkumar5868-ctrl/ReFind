import { Type, type FunctionDeclaration } from '@google/genai';
import type {
  DataMode,
  PotentialMatch,
  PublicReport,
} from '../../shared/types/findora';
import { GEMINI_MODEL } from '../config/env';
import { getGeminiClient, withGeminiRetry } from '../config/gemini';
import { searchAndFilterReports } from '../utils/matchingEngine';
import { evaluateMatchCandidate } from './matchingAgent';
import { buildNotification, createInitialRecoveryRecord, transitionRecoveryStatus } from './recoveryAgent';
import { createVerificationChallenge, evaluateVerificationSubmission } from './verificationAgent';
import { analyzeItemImage } from './visionAgent';

/**
 * Single Backend Orchestrator coordinating Agents A, B, C, D and FINDORA AI Assistant.
 */
export const FindoraOrchestrator = {
  vision: analyzeItemImage,
  matching: evaluateMatchCandidate,
  verification: {
    createChallenge: createVerificationChallenge,
    evaluateSubmission: evaluateVerificationSubmission,
  },
  recovery: {
    buildNotification,
    createInitialRecord: createInitialRecoveryRecord,
    transitionStatus: transitionRecoveryStatus,
  },
};

const searchReportsTool: FunctionDeclaration = {
  name: 'search_reports',
  description:
    'Search actual lost and found item reports in the FINDORA database by keyword, type (lost/found), or category.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: 'Search keywords for item name, location, or description.' },
      type: { type: Type.STRING, description: 'Filter by "lost", "found", or "all".' },
      category: { type: Type.STRING, description: 'Optional category filter.' },
    },
  },
};

const listMatchesTool: FunctionDeclaration = {
  name: 'list_potential_matches',
  description:
    'List potential matches between lost and found items currently stored in the FINDORA database, including scores and recovery status.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      keyword: { type: Type.STRING, description: 'Optional item keyword to filter matches.' },
    },
  },
};

export interface AssistantReply {
  reply: string;
  referencedReportIds: string[];
  referencedMatchIds: string[];
  source: 'gemini-live' | 'demo-baseline';
}

export async function runAssistantChat(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  mode: DataMode;
  reports: PublicReport[];
  matches: PotentialMatch[];
}): Promise<AssistantReply> {
  const ai = getGeminiClient();

  if (params.mode === 'live' && !ai) {
    throw new Error(
      'GEMINI_NOT_CONFIGURED: Live FINDORA AI Assistant requires GEMINI_API_KEY configured on the server.'
    );
  }

  // Deterministic grounded assistant in Demo Mode (clearly labeled demo-baseline)
  if (params.mode !== 'live' || !ai) {
    const queryLower = params.message.toLowerCase();
    const wantsLost = /\blost\b/.test(queryLower) && !/\bfound\b/.test(queryLower);
    const wantsFound = /\bfound\b/.test(queryLower) && !/\blost\b/.test(queryLower);
    const cleanedQuery = queryLower
      .replace(/[?!.,'"]+/g, ' ')
      .replace(
        /\b(what|where|which|find|lost|found|any|show|me|are|is|there|do|you|have|can|tell|about|the|a|an|for|with|in|on|items?|reports?|reported)\b/g,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    const matchedReports = searchAndFilterReports(params.reports, {
      type: wantsLost ? 'lost' : wantsFound ? 'found' : 'all',
      query: cleanedQuery,
    });
    const activeReports =
      matchedReports.length > 0
        ? matchedReports.slice(0, 4)
        : cleanedQuery
          ? []
          : params.reports.slice(0, 4);

    const relevantMatches = params.matches.filter((m) =>
      activeReports.some((r) => r.id === m.lostReportId || r.id === m.foundReportId)
    );

    const reportLines = activeReports
      .map(
        (r) =>
          `• [${r.type.toUpperCase()} · ${r.referenceCode}] ${r.itemName} (${r.category}) — ${r.location} on ${r.date} (Status: ${r.status})`
      )
      .join('\n');

    const matchLines =
      relevantMatches.length > 0
        ? `\n\nDatabase Matches:\n` +
          relevantMatches
            .map(
              (m) =>
                `• Match ${m.id}: ${m.overallScore}% (${m.confidenceLevel} confidence, status: ${m.status}). ${m.explanation}`
            )
            .join('\n')
        : '';

    const guidance =
      queryLower.includes('report') || queryLower.includes('how')
        ? '\n\nTo file a report, use "Report Lost" or "Report Found" in the top navigation. Include at least one hidden identifying detail so our Verification Agent can protect your claim.'
        : '\n\nNote: Running in Demo Baseline Assistant mode (no live Gemini API key active). All records shown above are pulled directly from the Demo catalog.';

    return {
      reply:
        activeReports.length > 0
          ? `Here is what is currently recorded in the FINDORA ${params.mode === 'demo' ? 'demo' : 'live'} database:\n\n${reportLines}${matchLines}${guidance}`
          : 'No matching reports were found in the current database. You can file a new Lost or Found report anytime from the navigation bar.',
      referencedReportIds: activeReports.map((r) => r.id),
      referencedMatchIds: relevantMatches.map((m) => m.id),
      source: 'demo-baseline',
    };
  }

  const systemInstruction = [
    'You are FINDORA AI, a warm, precise Lost & Found detective assistant.',
    'STRICT GROUNDING RULES:',
    '1. Always use the `search_reports` and `list_potential_matches` tools to inspect real database records before answering questions about lost/found items or matches.',
    '2. NEVER invent or hallucinate reports, locations, scores, or matches that were not returned by the tools.',
    '3. NEVER claim an item has been recovered or returned unless the match/recovery status explicitly says "returned" or "successfully_returned".',
    '4. NEVER disclose private contact information or hidden verification clues.',
    '5. Clearly guide users on how to report lost/found items, run AI matching, and complete private ownership verification.',
    `Current workspace mode: ${params.mode.toUpperCase()} MODE.`,
  ].join('\n');

  const historyText = params.history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'User' : 'FINDORA AI'}: ${h.content}`)
    .join('\n');

  const firstPrompt = historyText
    ? `Conversation so far:\n${historyText}\n\nLatest User Question: ${params.message}`
    : params.message;

  const firstResponse = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: firstPrompt,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: [searchReportsTool, listMatchesTool] }],
      },
    })
  );

  const functionCalls = firstResponse.functionCalls;
  const referencedReportIds = new Set<string>();
  const referencedMatchIds = new Set<string>();

  if (functionCalls && functionCalls.length > 0) {
    const toolResults = functionCalls.map((call) => {
      const args = (call.args ?? {}) as Record<string, string>;
      if (call.name === 'search_reports') {
        const typeFilter =
          args.type === 'lost' || args.type === 'found' ? args.type : 'all';
        const results = searchAndFilterReports(params.reports, {
          query: args.query,
          type: typeFilter,
          category: args.category,
        }).slice(0, 8);
        results.forEach((r) => referencedReportIds.add(r.id));
        return {
          name: call.name,
          response: {
            count: results.length,
            reports: results.map((r) => ({
              id: r.id,
              referenceCode: r.referenceCode,
              type: r.type,
              itemName: r.itemName,
              category: r.category,
              location: r.location,
              date: r.date,
              status: r.status,
              publicDescription: r.publicDescription,
              isSample: r.isSample ?? false,
            })),
          },
        };
      }

      if (call.name === 'list_potential_matches') {
        const kw = (args.keyword ?? '').toLowerCase();
        const filtered = params.matches
          .filter((m) => {
            if (!kw) return true;
            const hay = `${m.lostReport?.itemName ?? ''} ${m.foundReport?.itemName ?? ''} ${m.explanation}`.toLowerCase();
            return hay.includes(kw);
          })
          .slice(0, 6);
        filtered.forEach((m) => referencedMatchIds.add(m.id));
        return {
          name: call.name,
          response: {
            count: filtered.length,
            matches: filtered.map((m) => ({
              id: m.id,
              lostItem: m.lostReport?.itemName,
              foundItem: m.foundReport?.itemName,
              overallScore: m.overallScore,
              confidenceLevel: m.confidenceLevel,
              status: m.status,
              matchingCharacteristics: m.matchingCharacteristics,
              differences: m.differences,
              explanation: m.explanation,
            })),
          },
        };
      }

      return { name: call.name, response: { error: 'Unknown tool' } };
    });

    const followupPrompt = [
      firstPrompt,
      `Authorized Database Tool Results:\n${JSON.stringify(toolResults, null, 2)}`,
      'Using ONLY these authorized database results, answer the user concisely, accurately, and helpfully.',
    ].join('\n\n');

    const finalResponse = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: followupPrompt,
        config: { systemInstruction },
      })
    );

    return {
      reply: finalResponse.text?.trim() || 'I checked the FINDORA records, please clarify how I can assist.',
      referencedReportIds: Array.from(referencedReportIds),
      referencedMatchIds: Array.from(referencedMatchIds),
      source: 'gemini-live',
    };
  }

  return {
    reply: firstResponse.text?.trim() || 'How can I help you with your lost or found item today?',
    referencedReportIds: [],
    referencedMatchIds: [],
    source: 'gemini-live',
  };
}
