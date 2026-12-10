import { AlertCircle, CheckCircle2, Eye, Lock, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ITEM_CATEGORIES,
  type PotentialMatch,
  type PublicReport,
  type ReportType,
  type VisualAnalysisResult,
} from '../../shared/types/findora';
import { useFindora } from '../context/FindoraContext';
import { apiClient } from '../services/apiClient';
import {
  createLiveReportInFirestore,
  uploadImageToFirebaseStorage,
} from '../services/firebaseClient';

const SAMPLE_PRESET_PHOTOS = [
  {
    label: 'Rangefinder Camera',
    url: '/src/assets/images/item_vintage_camera_1796891803852.jpg',
  },
  {
    label: 'Leather Backpack',
    url: '/src/assets/images/item_leather_backpack_1796891804634.jpg',
  },
  {
    label: 'Charcoal Headphones',
    url: '/src/assets/images/item_wireless_headphones_1796891804165.jpg',
  },
  {
    label: 'Steel Watch',
    url: '/src/assets/images/item_signet_watch_1796891805050.jpg',
  },
];

export function ReportFormPage({ reportType }: { reportType: ReportType }) {
  const { mode, user, handleGoogleSignIn, refreshAll, reports } = useFindora();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [publicDescription, setPublicDescription] = useState('');
  const [visibleTraitsRaw, setVisibleTraitsRaw] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [hiddenDetails, setHiddenDetails] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [privateContact, setPrivateContact] = useState('');

  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [visionPreview, setVisionPreview] = useState<VisualAnalysisResult | null>(null);
  const [analyzingVision, setAnalyzingVision] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    report: PublicReport;
    detectedMatches: PotentialMatch[];
  } | null>(null);

  const isLost = reportType === 'lost';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Please choose a JPEG, PNG, or WebP photograph.',
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Image file size must be 5 MB or smaller.',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    setImageFile(file);
    setUploadingImage(true);
    setVisionPreview(null);

    try {
      const res = await apiClient.uploadImage(file);
      setImageUrl(res.imageUrl);
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        image: err instanceof Error ? err.message : 'Unable to process image upload.',
      }));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAnalyzePreview = async () => {
    setAnalyzingVision(true);
    setSubmitError(null);
    try {
      const traits = visibleTraitsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiClient.analyzeImage({
        imageUrl,
        itemName: itemName || 'Personal item',
        category,
        description: publicDescription,
        visibleCharacteristics: traits,
        mode,
      });
      setVisionPreview(res.visualAnalysis);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Vision Agent could not analyze this image.'
      );
    } finally {
      setAnalyzingVision(false);
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (itemName.trim().length < 2) errs.itemName = 'Enter an item name (min 2 characters).';
    if (publicDescription.trim().length < 10)
      errs.publicDescription = 'Provide at least 10 characters of public description.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errs.date = 'Choose a valid date (YYYY-MM-DD).';
    if (location.trim().length < 2) errs.location = 'Enter the location where the item was seen.';
    if (hiddenDetails.trim().length < 3)
      errs.hiddenDetails = 'Provide at least one private identifying clue for verification.';
    if (reporterName.trim().length < 1) errs.reporterName = 'Enter your name or initials.';
    if (privateContact.trim().length < 3)
      errs.privateContact = 'Enter a private email or phone number.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    if (mode === 'live' && !user) {
      setSubmitError('Live Mode requires Google Sign-In before storing reports in Cloud Firestore.');
      return;
    }

    setSubmitting(true);
    const visibleCharacteristics = visibleTraitsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      if (mode === 'demo') {
        const res = await apiClient.createReport({
          type: reportType,
          itemName: itemName.trim(),
          category,
          publicDescription: publicDescription.trim(),
          visibleCharacteristics,
          imageUrl,
          date,
          location: location.trim(),
          reporterDisplayName: reporterName.trim(),
          privateContact: privateContact.trim(),
          hiddenIdentifyingDetails: hiddenDetails.trim(),
          mode: 'demo',
        });
        await refreshAll();
        setCreatedResult(res);
      } else if (user) {
        let finalImageUrl = imageUrl;
        if (imageFile) {
          try {
            finalImageUrl = await uploadImageToFirebaseStorage(imageFile, user.uid);
          } catch {
            finalImageUrl = imageUrl.startsWith('http') ? imageUrl : '';
          }
        }
        const newId = `rep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const createdLive = await createLiveReportInFirestore({
          id: newId,
          type: reportType,
          itemName: itemName.trim(),
          category,
          publicDescription: publicDescription.trim(),
          visibleCharacteristics,
          imageUrl: finalImageUrl,
          date,
          location: location.trim(),
          reporterDisplayName: reporterName.trim(),
          privateContact: privateContact.trim(),
          hiddenIdentifyingDetails: hiddenDetails.trim(),
          ownerUid: user.uid,
        });

        let detectedMatches: PotentialMatch[] = [];
        try {
          const matchRes = await apiClient.runMatches({
            mode: 'live',
            reportId: createdLive.id,
            reports: [createdLive, ...reports],
          });
          detectedMatches = matchRes.matches;
        } catch {
          // Non-fatal if Gemini key is absent on server; report is saved in Firestore
        }

        await refreshAll();
        setCreatedResult({ report: createdLive, detectedMatches });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-14">
        <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-8">
          <div className="flex items-center gap-3 text-[#2E6F40] mb-4">
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-xs font-semibold tracking-wider">
              {isLost ? 'Lost Report Filed' : 'Found Report Filed'}
            </span>
          </div>
          <h1 className="font-display text-4xl font-semibold text-[#3D3028] mb-3">
            {createdResult.report.itemName} recorded
          </h1>
          <p className="text-sm text-[#6B584B] leading-relaxed mb-6">
            Reference code{' '}
            <span className="font-mono-tabular font-semibold text-[#B45309]">
              {createdResult.report.referenceCode}
            </span>{' '}
            is now listed in Discovery. Your private contact information and hidden
            identifying details remain isolated from public views.
          </p>

          {createdResult.detectedMatches.length > 0 && (
            <div className="bg-[#EDE5D8] border border-[#D6C7B5] rounded-sm p-4 mb-6">
              <p className="text-sm font-semibold text-[#B45309] mb-1">
                {createdResult.detectedMatches.length} potential match
                {createdResult.detectedMatches.length > 1 ? 'es' : ''} detected immediately
              </p>
              <p className="text-xs text-[#3D3028]">
                Highest correspondence score:{' '}
                <span className="font-mono-tabular font-semibold">
                  {createdResult.detectedMatches[0].overallScore}%
                </span>
                . Inspect side-by-side evidence and start private verification.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/items/${createdResult.report.id}`}
              className="px-5 py-2.5 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E]"
            >
              View Public Report
            </Link>
            <Link
              to="/matches"
              className="px-5 py-2.5 text-xs font-medium text-[#3D3028] bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm hover:border-[#B45309]"
            >
              Open AI Match Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                setCreatedResult(null);
                setItemName('');
                setPublicDescription('');
                setVisibleTraitsRaw('');
                setHiddenDetails('');
                setImageUrl('');
                setVisionPreview(null);
              }}
              className="px-5 py-2.5 text-xs font-medium text-[#6B584B] hover:text-[#3D3028] cursor-pointer"
            >
              Submit Another
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      <div className="mb-8 pb-6 border-b border-[#D6C7B5]">
        <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
          {mode === 'demo' ? 'Demo Submission' : 'Live Cloud Firestore Submission'}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#3D3028] mb-2">
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="text-sm text-[#6B584B] max-w-2xl">
          {isLost
            ? 'Share public details to help finders recognize your item while keeping private identifying proof and contact information hidden.'
            : 'Log what you found without exposing sensitive identifying details so only the true owner can verify ownership.'}
        </p>
      </div>

      {mode === 'live' && !user && (
        <div className="mb-6 bg-[#EDE5D8] border border-[#D6C7B5] rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#B45309]">
              Google Sign-In required for Live Mode
            </h2>
            <p className="text-xs text-[#6B584B] mt-1">
              Sign in with Google to persist this report securely to Cloud Firestore, or switch to
              Demo Mode above.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-6 sm:p-8 space-y-8"
      >
        {/* Section 1: Public Item Details */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-medium text-[#3D3028] pb-2 border-b border-[#D6C7B5]/70">
            01. Public Item Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="report-item-name" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                Item Name *
              </label>
              <input
                id="report-item-name"
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder={isLost ? 'e.g., Silver Rangefinder Camera' : 'e.g., Leather Commuter Backpack'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
              />
              {fieldErrors.itemName && (
                <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.itemName}</p>
              )}
            </div>

            <div>
              <label htmlFor="report-category" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                Category *
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] focus:outline-none focus:border-[#B45309]"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-description" className="block text-xs font-medium text-[#3D3028] mb-1.5">
              Public Description *
            </label>
            <textarea
              id="report-description"
              rows={3}
              value={publicDescription}
              onChange={(e) => setPublicDescription(e.target.value)}
              placeholder={
                isLost
                  ? 'Describe general appearance, color, material, and context without revealing secret verification details...'
                  : 'Describe visible traits and where it was turned in, leaving secret identifiers unmentioned...'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
            />
            {fieldErrors.publicDescription && (
              <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.publicDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="report-date" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                {isLost ? 'Last-Seen Date *' : 'Found Date *'}
              </label>
              <input
                id="report-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] focus:outline-none focus:border-[#B45309]"
              />
              {fieldErrors.date && (
                <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.date}</p>
              )}
            </div>

            <div>
              <label htmlFor="report-location" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                {isLost ? 'Last-Seen Location *' : 'Found Location *'}
              </label>
              <input
                id="report-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., SFO Terminal 2 Gate D4, San Francisco"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
              />
              {fieldErrors.location && (
                <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.location}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="report-traits" className="block text-xs font-medium text-[#3D3028] mb-1.5">
              {isLost ? 'Visible Characteristics (comma-separated)' : 'Visible Item Characteristics (comma-separated)'}
            </label>
            <input
              id="report-traits"
              type="text"
              value={visibleTraitsRaw}
              onChange={(e) => setVisibleTraitsRaw(e.target.value)}
              placeholder="e.g., Silver metal body, forest green canvas strap, 50mm lens"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
            />
          </div>
        </section>

        {/* Section 2: Photograph & Vision Agent */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-[#3D3028] pb-2 border-b border-[#D6C7B5]/70">
            02. Photograph &amp; Vision Analysis
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <label
                htmlFor="report-image-upload"
                className="flex flex-col items-center justify-center border border-dashed border-[#B45309]/50 rounded-sm p-6 bg-[#F5F0E8] hover:bg-[#EDE5D8] transition-colors cursor-pointer text-center"
              >
                <Upload className="w-5 h-5 text-[#B45309] mb-2" />
                <span className="text-sm font-medium text-[#3D3028]">
                  {uploadingImage ? 'Uploading photograph...' : 'Upload JPEG, PNG, or WebP (max 5 MB)'}
                </span>
                <span className="text-xs text-[#6B584B] mt-1">
                  Validated server-side for type and size
                </span>
                <input
                  id="report-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>

              {fieldErrors.image && (
                <p className="text-xs text-[#9F2D20]">{fieldErrors.image}</p>
              )}

              {mode === 'demo' && (
                <div>
                  <p className="text-xs text-[#6B584B] mb-1.5">
                    Or attach a sample studio photograph for demo testing:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_PRESET_PHOTOS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setImageUrl(preset.url);
                          setImageFile(null);
                          setVisionPreview(null);
                        }}
                        className="px-2.5 py-1 text-xs border border-[#D6C7B5] rounded-sm bg-[#F5F0E8] hover:border-[#B45309] text-[#3D3028] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleAnalyzePreview()}
                disabled={analyzingVision}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#B45309] bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {analyzingVision ? 'Running Vision Agent...' : 'Preview Vision Agent Analysis'}
                </span>
              </button>
            </div>

            <div>
              {imageUrl ? (
                <div className="rounded-sm overflow-hidden border border-[#D6C7B5] aspect-[4/3] bg-[#EDE5D8]">
                  <img
                    src={imageUrl}
                    alt="Uploaded item preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-sm border border-[#D6C7B5] aspect-[4/3] bg-[#F5F0E8] flex items-center justify-center p-6 text-center text-xs text-[#6B584B]">
                  Image preview appears here once selected.
                </div>
              )}
            </div>
          </div>

          {visionPreview && (
            <div className="bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#B45309]">
                  Agent A · Vision Extraction ({visionPreview.itemType})
                </span>
                <span className="text-[#6B584B]">
                  {visionPreview.analyzedBy === 'gemini-live'
                    ? 'Live Gemini Vision'
                    : 'Demo Baseline Summary'}
                </span>
              </div>
              <p className="text-[#3D3028]">
                Colors: {visionPreview.primaryColors.join(', ') || 'None'} · Materials:{' '}
                {visionPreview.materials.join(', ') || 'None'}
                {visionPreview.visibleBrandMarkings
                  ? ` · Brand: ${visionPreview.visibleBrandMarkings}`
                  : ''}
              </p>
              <p className="text-[#6B584B]">{visionPreview.conditionNotes}</p>
            </div>
          )}
        </section>

        {/* Section 3: Private Verification & Contact (Never Exposed Publicly) */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D6C7B5]/70">
            <h2 className="font-display text-2xl font-medium text-[#3D3028]">
              03. Private Contact &amp; Verification Clues
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#B45309] font-semibold">
              <Lock className="w-3.5 h-3.5" />
              Withheld from public listings
            </span>
          </div>

          <div>
            <label htmlFor="report-hidden" className="block text-xs font-medium text-[#3D3028] mb-1.5">
              {isLost
                ? 'Private Identifying Characteristics (serial number, engraving, contents) *'
                : 'Hidden Identifying Details (withheld from claimant to verify ownership) *'}
            </label>
            <textarea
              id="report-hidden"
              rows={2}
              value={hiddenDetails}
              onChange={(e) => setHiddenDetails(e.target.value)}
              placeholder="e.g., Engraved initials C.M.V. inside baseplate, loaded with Kodak Portra 400"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
            />
            {fieldErrors.hiddenDetails && (
              <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.hiddenDetails}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="report-name" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                {isLost ? 'Owner Name (public display) *' : 'Finder Name (public display) *'}
              </label>
              <input
                id="report-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="e.g., Alex M."
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
              />
              {fieldErrors.reporterName && (
                <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.reporterName}</p>
              )}
            </div>

            <div>
              <label htmlFor="report-contact" className="block text-xs font-medium text-[#3D3028] mb-1.5">
                Private Contact Details (Email or Phone) *
              </label>
              <input
                id="report-contact"
                type="text"
                value={privateContact}
                onChange={(e) => setPrivateContact(e.target.value)}
                placeholder="e.g., alex@example.com or +1-555-0192"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
              />
              {fieldErrors.privateContact && (
                <p className="text-xs text-[#9F2D20] mt-1">{fieldErrors.privateContact}</p>
              )}
            </div>
          </div>
        </section>

        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-sm bg-[#FDF2F2] border border-[#9F2D20]/25 text-xs text-[#9F2D20] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#D6C7B5]/70">
          <p className="text-xs text-[#6B584B]">
            Submission automatically runs correspondence screening against opposite-type reports.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting
              ? 'Submitting Report...'
              : isLost
                ? 'Submit Lost Report'
                : 'Submit Found Report'}
          </button>
        </div>
      </form>
    </main>
  );
}
