import {
  DEFAULT_MATCHING_WEIGHTS,
  type MatchConfidence,
  type MatchScoreBreakdown,
  type MatchingWeights,
  type PublicReport,
} from '../../shared/types/findora';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with',
  'by', 'from', 'is', 'was', 'are', 'it', 'its', 'near', 'around', 'inside',
  'left', 'lost', 'found', 'item', 'very', 'some', 'small', 'large',
]);

export function tokenizeText(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

export function jaccardSimilarity(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function normalizeWeights(weights?: Partial<MatchingWeights>): MatchingWeights {
  const merged: MatchingWeights = {
    visual: weights?.visual ?? DEFAULT_MATCHING_WEIGHTS.visual,
    description: weights?.description ?? DEFAULT_MATCHING_WEIGHTS.description,
    location: weights?.location ?? DEFAULT_MATCHING_WEIGHTS.location,
    date: weights?.date ?? DEFAULT_MATCHING_WEIGHTS.date,
  };
  const sum = merged.visual + merged.description + merged.location + merged.date;
  if (sum <= 0) {
    return { ...DEFAULT_MATCHING_WEIGHTS };
  }
  return {
    visual: Number((merged.visual / sum).toFixed(4)),
    description: Number((merged.description / sum).toFixed(4)),
    location: Number((merged.location / sum).toFixed(4)),
    date: Number((merged.date / sum).toFixed(4)),
  };
}

export function computeVisualSimilarity(lost: PublicReport, found: PublicReport): number {
  const lostVisualTokens = [
    ...lost.visibleCharacteristics,
    ...(lost.visualAnalysis?.primaryColors ?? []),
    ...(lost.visualAnalysis?.materials ?? []),
    ...(lost.visualAnalysis?.visualCharacteristics ?? []),
    lost.visualAnalysis?.itemType ?? '',
    lost.visualAnalysis?.visibleBrandMarkings ?? '',
  ].flatMap(tokenizeText);

  const foundVisualTokens = [
    ...found.visibleCharacteristics,
    ...(found.visualAnalysis?.primaryColors ?? []),
    ...(found.visualAnalysis?.materials ?? []),
    ...(found.visualAnalysis?.visualCharacteristics ?? []),
    found.visualAnalysis?.itemType ?? '',
    found.visualAnalysis?.visibleBrandMarkings ?? '',
  ].flatMap(tokenizeText);

  const tokenSim = jaccardSimilarity(lostVisualTokens, foundVisualTokens);
  const sameCategoryBonus = lost.category.toLowerCase() === found.category.toLowerCase() ? 0.32 : 0;
  const raw = Math.min(1, tokenSim * 0.78 + sameCategoryBonus);
  return Math.round(raw * 100);
}

export function computeDescriptionSimilarity(lost: PublicReport, found: PublicReport): number {
  const lostTokens = tokenizeText(`${lost.itemName} ${lost.category} ${lost.publicDescription}`);
  const foundTokens = tokenizeText(`${found.itemName} ${found.category} ${found.publicDescription}`);

  const overlap = jaccardSimilarity(lostTokens, foundTokens);
  const titleSim = jaccardSimilarity(tokenizeText(lost.itemName), tokenizeText(found.itemName));
  const raw = Math.min(1, overlap * 0.65 + titleSim * 0.45);
  return Math.round(raw * 100);
}

export function computeLocationSimilarity(locationA: string, locationB: string): number {
  const a = locationA.trim().toLowerCase();
  const b = locationB.trim().toLowerCase();
  if (!a || !b) return 0;
  if (a === b) return 100;

  const tokensA = tokenizeText(a);
  const tokensB = tokenizeText(b);
  const overlap = jaccardSimilarity(tokensA, tokensB);

  // Boost when city or airport/station hub matches
  const partsA = a.split(',').map((s) => s.trim()).filter(Boolean);
  const partsB = b.split(',').map((s) => s.trim()).filter(Boolean);
  const sharedPart = partsA.some((pa) => partsB.some((pb) => pa === pb || pa.includes(pb) || pb.includes(pa)));

  const score = sharedPart ? Math.max(overlap, 0.72) : overlap;
  return Math.round(Math.min(1, score) * 100);
}

export function computeDateSimilarity(lostDateStr: string, foundDateStr: string): number {
  const lostMs = Date.parse(lostDateStr);
  const foundMs = Date.parse(foundDateStr);
  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) return 30;

  const diffDays = (foundMs - lostMs) / (1000 * 60 * 60 * 24);
  // Found more than 2 days BEFORE it was reported lost is unlikely
  if (diffDays < -2) {
    return Math.max(0, Math.round(35 + diffDays * 5));
  }
  const absDays = Math.abs(diffDays);
  if (absDays <= 1) return 100;
  if (absDays <= 3) return 88;
  if (absDays <= 7) return 72;
  if (absDays <= 14) return 52;
  if (absDays <= 30) return 30;
  return 10;
}

export function classifyConfidence(overallScore: number): MatchConfidence {
  if (overallScore >= 70) return 'high';
  if (overallScore >= 46) return 'medium';
  return 'low';
}

export interface DeterministicMatchResult {
  overallScore: number;
  breakdown: MatchScoreBreakdown;
  confidenceLevel: MatchConfidence;
  matchingCharacteristics: string[];
  differences: string[];
  explanation: string;
}

export function evaluateDeterministicMatch(
  lost: PublicReport,
  found: PublicReport,
  customWeights?: Partial<MatchingWeights>
): DeterministicMatchResult {
  const weights = normalizeWeights(customWeights);
  const visualScore = computeVisualSimilarity(lost, found);
  const descriptionScore = computeDescriptionSimilarity(lost, found);
  const locationScore = computeLocationSimilarity(lost.location, found.location);
  const dateScore = computeDateSimilarity(lost.date, found.date);

  const overallScore = Math.round(
    visualScore * weights.visual +
    descriptionScore * weights.description +
    locationScore * weights.location +
    dateScore * weights.date
  );

  const lostSet = new Set(
    [...lost.visibleCharacteristics, ...(lost.visualAnalysis?.primaryColors ?? [])].map((s) =>
      s.toLowerCase()
    )
  );
  const foundChars = [
    ...found.visibleCharacteristics,
    ...(found.visualAnalysis?.primaryColors ?? []),
  ];

  const matchingCharacteristics: string[] = [];
  if (lost.category.toLowerCase() === found.category.toLowerCase()) {
    matchingCharacteristics.push(`Same category (${lost.category})`);
  }
  for (const ch of foundChars) {
    const low = ch.toLowerCase();
    if (lostSet.has(low) || Array.from(lostSet).some((l) => l.includes(low) || low.includes(l))) {
      if (!matchingCharacteristics.includes(ch)) {
        matchingCharacteristics.push(ch);
      }
    }
  }
  if (locationScore >= 65) {
    matchingCharacteristics.push(`Geographic overlap: ${lost.location} / ${found.location}`);
  }
  if (dateScore >= 70) {
    matchingCharacteristics.push(`Timeline alignment (${lost.date} → ${found.date})`);
  }

  const differences: string[] = [];
  if (lost.category.toLowerCase() !== found.category.toLowerCase()) {
    differences.push(`Category differs (${lost.category} vs. ${found.category})`);
  }
  if (locationScore < 50) {
    differences.push(`Locations differ (${lost.location} vs. ${found.location})`);
  }
  if (dateScore < 50) {
    differences.push(`Reported dates are separated (${lost.date} vs. ${found.date})`);
  }
  const uniqueLostTraits = lost.visibleCharacteristics.filter(
    (c) => !foundChars.some((f) => f.toLowerCase() === c.toLowerCase())
  );
  if (uniqueLostTraits.length > 0) {
    differences.push(`Unconfirmed visible traits: ${uniqueLostTraits.slice(0, 2).join(', ')}`);
  }

  const confidenceLevel = classifyConfidence(overallScore);
  const explanation =
    `Weighted correspondence score of ${overallScore}% (${confidenceLevel} confidence) derived from ` +
    `visual attributes (${visualScore}% × ${Math.round(weights.visual * 100)}%), ` +
    `description overlap (${descriptionScore}% × ${Math.round(weights.description * 100)}%), ` +
    `location proximity (${locationScore}% × ${Math.round(weights.location * 100)}%), and ` +
    `date alignment (${dateScore}% × ${Math.round(weights.date * 100)}%). ` +
    `Private ownership verification is required before confirming custody.`;

  return {
    overallScore,
    breakdown: {
      visualScore,
      descriptionScore,
      locationScore,
      dateScore,
      weights,
    },
    confidenceLevel,
    matchingCharacteristics:
      matchingCharacteristics.length > 0
        ? matchingCharacteristics
        : ['Partial keyword correspondence in report metadata'],
    differences:
      differences.length > 0 ? differences : ['No major contradictions in public fields'],
    explanation,
  };
}

export function evaluateVerificationAnswersBaseline(
  hiddenDetails: string,
  answers: string[]
): { score: number; summary: string } {
  const secretTokens = tokenizeText(hiddenDetails);
  const answerTokens = answers.flatMap(tokenizeText);

  if (secretTokens.length === 0 || answerTokens.length === 0) {
    return {
      score: 0,
      summary: 'Insufficient detail provided to evaluate against withheld identifying clues.',
    };
  }

  const answerSet = new Set(answerTokens);
  let matched = 0;
  for (const token of secretTokens) {
    if (answerSet.has(token)) matched++;
  }
  const recall = matched / secretTokens.length;
  const score = Math.min(100, Math.round(recall * 115));

  const summary =
    score >= 65
      ? `Baseline comparison matched ${matched} of ${secretTokens.length} withheld identifying terms. Ready for human review.`
      : `Baseline comparison matched ${matched} of ${secretTokens.length} withheld terms. Additional manual review recommended.`;

  return { score, summary };
}

export function searchAndFilterReports(
  reports: PublicReport[],
  filters: {
    query?: string;
    type?: 'all' | 'lost' | 'found';
    category?: string;
    location?: string;
    dateFrom?: string;
    dateTo?: string;
  }
): PublicReport[] {
  return reports.filter((item) => {
    if (filters.type && filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (
      filters.category &&
      filters.category !== 'All' &&
      item.category.toLowerCase() !== filters.category.toLowerCase()
    ) {
      return false;
    }
    if (filters.location && filters.location.trim()) {
      const locQuery = filters.location.trim().toLowerCase();
      if (!item.location.toLowerCase().includes(locQuery)) {
        return false;
      }
    }
    if (filters.dateFrom && item.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && item.date > filters.dateTo) {
      return false;
    }
    if (filters.query && filters.query.trim()) {
      const haystack = [
        item.itemName,
        item.category,
        item.publicDescription,
        item.location,
        item.referenceCode,
        ...item.visibleCharacteristics,
      ]
        .join(' ')
        .toLowerCase();

      const rawTokens = filters.query
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2);

      if (rawTokens.length > 0) {
        const allMatched = rawTokens.every((tok) => {
          if (haystack.includes(tok)) return true;
          if (tok.endsWith('es') && tok.length > 4 && haystack.includes(tok.slice(0, -2))) {
            return true;
          }
          if (tok.endsWith('s') && tok.length > 3 && haystack.includes(tok.slice(0, -1))) {
            return true;
          }
          return false;
        });
        if (!allMatched) {
          return false;
        }
      } else if (!haystack.includes(filters.query.trim().toLowerCase())) {
        return false;
      }
    }
    return true;
  });
}
