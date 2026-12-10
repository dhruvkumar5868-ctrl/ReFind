import type {
  AppNotification,
  DataMode,
  MatchingWeights,
  PotentialMatch,
  PublicReport,
  RecoveryRecord,
  SystemCapabilities,
  VerificationSession,
  VisualAnalysisResult,
} from '../../shared/types/findora';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { message?: string; error?: string }).message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const apiClient = {
  async health(): Promise<{ capabilities: SystemCapabilities }> {
    return requestJson('/api/health');
  },

  async uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { message?: string }).message || 'Image upload failed');
    }
    return data as { imageUrl: string };
  },

  async analyzeImage(payload: {
    imageUrl: string;
    itemName: string;
    category: string;
    description: string;
    visibleCharacteristics: string[];
    mode: DataMode;
  }): Promise<{ visualAnalysis: VisualAnalysisResult }> {
    return requestJson('/api/ai/analyze-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  async listReports(filters?: {
    q?: string;
    type?: string;
    category?: string;
    location?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ reports: PublicReport[] }> {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters?.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters?.location) params.set('location', filters.location);
    if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.set('dateTo', filters.dateTo);
    const qs = params.toString();
    return requestJson(`/api/reports${qs ? `?${qs}` : ''}`);
  },

  async getReport(id: string): Promise<{ report: PublicReport }> {
    return requestJson(`/api/reports/${encodeURIComponent(id)}`);
  },

  async createReport(payload: {
    type: 'lost' | 'found';
    itemName: string;
    category: string;
    publicDescription: string;
    visibleCharacteristics: string[];
    imageUrl: string;
    date: string;
    location: string;
    reporterDisplayName: string;
    privateContact: string;
    hiddenIdentifyingDetails: string;
    mode: DataMode;
  }): Promise<{ report: PublicReport; detectedMatches: PotentialMatch[] }> {
    return requestJson('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  async listMatches(): Promise<{ matches: PotentialMatch[] }> {
    return requestJson('/api/matches');
  },

  async runMatches(payload: {
    mode: DataMode;
    reportId?: string;
    weights?: MatchingWeights;
    reports?: PublicReport[];
  }): Promise<{ matches: PotentialMatch[]; evaluatedCount: number }> {
    return requestJson('/api/matches/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  async getMatchDetail(matchId: string): Promise<{
    match: PotentialMatch;
    verification: VerificationSession | null;
    recovery: RecoveryRecord | null;
  }> {
    return requestJson(`/api/matches/${encodeURIComponent(matchId)}`);
  },

  async createVerification(matchId: string, mode: DataMode): Promise<{ session: VerificationSession }> {
    return requestJson('/api/verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, mode }),
    });
  },

  async submitVerificationAnswers(
    sessionId: string,
    answers: string[],
    mode: DataMode
  ): Promise<{ session: VerificationSession }> {
    return requestJson('/api/verification/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, answers, mode }),
    });
  },

  async reviewVerification(
    sessionId: string,
    decision: 'approved' | 'rejected',
    reviewerNote?: string
  ): Promise<{ session: VerificationSession }> {
    return requestJson('/api/verification/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, decision, reviewerNote }),
    });
  },

  async listNotifications(): Promise<{ notifications: AppNotification[] }> {
    return requestJson('/api/notifications');
  },

  async markNotificationRead(id: string): Promise<{ notification: AppNotification }> {
    return requestJson(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  async listRecoveries(): Promise<{ records: RecoveryRecord[] }> {
    return requestJson('/api/recovery');
  },

  async confirmRecovery(payload: {
    matchId: string;
    actor: 'claimant' | 'finder';
    action: 'arrange' | 'confirm_return';
    handoffNotes?: string;
  }): Promise<{ record: RecoveryRecord }> {
    return requestJson('/api/recovery/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  async assistantChat(payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    mode: DataMode;
    liveReportsContext?: PublicReport[];
    liveMatchesContext?: PotentialMatch[];
  }): Promise<{
    reply: string;
    referencedReportIds: string[];
    referencedMatchIds: string[];
    source: 'gemini-live' | 'demo-baseline';
  }> {
    return requestJson('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },
};
