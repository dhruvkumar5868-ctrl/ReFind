import {
  AlertCircle,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_MATCHING_WEIGHTS,
  RECOVERY_STATUS_STEPS,
  type MatchingWeights,
  type PotentialMatch,
  type RecoveryRecord,
  type VerificationSession,
} from '../../shared/types/findora';
import { ItemVisual } from '../components/ItemVisual';
import { useFindora } from '../context/FindoraContext';
import { apiClient } from '../services/apiClient';

export function MatchesDashboardPage() {
  const { mode, reports, matches, recoveries, loading, refreshAll, user } = useFindora();
  const [searchParams] = useSearchParams();

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(
    searchParams.get('focus')
  );
  const [weights, setWeights] = useState<MatchingWeights>(DEFAULT_MATCHING_WEIGHTS);
  const [showWeights, setShowWeights] = useState(false);
  const [runningMatches, setRunningMatches] = useState(false);

  const [verification, setVerification] = useState<VerificationSession | null>(null);
  const [recovery, setRecovery] = useState<RecoveryRecord | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [handoffNotes, setHandoffNotes] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const activeMatch: PotentialMatch | null =
    matches.find((m) => m.id === selectedMatchId) || matches[0] || null;

  useEffect(() => {
    const focus = searchParams.get('focus');
    if (focus) {
      setSelectedMatchId(focus);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!activeMatch) {
      setVerification(null);
      setRecovery(null);
      return;
    }

    setActionError(null);
    setActionSuccess(null);

    if (mode === 'demo') {
      apiClient
        .getMatchDetail(activeMatch.id)
        .then((res) => {
          setVerification(res.verification);
          setRecovery(res.recovery);
          if (res.verification) {
            setAnswers(
              res.verification.claimantAnswers.length > 0
                ? res.verification.claimantAnswers
                : res.verification.questions.map(() => '')
            );
          } else {
            setAnswers([]);
          }
          setHandoffNotes(res.recovery?.handoffNotes || '');
        })
        .catch(() => {});
    } else {
      const localRec = recoveries.find((r) => r.matchId === activeMatch.id) || null;
      setRecovery(localRec);
      setVerification(null);
    }
  }, [activeMatch?.id, mode, recoveries]);

  const handleRunEngine = async () => {
    setRunningMatches(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await apiClient.runMatches({
        mode,
        weights,
        reports: mode === 'live' ? reports : undefined,
      });
      await refreshAll();
      setActionSuccess(
        `Match engine evaluated ${res.evaluatedCount} candidate correspondence pair(s).`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to run AI match engine.');
    } finally {
      setRunningMatches(false);
    }
  };

  const handleStartVerification = async () => {
    if (!activeMatch) return;
    setBusyAction('create_ver');
    setActionError(null);
    try {
      const res = await apiClient.createVerification(activeMatch.id, mode);
      setVerification(res.session);
      setAnswers(res.session.questions.map(() => ''));
      await refreshAll();
      setActionSuccess('Private verification challenge generated from withheld clues.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not start verification.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitAnswers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verification) return;
    if (answers.some((a) => !a.trim())) {
      setActionError('Please answer every verification question before submitting.');
      return;
    }
    setBusyAction('submit_ver');
    setActionError(null);
    try {
      const res = await apiClient.submitVerificationAnswers(verification.id, answers, mode);
      setVerification(res.session);
      await refreshAll();
      setActionSuccess('Answers evaluated and queued for human review.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to submit answers.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleManualReview = async (decision: 'approved' | 'rejected') => {
    if (!verification) return;
    setBusyAction('review_ver');
    setActionError(null);
    try {
      const res = await apiClient.reviewVerification(
        verification.id,
        decision,
        decision === 'approved' ? 'Verified by human reviewer.' : 'Insufficient identifying proof.'
      );
      setVerification(res.session);
      await refreshAll();
      setActionSuccess(
        decision === 'approved'
          ? 'Verification approved! Proceed to arrange physical recovery.'
          : 'Claim marked rejected by reviewer.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save review decision.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRecoveryAction = async (
    actor: 'claimant' | 'finder',
    action: 'arrange' | 'confirm_return'
  ) => {
    if (!activeMatch) return;
    setBusyAction(`${actor}_${action}`);
    setActionError(null);
    try {
      const res = await apiClient.confirmRecovery({
        matchId: activeMatch.id,
        actor,
        action,
        handoffNotes,
      });
      setRecovery(res.record);
      await refreshAll();
      setActionSuccess(
        res.record.status === 'successfully_returned'
          ? 'Both parties confirmed return. Case marked Successfully Returned.'
          : 'Recovery milestone updated.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update recovery status.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#D6C7B5]">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
            {mode === 'demo'
              ? 'Demo Match Workspace · Sample Data Clearly Labeled'
              : 'Live AI Match Workspace'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#3D3028]">
            AI Match &amp; Recovery Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowWeights((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#3D3028] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B45309]" />
            <span>Configure Weights</span>
          </button>

          <button
            type="button"
            onClick={() => void handleRunEngine()}
            disabled={runningMatches}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningMatches ? 'animate-spin' : ''}`} />
            <span>{runningMatches ? 'Running AI Engine...' : 'Run AI Match Engine'}</span>
          </button>
        </div>
      </div>

      {/* Configurable Weights Drawer */}
      {showWeights && (
        <section
          aria-label="Configurable matching weights"
          className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-5 mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#3D3028]">
              Matching Agent Baseline Weights (normalized automatically)
            </h2>
            <button
              type="button"
              onClick={() => setWeights(DEFAULT_MATCHING_WEIGHTS)}
              className="text-xs font-medium text-[#B45309] hover:text-[#92400E] hover:underline cursor-pointer"
            >
              Reset 40 / 30 / 20 / 10
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
            {(
              [
                ['visual', 'Visual Similarity'],
                ['description', 'Description Similarity'],
                ['location', 'Location Similarity'],
                ['date', 'Date Alignment'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <label htmlFor={`weight-${key}`} className="font-medium text-[#3D3028]">
                    {label}
                  </label>
                  <span className="font-mono-tabular text-[#B45309] font-semibold">
                    {Math.round(weights[key] * 100)}%
                  </span>
                </div>
                <input
                  id={`weight-${key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(weights[key] * 100)}
                  onChange={(e) =>
                    setWeights((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full accent-[#B45309]"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-6 p-4 bg-[#FDF2F2] border border-[#9F2D20]/25 rounded-sm text-xs text-[#9F2D20] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="mb-6 p-4 bg-[#EFF6F1] border border-[#2E6F40]/25 rounded-sm text-xs text-[#2E6F40] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {mode === 'live' && !user ? (
        <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-10 text-center">
          <h2 className="font-display text-3xl font-medium text-[#3D3028] mb-2">
            Sign in required for Live Matches
          </h2>
          <p className="text-sm text-[#6B584B] max-w-md mx-auto mb-6">
            Live Mode isolates potential matches and verification sessions to authenticated
            participants in Cloud Firestore.
          </p>
        </div>
      ) : loading ? (
        <div className="h-96 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm animate-pulse" />
      ) : matches.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-12 text-center">
          <h2 className="font-display text-3xl font-medium text-[#3D3028] mb-2">
            No potential matches detected yet
          </h2>
          <p className="text-sm text-[#6B584B] max-w-md mx-auto mb-6">
            File both lost and found reports or run the AI Match Engine above to scan active
            inventory.
          </p>
          <Link
            to="/report-lost"
            className="inline-flex px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E]"
          >
            Report an Item
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Rail: Potential Matches List */}
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#6B584B] mb-2">
              Potential Matches ({matches.length})
            </p>
            {matches.map((m) => {
              const isSelected = activeMatch?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMatchId(m.id)}
                  className={`w-full text-left p-4 rounded-sm border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EDE5D8] border-[#B45309]'
                      : 'bg-[#FFFFFF] border-[#D6C7B5] hover:border-[#B45309]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono-tabular font-semibold text-[#B45309]">
                      {m.overallScore}% Match · {m.confidenceLevel}
                    </span>
                    <span className="text-[#6B584B] capitalize">
                      {m.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="font-display text-xl font-medium text-[#3D3028] leading-snug">
                    {m.lostReport?.itemName || m.lostReportId}
                  </p>
                  <p className="text-xs text-[#6B584B] mt-1 truncate">
                    vs. {m.foundReport?.itemName || m.foundReportId}
                  </p>
                  <p className="text-[11px] text-[#6B584B] mt-2">
                    {m.analysisSource === 'gemini-live' ? 'Live Gemini AI' : 'Demo Baseline'}
                    {m.isSample ? ' · Sample Match' : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Pane: Side-by-Side Evidence, Verification & Recovery */}
          {activeMatch && (
            <div className="lg:col-span-8 space-y-6">
              {/* Side-by-Side Comparison Card */}
              <section className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#D6C7B5]/70">
                  <div>
                    <div className="text-xs text-[#6B584B] mb-1">
                      Match ID{' '}
                      <span className="font-mono-tabular text-[#3D3028] font-medium">
                        {activeMatch.id}
                      </span>{' '}
                      ·{' '}
                      {activeMatch.analysisSource === 'gemini-live'
                        ? 'Live Gemini Analysis'
                        : 'Demo Baseline Engine'}
                      {activeMatch.isSample ? ' · Sample Record' : ''}
                    </div>
                    <h2 className="font-display text-3xl font-semibold text-[#3D3028]">
                      Correspondence Analysis ({activeMatch.overallScore}%)
                    </h2>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-tabular text-3xl font-semibold text-[#B45309]">
                      {activeMatch.overallScore}%
                    </p>
                    <p className="text-xs text-[#6B584B] capitalize">
                      {activeMatch.confidenceLevel} confidence
                    </p>
                  </div>
                </div>

                {/* Lost vs Found Photographs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9F2D20] mb-2">
                      Lost Report · {activeMatch.lostReport?.referenceCode}
                    </p>
                    <div className="rounded-sm overflow-hidden border border-[#D6C7B5]">
                      <ItemVisual
                        imageUrl={activeMatch.lostReport?.imageUrl}
                        svgIllustrationKey={activeMatch.lostReport?.svgIllustrationKey}
                        itemName={activeMatch.lostReport?.itemName || 'Lost item'}
                        category={activeMatch.lostReport?.category || ''}
                      />
                    </div>
                    <p className="text-sm font-medium text-[#3D3028] mt-2.5">
                      {activeMatch.lostReport?.itemName}
                    </p>
                    <p className="text-xs text-[#6B584B] mt-0.5">
                      {activeMatch.lostReport?.location} · {activeMatch.lostReport?.date}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2E6F40] mb-2">
                      Found Report · {activeMatch.foundReport?.referenceCode}
                    </p>
                    <div className="rounded-sm overflow-hidden border border-[#D6C7B5]">
                      <ItemVisual
                        imageUrl={activeMatch.foundReport?.imageUrl}
                        svgIllustrationKey={activeMatch.foundReport?.svgIllustrationKey}
                        itemName={activeMatch.foundReport?.itemName || 'Found item'}
                        category={activeMatch.foundReport?.category || ''}
                      />
                    </div>
                    <p className="text-sm font-medium text-[#3D3028] mt-2.5">
                      {activeMatch.foundReport?.itemName}
                    </p>
                    <p className="text-xs text-[#6B584B] mt-0.5">
                      {activeMatch.foundReport?.location} · {activeMatch.foundReport?.date}
                    </p>
                  </div>
                </div>

                {/* Score Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#D6C7B5]/70">
                  {[
                    ['Visual (40%)', activeMatch.breakdown.visualScore],
                    ['Description (30%)', activeMatch.breakdown.descriptionScore],
                    ['Location (20%)', activeMatch.breakdown.locationScore],
                    ['Date (10%)', activeMatch.breakdown.dateScore],
                  ].map(([label, val]) => (
                    <div key={String(label)}>
                      <p className="text-xs text-[#6B584B] mb-1">{label}</p>
                      <p className="font-mono-tabular text-xl font-semibold text-[#3D3028]">
                        {val}%
                      </p>
                    </div>
                  ))}
                </div>

                {/* Matching Traits & Differences */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                  <div>
                    <h3 className="font-semibold tracking-wider text-[#2E6F40] mb-2">
                      Matching Characteristics
                    </h3>
                    <ul className="space-y-1.5 text-[#3D3028]">
                      {activeMatch.matchingCharacteristics.map((trait, idx) => (
                        <li key={idx}>• {trait}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold tracking-wider text-[#6B584B] mb-2">
                      Observed Differences
                    </h3>
                    <ul className="space-y-1.5 text-[#6B584B]">
                      {activeMatch.differences.map((diff, idx) => (
                        <li key={idx}>• {diff}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* AI Explanation & Ownership Disclaimer */}
                <div className="bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm p-4 space-y-2">
                  <p className="text-sm text-[#3D3028] leading-relaxed">
                    {activeMatch.explanation}
                  </p>
                  <p className="text-xs text-[#6B584B] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                    <span>{activeMatch.ownershipDisclaimer}</span>
                  </p>
                </div>
              </section>

              {/* Agent C: Private Ownership Verification */}
              <section className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D6C7B5]/70">
                  <div>
                    <h3 className="font-display text-2xl font-medium text-[#3D3028] flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#B45309]" />
                      <span>Private Ownership Verification</span>
                    </h3>
                    <p className="text-xs text-[#6B584B] mt-0.5">
                      Generated from withheld clues. Hidden finder secrets are never disclosed.
                    </p>
                  </div>
                  {!verification && mode === 'demo' && (
                    <button
                      type="button"
                      onClick={() => void handleStartVerification()}
                      disabled={busyAction === 'create_ver'}
                      className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] cursor-pointer"
                    >
                      {busyAction === 'create_ver'
                        ? 'Generating Questions...'
                        : 'Generate Verification Challenge'}
                    </button>
                  )}
                </div>

                {!verification ? (
                  <p className="text-sm text-[#6B584B]">
                    {mode === 'demo'
                      ? 'Start a private ownership challenge to verify withheld serial numbers, engravings, or interior contents.'
                      : 'Verification sessions in Live Mode are protected by Firestore rules between claimant and finder.'}
                  </p>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F5F0E8] p-3 rounded-sm border border-[#D6C7B5]">
                      <span className="text-[#6B584B]">
                        Status:{' '}
                        <strong className="uppercase text-[#B45309]">
                          {verification.status.replace(/_/g, ' ')}
                        </strong>
                      </span>
                      <span className="font-mono-tabular text-[#3D3028] font-medium">
                        Verification Score: {verification.score}%
                      </span>
                    </div>

                    <form onSubmit={handleSubmitAnswers} className="space-y-4">
                      {verification.questions.map((q, idx) => (
                        <div key={q.id}>
                          <label
                            htmlFor={`vq-${q.id}`}
                            className="block text-xs font-medium text-[#3D3028] mb-1.5"
                          >
                            {idx + 1}. {q.prompt}
                          </label>
                          <input
                            id={`vq-${q.id}`}
                            type="text"
                            value={answers[idx] || ''}
                            onChange={(e) => {
                              const next = [...answers];
                              next[idx] = e.target.value;
                              setAnswers(next);
                            }}
                            disabled={verification.status === 'approved'}
                            placeholder="Enter private detail only the owner knows..."
                            className="w-full px-3.5 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
                          />
                        </div>
                      ))}

                      {verification.status !== 'approved' && (
                        <button
                          type="submit"
                          disabled={busyAction === 'submit_ver'}
                          className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] cursor-pointer"
                        >
                          {busyAction === 'submit_ver'
                            ? 'Evaluating Answers...'
                            : 'Submit Private Answers'}
                        </button>
                      )}
                    </form>

                    {verification.aiEvaluationSummary && (
                      <div className="bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm p-4 text-xs text-[#3D3028] space-y-3">
                        <p>{verification.aiEvaluationSummary}</p>
                        {verification.status === 'under_review' && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D6C7B5]">
                            <span className="font-semibold text-[#B45309] mr-2">
                              Manual Human Review:
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleManualReview('approved')}
                              disabled={busyAction === 'review_ver'}
                              className="px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#2E6F40] rounded-sm hover:opacity-90 cursor-pointer"
                            >
                              Approve Ownership Claim
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleManualReview('rejected')}
                              disabled={busyAction === 'review_ver'}
                              className="px-3 py-1.5 text-xs font-medium text-[#9F2D20] bg-[#FFFFFF] border border-[#9F2D20]/35 rounded-sm hover:bg-[#FDF2F2] cursor-pointer"
                            >
                              Reject Claim
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Agent D: 5-Stage Recovery Progress */}
              <section className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-6 space-y-5">
                <div className="pb-3 border-b border-[#D6C7B5]/70">
                  <h3 className="font-display text-2xl font-medium text-[#3D3028]">
                    Recovery Progress &amp; Human Confirmation
                  </h3>
                  <p className="text-xs text-[#6B584B] mt-0.5">
                    Successfully returned status is locked until both claimant and finder confirm.
                  </p>
                </div>

                {/* 5-Stage Stepper */}
                <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {RECOVERY_STATUS_STEPS.map((step, idx) => {
                    const currentIdx = RECOVERY_STATUS_STEPS.findIndex(
                      (s) => s.status === (recovery?.status || 'match_detected')
                    );
                    const done = idx <= currentIdx;
                    return (
                      <li
                        key={step.status}
                        className={`p-3 rounded-sm border text-xs ${
                          done
                            ? 'bg-[#EDE5D8] border-[#B45309] text-[#3D3028] font-medium'
                            : 'bg-[#F5F0E8] border-[#D6C7B5] text-[#6B584B]'
                        }`}
                      >
                        <span className="font-mono-tabular block mb-1 text-[#B45309] font-semibold">
                          0{idx + 1}
                        </span>
                        <span>{step.label}</span>
                      </li>
                    );
                  })}
                </ol>

                {mode === 'demo' && (
                  <div className="space-y-4 pt-2">
                    <div>
                      <label
                        htmlFor="handoff-notes"
                        className="block text-xs font-medium text-[#3D3028] mb-1.5"
                      >
                        Handoff Location &amp; Notes
                      </label>
                      <input
                        id="handoff-notes"
                        type="text"
                        value={handoffNotes}
                        onChange={(e) => setHandoffNotes(e.target.value)}
                        placeholder="e.g., SFO Terminal 2 Lost & Found Desk, Tuesday 14:00"
                        disabled={recovery?.status === 'successfully_returned'}
                        className="w-full px-3.5 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
                      />
                    </div>

                    {recovery?.status !== 'successfully_returned' && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => void handleRecoveryAction('finder', 'arrange')}
                          disabled={Boolean(busyAction)}
                          className="px-4 py-2 text-xs font-medium text-[#3D3028] bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] cursor-pointer"
                        >
                          Arrange Handoff
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRecoveryAction('claimant', 'confirm_return')}
                          disabled={Boolean(busyAction) || recovery?.claimantConfirmed}
                          className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] disabled:opacity-50 cursor-pointer"
                        >
                          {recovery?.claimantConfirmed
                            ? 'Claimant Confirmed'
                            : 'Confirm Return (Claimant)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRecoveryAction('finder', 'confirm_return')}
                          disabled={Boolean(busyAction) || recovery?.finderConfirmed}
                          className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#2E6F40] rounded-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                          {recovery?.finderConfirmed
                            ? 'Finder Confirmed'
                            : 'Confirm Return (Finder)'}
                        </button>
                      </div>
                    )}

                    {recovery?.timeline && recovery.timeline.length > 0 && (
                      <div className="border-t border-[#D6C7B5]/70 pt-4 space-y-2">
                        <p className="text-xs font-semibold tracking-wider text-[#6B584B]">
                          Audit Trail
                        </p>
                        {recovery.timeline.map((entry, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-[#6B584B] flex flex-wrap justify-between gap-2"
                          >
                            <span>
                              <strong className="text-[#3D3028]">{entry.actor}:</strong> {entry.note}
                            </span>
                            <span className="font-mono-tabular">
                              {new Date(entry.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
