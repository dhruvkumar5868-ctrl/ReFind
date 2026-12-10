import { ArrowLeft, Calendar, Lock, MapPin, Sparkles, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { PublicReport } from '../../shared/types/findora';
import { ItemVisual } from '../components/ItemVisual';
import { useFindora } from '../context/FindoraContext';
import { apiClient } from '../services/apiClient';

export function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reports, matches, mode, refreshAll } = useFindora();
  const [item, setItem] = useState<PublicReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningMatch, setRunningMatch] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const localMatch = reports.find((r) => r.id === id) || null;
    if (localMatch) {
      setItem(localMatch);
      setLoading(false);
      return;
    }
    if (mode === 'demo' && id) {
      apiClient
        .getReport(id)
        .then((res) => setItem(res.report))
        .catch(() => setItem(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [id, reports, mode]);

  const relatedMatches = matches.filter(
    (m) => m.lostReportId === item?.id || m.foundReportId === item?.id
  );

  const handleRunMatchScan = async () => {
    if (!item) return;
    setRunningMatch(true);
    setStatusMessage(null);
    try {
      const res = await apiClient.runMatches({
        mode,
        reportId: item.id,
        reports: mode === 'live' ? reports : undefined,
      });
      await refreshAll();
      setStatusMessage(
        res.evaluatedCount > 0
          ? `Match scan completed: ${res.evaluatedCount} candidate(s) evaluated.`
          : 'No high-similarity counterparts found yet.'
      );
      if (res.evaluatedCount > 0) {
        navigate('/matches');
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to run match scan.');
    } finally {
      setRunningMatch(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="h-96 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm animate-pulse" />
      </main>
    );
  }

  if (!item) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#3D3028] mb-3">
          Report not found
        </h1>
        <p className="text-sm text-[#6B584B] mb-6">
          This report may have been removed or belongs to another workspace mode.
        </p>
        <Link
          to="/discover"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E]"
        >
          Return to Discover
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <Link
        to="/discover"
        className="inline-flex items-center gap-1.5 text-sm text-[#6B584B] hover:text-[#B45309] mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Discover</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm overflow-hidden">
          <ItemVisual
            imageUrl={item.imageUrl}
            svgIllustrationKey={item.svgIllustrationKey}
            itemName={item.itemName}
            category={item.category}
            className="aspect-[4/3]"
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="text-xs text-[#6B584B] flex flex-wrap items-center gap-2 mb-3">
              <span
                className={`font-semibold uppercase tracking-wide ${
                  item.type === 'lost' ? 'text-[#9F2D20]' : 'text-[#2E6F40]'
                }`}
              >
                {item.type} Item
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#3D3028] font-medium">
                {item.referenceCode}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">Status: {item.status}</span>
              {item.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Sample Record</span>
                </>
              )}
            </div>

            <h1 className="font-display text-4xl font-semibold text-[#3D3028] mb-4 leading-tight">
              {item.itemName}
            </h1>

            <p className="text-sm text-[#6B584B] leading-relaxed">
              {item.publicDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#D6C7B5] text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#6B584B]">Location</p>
                <p className="font-medium text-[#3D3028]">{item.location}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#6B584B]">
                  {item.type === 'lost' ? 'Last Seen Date' : 'Found Date'}
                </p>
                <p className="font-mono-tabular font-medium text-[#3D3028]">{item.date}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#6B584B]">Reported By</p>
                <p className="font-medium text-[#3D3028]">{item.reporterDisplayName}</p>
              </div>
            </div>
          </div>

          {item.visibleCharacteristics.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-[#6B584B] mb-2">
                Visible Characteristics
              </h2>
              <p className="text-sm text-[#3D3028]">
                {item.visibleCharacteristics.join(' · ')}
              </p>
            </div>
          )}

          {item.visualAnalysis && (
            <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#B45309] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Vision Agent Profile
                </span>
                <span className="text-[#6B584B]">
                  {item.visualAnalysis.analyzedBy === 'gemini-live'
                    ? 'Live Gemini Analysis'
                    : 'Demo Baseline Profile'}
                </span>
              </div>
              <p className="text-xs text-[#6B584B]">
                Colors: {item.visualAnalysis.primaryColors.join(', ') || 'Unspecified'} · Materials:{' '}
                {item.visualAnalysis.materials.join(', ') || 'Unspecified'}
                {item.visualAnalysis.visibleBrandMarkings
                  ? ` · Visible markings: ${item.visualAnalysis.visibleBrandMarkings}`
                  : ''}
              </p>
              <p className="text-xs text-[#3D3028]">{item.visualAnalysis.conditionNotes}</p>
            </div>
          )}

          <div className="bg-[#EDE5D8] border border-[#D6C7B5] rounded-sm p-4 flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <p className="text-xs text-[#3D3028] leading-relaxed">
              Private contact information and hidden identifying details are securely withheld
              from public views and revealed only after verified ownership review.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleRunMatchScan()}
              disabled={runningMatch}
              className="px-5 py-2.5 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {runningMatch ? 'Scanning Counterparts...' : 'Run AI Match Scan'}
            </button>
            {relatedMatches.length > 0 && (
              <Link
                to={`/matches?focus=${encodeURIComponent(relatedMatches[0].id)}`}
                className="px-5 py-2.5 text-xs font-medium text-[#3D3028] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] transition-colors"
              >
                View {relatedMatches.length} Potential Match{relatedMatches.length > 1 ? 'es' : ''}
              </Link>
            )}
          </div>

          {statusMessage && (
            <p className="text-xs text-[#B45309] font-medium">{statusMessage}</p>
          )}
        </div>
      </div>
    </main>
  );
}
