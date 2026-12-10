import crypto from 'crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PublicReport } from '../../shared/types/findora';
import { FindoraOrchestrator, runAssistantChat } from '../agents/orchestrator';
import { getSystemCapabilities } from '../config/env';
import { aiRateLimiter, imageUploadMiddleware } from '../middleware/security';
import { demoStore } from '../services/demoStore';
import { searchAndFilterReports } from '../utils/matchingEngine';
import {
  assistantChatSchema,
  confirmRecoverySchema,
  createReportSchema,
  createVerificationSchema,
  reviewVerificationSchema,
  runMatchingSchema,
  submitVerificationSchema,
  toPublicReport,
} from '../utils/validation';

export const apiRouter = Router();

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'findora-api',
    timestamp: new Date().toISOString(),
    capabilities: getSystemCapabilities(),
  });
});

apiRouter.post(
  '/upload',
  imageUploadMiddleware.single('image'),
  (req, res) => {
    if (!req.file) {
      res.status(400).json({
        error: 'MISSING_FILE',
        message: 'Please attach an image file (JPEG, PNG, or WebP, max 5 MB).',
      });
      return;
    }

    const base64 = req.file.buffer.toString('base64');
    const dataUrl = `data:${req.file.mimetype};base64,${base64}`;
    res.status(201).json({
      imageUrl: dataUrl,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
    });
  }
);

apiRouter.post(
  '/ai/analyze-image',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const { imageUrl = '', itemName = 'Personal item', category = 'Personal Accessories', description = '', visibleCharacteristics = [], mode = 'demo' } = req.body ?? {};
    const result = await FindoraOrchestrator.vision({
      imageUrl: String(imageUrl),
      itemName: String(itemName),
      category: String(category),
      description: String(description),
      visibleCharacteristics: Array.isArray(visibleCharacteristics) ? visibleCharacteristics : [],
      mode: mode === 'live' ? 'live' : 'demo',
    });
    res.json({ visualAnalysis: result });
  })
);

apiRouter.get('/reports', (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const typeParam = typeof req.query.type === 'string' ? req.query.type : 'all';
  const type = typeParam === 'lost' || typeParam === 'found' ? typeParam : 'all';
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const location = typeof req.query.location === 'string' ? req.query.location : undefined;
  const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
  const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

  const allReports = demoStore.listPublicReports();
  const filtered = searchAndFilterReports(allReports, {
    query,
    type,
    category,
    location,
    dateFrom,
    dateTo,
  });

  res.json({
    mode: 'demo',
    count: filtered.length,
    reports: filtered,
  });
});

apiRouter.get('/reports/:id', (req, res) => {
  const report = demoStore.getPublicReportById(req.params.id);
  if (!report) {
    res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'Report not found.' });
    return;
  }
  res.json({ report: toPublicReport(report) });
});

apiRouter.post(
  '/reports',
  asyncHandler(async (req, res) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Invalid report payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const input = parsed.data;
    const visualAnalysis = await FindoraOrchestrator.vision({
      imageUrl: input.imageUrl,
      itemName: input.itemName,
      category: input.category,
      description: input.publicDescription,
      visibleCharacteristics: input.visibleCharacteristics,
      mode: input.mode,
    });

    const ownerUid = `demo_user_${crypto.createHash('sha1').update(input.reporterDisplayName + input.privateContact).digest('hex').slice(0, 8)}`;

    const created = demoStore.createReport({
      type: input.type,
      itemName: input.itemName,
      category: input.category,
      publicDescription: input.publicDescription,
      visibleCharacteristics: input.visibleCharacteristics,
      imageUrl: input.imageUrl,
      date: input.date,
      location: input.location,
      reporterDisplayName: input.reporterDisplayName,
      privateContact: input.privateContact,
      hiddenIdentifyingDetails: input.hiddenIdentifyingDetails,
      ownerUid,
      isSample: false,
      visualAnalysis,
    });

    // Automatically evaluate correspondence against opposite-type reports in Demo Mode
    const allPublic = demoStore.listPublicReports();
    const counterparts = allPublic.filter((r) => r.type !== created.type);
    const detectedMatches = [];

    for (const candidate of counterparts) {
      const lostReport = created.type === 'lost' ? created : candidate;
      const foundReport = created.type === 'found' ? created : candidate;
      const match = await FindoraOrchestrator.matching({
        lostReport,
        foundReport,
        mode: input.mode,
      });

      if (match.overallScore >= 46) {
        const savedMatch = demoStore.upsertMatch(match);
        detectedMatches.push(savedMatch);

        if (!demoStore.getRecoveryByMatchId(savedMatch.id)) {
          demoStore.saveRecovery(FindoraOrchestrator.recovery.createInitialRecord(savedMatch));
        }

        demoStore.addNotification(
          FindoraOrchestrator.recovery.buildNotification({
            recipientUid: lostReport.ownerUid,
            type: 'match_detected',
            title: `Potential match detected for ${lostReport.itemName}`,
            message: `${savedMatch.overallScore}% correspondence with "${foundReport.itemName}" at ${foundReport.location}.`,
            matchId: savedMatch.id,
            isSample: false,
          })
        );
      }
    }

    res.status(201).json({
      report: created,
      detectedMatches,
    });
  })
);

apiRouter.post(
  '/matches/run',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const parsed = runMatchingSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Invalid match parameters.',
      });
      return;
    }

    const { reportId, mode, weights, reports: liveReportsInput } = parsed.data;

    // Live Mode compares the caller-supplied public Firestore reports securely using Gemini
    const sourceReports: PublicReport[] =
      mode === 'live' && Array.isArray(liveReportsInput)
        ? liveReportsInput.map((r) => toPublicReport(r as PublicReport))
        : demoStore.listPublicReports();

    const lostReports = sourceReports.filter((r) => r.type === 'lost');
    const foundReports = sourceReports.filter((r) => r.type === 'found');

    const newMatches = [];
    for (const lost of lostReports) {
      for (const found of foundReports) {
        if (reportId && lost.id !== reportId && found.id !== reportId) {
          continue;
        }
        const evaluated = await FindoraOrchestrator.matching({
          lostReport: lost,
          foundReport: found,
          weights,
          mode,
        });
        if (evaluated.overallScore >= 45) {
          if (mode === 'demo') {
            const saved = demoStore.upsertMatch(evaluated);
            if (!demoStore.getRecoveryByMatchId(saved.id)) {
              demoStore.saveRecovery(FindoraOrchestrator.recovery.createInitialRecord(saved));
            }
            newMatches.push(saved);
          } else {
            newMatches.push(evaluated);
          }
        }
      }
    }

    res.json({
      mode,
      evaluatedCount: newMatches.length,
      matches: mode === 'demo' ? demoStore.listMatches() : newMatches,
    });
  })
);

apiRouter.get('/matches', (_req, res) => {
  res.json({
    mode: 'demo',
    matches: demoStore.listMatches(),
  });
});

apiRouter.get('/matches/:id', (req, res) => {
  const match = demoStore.getMatchById(req.params.id);
  if (!match) {
    res.status(404).json({ error: 'MATCH_NOT_FOUND', message: 'Match not found.' });
    return;
  }
  const verification = demoStore.getVerificationByMatchId(match.id);
  const recovery = demoStore.getRecoveryByMatchId(match.id);
  res.json({ match, verification, recovery });
});

apiRouter.get('/verification/:matchId', (req, res) => {
  const session = demoStore.getVerificationByMatchId(req.params.matchId);
  res.json({ session });
});

apiRouter.post(
  '/verification',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const parsed = createVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Valid matchId is required.' });
      return;
    }
    const { matchId, mode } = parsed.data;

    const existing = demoStore.getVerificationByMatchId(matchId);
    if (existing) {
      res.json({ session: existing });
      return;
    }

    const match = demoStore.getMatchById(matchId);
    if (!match) {
      res.status(404).json({ error: 'MATCH_NOT_FOUND', message: 'Match not found.' });
      return;
    }

    const lostInternal = demoStore.getInternalReportById(match.lostReportId);
    const foundInternal = demoStore.getInternalReportById(match.foundReportId);
    if (!lostInternal || !foundInternal) {
      res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'Underlying reports missing.' });
      return;
    }

    const session = await FindoraOrchestrator.verification.createChallenge({
      matchId,
      lostReport: lostInternal,
      foundReport: foundInternal,
      mode,
    });

    demoStore.saveVerification(session);
    demoStore.updateMatchStatus(matchId, 'verification_pending');

    const existingRecovery = demoStore.getRecoveryByMatchId(matchId);
    if (existingRecovery) {
      demoStore.saveRecovery(
        FindoraOrchestrator.recovery.transitionStatus({
          record: existingRecovery,
          nextStatus: 'owner_verification_pending',
          note: 'Private ownership verification questions generated for claimant.',
          actor: 'FINDORA Verification Agent',
        })
      );
    }

    demoStore.addNotification(
      FindoraOrchestrator.recovery.buildNotification({
        recipientUid: lostInternal.ownerUid,
        type: 'verification_requested',
        title: `Verification requested for ${lostInternal.itemName}`,
        message: 'Answer private identifying questions to validate ownership before handoff.',
        matchId,
        isSample: match.isSample,
      })
    );

    res.status(201).json({ session });
  })
);

apiRouter.post(
  '/verification/submit',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const parsed = submitVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Please answer all verification questions.',
      });
      return;
    }

    const { sessionId, answers, mode } = parsed.data;
    const session = demoStore.getVerificationById(sessionId);
    if (!session) {
      res.status(404).json({ error: 'SESSION_NOT_FOUND', message: 'Verification session not found.' });
      return;
    }

    const lostInternal = demoStore.getInternalReportById(session.lostReportId);
    const foundInternal = demoStore.getInternalReportById(session.foundReportId);
    if (!lostInternal || !foundInternal) {
      res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'Reports for verification not found.' });
      return;
    }

    const updated = await FindoraOrchestrator.verification.evaluateSubmission({
      session,
      lostReport: lostInternal,
      foundReport: foundInternal,
      answers,
      mode,
    });

    demoStore.saveVerification(updated);
    demoStore.addNotification(
      FindoraOrchestrator.recovery.buildNotification({
        recipientUid: foundInternal.ownerUid,
        type: 'verification_updated',
        title: `Claimant submitted answers for ${foundInternal.itemName}`,
        message: `AI verification score: ${updated.score}%. Manual review is required to confirm.`,
        matchId: session.matchId,
        isSample: session.isSample,
      })
    );

    res.json({ session: updated });
  })
);

apiRouter.post('/verification/review', (req, res) => {
  const parsed = reviewVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid review decision.' });
    return;
  }

  const { sessionId, decision, reviewerNote } = parsed.data;
  const session = demoStore.getVerificationById(sessionId);
  if (!session) {
    res.status(404).json({ error: 'SESSION_NOT_FOUND', message: 'Verification session not found.' });
    return;
  }

  const updated: typeof session = {
    ...session,
    status: decision,
    aiEvaluationSummary: reviewerNote
      ? `${session.aiEvaluationSummary} Human review note: ${reviewerNote}`
      : `${session.aiEvaluationSummary} Human reviewer marked status: ${decision}.`,
    updatedAt: new Date().toISOString(),
  };

  demoStore.saveVerification(updated);
  if (decision === 'approved') {
    demoStore.updateMatchStatus(session.matchId, 'verified');
    const recovery = demoStore.getRecoveryByMatchId(session.matchId);
    if (recovery) {
      demoStore.saveRecovery(
        FindoraOrchestrator.recovery.transitionStatus({
          record: recovery,
          nextStatus: 'verification_completed',
          note: 'Human review approved ownership verification.',
          actor: 'Finder / Reviewer',
        })
      );
    }
    demoStore.addNotification(
      FindoraOrchestrator.recovery.buildNotification({
        recipientUid: session.claimantUid,
        type: 'verification_updated',
        title: 'Ownership verification approved',
        message: 'Your ownership claim was approved by manual review. You can now arrange recovery handoff.',
        matchId: session.matchId,
        isSample: session.isSample,
      })
    );
  }

  res.json({ session: updated });
});

apiRouter.get('/notifications', (_req, res) => {
  res.json({
    notifications: demoStore.listNotifications(),
  });
});

apiRouter.patch('/notifications/:id/read', (req, res) => {
  const updated = demoStore.markNotificationRead(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    return;
  }
  res.json({ notification: updated });
});

apiRouter.get('/recovery', (_req, res) => {
  res.json({
    records: demoStore.listRecoveries(),
  });
});

apiRouter.post('/recovery/confirm', (req, res) => {
  const parsed = confirmRecoverySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid recovery confirmation payload.' });
    return;
  }

  const { matchId, actor, action, handoffNotes } = parsed.data;
  const match = demoStore.getMatchById(matchId);
  if (!match) {
    res.status(404).json({ error: 'MATCH_NOT_FOUND', message: 'Match not found.' });
    return;
  }

  let record = demoStore.getRecoveryByMatchId(matchId);
  if (!record) {
    record = FindoraOrchestrator.recovery.createInitialRecord(match);
  }

  if (action === 'arrange') {
    record = FindoraOrchestrator.recovery.transitionStatus({
      record,
      nextStatus: 'recovery_arranged',
      note: handoffNotes || 'Handoff location and schedule proposed.',
      actor: actor === 'claimant' ? 'Claimant' : 'Finder',
      handoffNotes,
    });
    demoStore.updateMatchStatus(matchId, 'recovery_arranged');
    demoStore.addNotification(
      FindoraOrchestrator.recovery.buildNotification({
        recipientUid: actor === 'claimant' ? record.finderUid : record.claimantUid,
        type: 'recovery_arranged',
        title: `Recovery handoff arranged for ${match.lostReport?.itemName ?? 'item'}`,
        message: handoffNotes || 'Handoff details were updated. Confirm once the physical return is complete.',
        matchId,
        isSample: match.isSample,
      })
    );
  } else {
    const nextClaimant = actor === 'claimant' ? true : record.claimantConfirmed;
    const nextFinder = actor === 'finder' ? true : record.finderConfirmed;
    const bothConfirmed = nextClaimant && nextFinder;

    record = FindoraOrchestrator.recovery.transitionStatus({
      record,
      nextStatus: bothConfirmed ? 'successfully_returned' : 'recovery_arranged',
      note: bothConfirmed
        ? 'Both claimant and finder confirmed physical return.'
        : `${actor === 'claimant' ? 'Claimant' : 'Finder'} confirmed handoff; awaiting counterparty confirmation.`,
      actor: actor === 'claimant' ? 'Claimant' : 'Finder',
      claimantConfirmed: nextClaimant,
      finderConfirmed: nextFinder,
      handoffNotes,
    });

    if (bothConfirmed) {
      demoStore.updateMatchStatus(matchId, 'returned');
      demoStore.updateReportStatus(match.lostReportId, 'recovered');
      demoStore.updateReportStatus(match.foundReportId, 'recovered');
      demoStore.addNotification(
        FindoraOrchestrator.recovery.buildNotification({
          recipientUid: record.claimantUid,
          type: 'item_returned',
          title: `Item returned: ${match.lostReport?.itemName ?? 'Belonging'}`,
          message: 'Both parties confirmed physical return. Recovery record marked complete.',
          matchId,
          isSample: match.isSample,
        })
      );
    }
  }

  demoStore.saveRecovery(record);
  res.json({ record });
});

apiRouter.post(
  '/assistant/chat',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const parsed = assistantChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Invalid chat request.',
      });
      return;
    }

    const { message, history, mode, liveReportsContext, liveMatchesContext } = parsed.data;
    const reports =
      mode === 'live' && Array.isArray(liveReportsContext)
        ? liveReportsContext.map((r) => toPublicReport(r as PublicReport))
        : demoStore.listPublicReports();
    const matches =
      mode === 'live' && Array.isArray(liveMatchesContext)
        ? liveMatchesContext
        : demoStore.listMatches();

    const reply = await runAssistantChat({
      message,
      history,
      mode,
      reports,
      matches,
    });

    res.json(reply);
  })
);
