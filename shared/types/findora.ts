export type ReportType = 'lost' | 'found';

export type ReportStatus = 'open' | 'matched' | 'verifying' | 'recovered' | 'closed';

export type ItemCategory =
  | 'Electronics'
  | 'Bags & Luggage'
  | 'Wallets & Documents'
  | 'Watches & Jewelry'
  | 'Keys & Access'
  | 'Eyewear'
  | 'Cameras & Optics'
  | 'Personal Accessories';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags & Luggage',
  'Wallets & Documents',
  'Watches & Jewelry',
  'Keys & Access',
  'Eyewear',
  'Cameras & Optics',
  'Personal Accessories',
];

export type DataMode = 'demo' | 'live';

export interface VisualAnalysisResult {
  itemType: string;
  primaryColors: string[];
  materials: string[];
  visibleBrandMarkings: string | null;
  visualCharacteristics: string[];
  conditionNotes: string;
  analyzedBy: 'gemini-live' | 'demo-baseline';
  analyzedAt: string;
}

export interface PublicReport {
  id: string;
  referenceCode: string;
  type: ReportType;
  itemName: string;
  category: ItemCategory | string;
  publicDescription: string;
  visibleCharacteristics: string[];
  imageUrl: string;
  svgIllustrationKey?: 'keys' | 'eyewear' | 'tumbler' | 'earbuds';
  date: string; // YYYY-MM-DD
  location: string;
  reporterDisplayName: string;
  status: ReportStatus;
  ownerUid: string;
  isSample?: boolean;
  visualAnalysis?: VisualAnalysisResult | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateReportDetails {
  reportId: string;
  ownerUid: string;
  privateContact: string;
  hiddenIdentifyingDetails: string;
}

export interface InternalReport extends PublicReport {
  privateContact: string;
  hiddenIdentifyingDetails: string;
}

export interface MatchingWeights {
  visual: number; // default 0.40
  description: number; // default 0.30
  location: number; // default 0.20
  date: number; // default 0.10
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  visual: 0.4,
  description: 0.3,
  location: 0.2,
  date: 0.1,
};

export interface MatchScoreBreakdown {
  visualScore: number;
  descriptionScore: number;
  locationScore: number;
  dateScore: number;
  weights: MatchingWeights;
}

export type MatchConfidence = 'high' | 'medium' | 'low';

export type MatchStatus =
  | 'detected'
  | 'verification_pending'
  | 'verified'
  | 'recovery_arranged'
  | 'returned'
  | 'dismissed';

export interface PotentialMatch {
  id: string;
  lostReportId: string;
  foundReportId: string;
  lostReport?: PublicReport;
  foundReport?: PublicReport;
  participantUids: [string, string];
  overallScore: number;
  breakdown: MatchScoreBreakdown;
  confidenceLevel: MatchConfidence;
  matchingCharacteristics: string[];
  differences: string[];
  explanation: string;
  analysisSource: 'gemini-live' | 'demo-baseline';
  ownershipDisclaimer: string;
  status: MatchStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VerificationStatus =
  | 'pending_answers'
  | 'under_review'
  | 'approved'
  | 'rejected';

export interface VerificationQuestion {
  id: string;
  prompt: string;
  focusArea: string;
}

export interface VerificationSession {
  id: string;
  matchId: string;
  lostReportId: string;
  foundReportId: string;
  claimantUid: string;
  finderUid: string;
  questions: VerificationQuestion[];
  claimantAnswers: string[];
  score: number;
  aiEvaluationSummary: string;
  evaluationSource: 'gemini-live' | 'demo-baseline';
  status: VerificationStatus;
  requiresHumanConfirmation: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'match_detected'
  | 'verification_requested'
  | 'verification_updated'
  | 'recovery_arranged'
  | 'item_returned';

export interface AppNotification {
  id: string;
  recipientUid: string;
  type: NotificationType;
  title: string;
  message: string;
  matchId: string;
  read: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RecoveryStatus =
  | 'match_detected'
  | 'owner_verification_pending'
  | 'verification_completed'
  | 'recovery_arranged'
  | 'successfully_returned';

export const RECOVERY_STATUS_STEPS: { status: RecoveryStatus; label: string }[] = [
  { status: 'match_detected', label: 'Match detected' },
  { status: 'owner_verification_pending', label: 'Owner verification pending' },
  { status: 'verification_completed', label: 'Verification completed' },
  { status: 'recovery_arranged', label: 'Recovery arranged' },
  { status: 'successfully_returned', label: 'Successfully returned' },
];

export interface RecoveryRecord {
  id: string;
  matchId: string;
  lostReportId: string;
  foundReportId: string;
  claimantUid: string;
  finderUid: string;
  status: RecoveryStatus;
  handoffNotes: string;
  claimantConfirmed: boolean;
  finderConfirmed: boolean;
  timeline: Array<{
    status: RecoveryStatus;
    note: string;
    timestamp: string;
    actor: string;
  }>;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  referencedReportIds?: string[];
  referencedMatchIds?: string[];
  mode?: DataMode;
}

export interface SystemCapabilities {
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  geminiModel: string;
}
