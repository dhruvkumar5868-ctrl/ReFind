import crypto from 'crypto';
import type {
  AppNotification,
  NotificationType,
  PotentialMatch,
  RecoveryRecord,
  RecoveryStatus,
} from '../../shared/types/findora';

/**
 * AGENT D — RECOVERY AGENT
 * Manages traceable notifications, recovery milestone tracking, and human confirmation gating.
 */
export function buildNotification(params: {
  recipientUid: string;
  type: NotificationType;
  title: string;
  message: string;
  matchId: string;
  isSample?: boolean;
}): AppNotification {
  const now = new Date().toISOString();
  return {
    id: `notif_${crypto.randomBytes(5).toString('hex')}`,
    recipientUid: params.recipientUid,
    type: params.type,
    title: params.title,
    message: params.message,
    matchId: params.matchId,
    read: false,
    isSample: params.isSample,
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialRecoveryRecord(match: PotentialMatch): RecoveryRecord {
  const now = new Date().toISOString();
  return {
    id: `rec_${crypto.randomBytes(5).toString('hex')}`,
    matchId: match.id,
    lostReportId: match.lostReportId,
    foundReportId: match.foundReportId,
    claimantUid: match.participantUids[0],
    finderUid: match.participantUids[1],
    status: 'match_detected',
    handoffNotes: '',
    claimantConfirmed: false,
    finderConfirmed: false,
    timeline: [
      {
        status: 'match_detected',
        note: `Potential match detected (${match.overallScore}% correspondence).`,
        timestamp: now,
        actor: 'FINDORA Recovery Agent',
      },
    ],
    isSample: match.isSample,
    createdAt: now,
    updatedAt: now,
  };
}

export function transitionRecoveryStatus(params: {
  record: RecoveryRecord;
  nextStatus: RecoveryStatus;
  note: string;
  actor: string;
  claimantConfirmed?: boolean;
  finderConfirmed?: boolean;
  handoffNotes?: string;
}): RecoveryRecord {
  const now = new Date().toISOString();
  const claimantConfirmed = params.claimantConfirmed ?? params.record.claimantConfirmed;
  const finderConfirmed = params.finderConfirmed ?? params.record.finderConfirmed;

  // Enforce human confirmation before marking successfully_returned
  let resolvedStatus = params.nextStatus;
  if (resolvedStatus === 'successfully_returned' && (!claimantConfirmed || !finderConfirmed)) {
    resolvedStatus = 'recovery_arranged';
  }

  return {
    ...params.record,
    status: resolvedStatus,
    claimantConfirmed,
    finderConfirmed,
    handoffNotes:
      params.handoffNotes !== undefined && params.handoffNotes.trim()
        ? params.handoffNotes.trim()
        : params.record.handoffNotes,
    timeline: [
      ...params.record.timeline,
      {
        status: resolvedStatus,
        note: params.note,
        timestamp: now,
        actor: params.actor,
      },
    ],
    updatedAt: now,
  };
}
