import { ArrowRight, CheckCircle2, Eye, Lock, Search, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ItemVisual } from '../components/ItemVisual';
import { useFindora } from '../context/FindoraContext';

const HERO_IMAGE = '/src/assets/images/hero_findora_objects_1796891803216.jpg';

const QUICK_CATEGORIES = [
  'Cameras & Optics',
  'Bags & Luggage',
  'Watches & Jewelry',
  'Electronics',
] as const;

const SAMPLE_STORIES = [
  {
    quote:
      'Because FINDORA kept the engraved initials on my camera baseplate hidden from the public listing, the airport concierge verified ownership in under five minutes.',
    author: 'Clara V.',
    context: 'Sample Story · Rangefinder Camera, San Francisco',
  },
  {
    quote:
      'I turned in a leather commuter backpack at Union Station without needing to share my personal phone number publicly. Both parties confirmed the return cleanly.',
    author: 'Elena K.',
    context: 'Sample Story · Leather Backpack, Chicago',
  },
];

export function LandingPage() {
  const { reports, matches } = useFindora();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const spotlightReport = reports[0] ?? null;
  const secondaryReports = reports.slice(1, 4);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : '/discover');
  };

  return (
    <main>
      {/* Hero Architectural Split */}
      <section className="border-b border-[#D6C7B5] bg-[#F5F0E8]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch lg:divide-x divide-[#D6C7B5]">
            {/* Left Column: Editorial Headline & Primary Actions */}
            <div className="lg:col-span-6 py-12 lg:py-16 lg:pr-12 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-4">
                Global Recovery Intelligence · Privacy-First Network
              </p>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-[64px] font-semibold tracking-tight text-[#3D3028] leading-[1.03] mb-6">
                Lost Something?
                <br />
                Let&apos;s Bring It Home.
              </h1>
              <p className="text-base text-[#6B584B] leading-relaxed mb-8 max-w-lg">
                A smarter way to reconnect people with the things they thought were gone —
                pairing multimodal visual analysis with private ownership verification.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/report-lost"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Report Lost Item</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/report-found"
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-[#3D3028] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] transition-colors whitespace-nowrap shrink-0"
                >
                  Report Found Item
                </Link>
              </div>
            </div>

            {/* Right Column: Solid Framed Studio Exhibition (Zero Gradients) */}
            <div className="lg:col-span-6 py-8 lg:py-12 lg:pl-12 flex flex-col">
              <div className="h-full rounded-sm overflow-hidden border border-[#D6C7B5] bg-[#FFFFFF] flex flex-col">
                <div className="relative flex-1 min-h-[260px] lg:min-h-[380px] bg-[#EDE5D8] overflow-hidden">
                  <img
                    src={HERO_IMAGE}
                    alt="Curated personal belongings including wireless headphones, leather travel wallet, tortoiseshell eyeglasses, wristwatch, and brass keys on warm travertine stone"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="bg-[#FFFFFF] border-t border-[#D6C7B5] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B584B]">
                  <span>Featured Studio Archive · Personal Belongings</span>
                  <span className="font-mono-tabular text-[#B45309] font-semibold">
                    {reports.length} Active Registry Records
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Architectural Discovery Search Strip */}
      <section className="bg-[#EDE5D8] border-b border-[#D6C7B5]">
        <div className="max-w-7xl mx-auto px-6 py-6 space-y-4">
          <form
            onSubmit={handleQuickSearch}
            className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 focus-within:border-[#B45309] transition-colors"
          >
            <div className="flex-1 flex items-center gap-3 px-3">
              <Search className="w-4 h-4 text-[#B45309] shrink-0" />
              <label htmlFor="hero-search" className="sr-only">
                Search lost and found reports
              </label>
              <input
                id="hero-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by item name, city, airport, or reference code (e.g., Camera, SFO, FND-2041)..."
                className="w-full py-2 text-sm text-[#3D3028] placeholder:text-[#6B584B]/75 bg-transparent focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Catalog
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B584B]">
            <span>Quick Categories:</span>
            {QUICK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => navigate(`/discover?category=${encodeURIComponent(cat)}`)}
                className="text-[#3D3028] font-medium hover:text-[#B45309] transition-colors underline underline-offset-4 decoration-[#D6C7B5] hover:decoration-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Asymmetric Featured Catalog Preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#D6C7B5]">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
              Recent Submissions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3D3028]">
              Active Lost &amp; Found Registry
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309] hover:text-[#92400E] whitespace-nowrap shrink-0"
          >
            <span>Browse all {reports.length} reports</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {spotlightReport && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Spotlight Feature */}
            <Link
              to={`/items/${spotlightReport.id}`}
              className="lg:col-span-7 group bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm overflow-hidden hover:border-[#B45309] transition-colors flex flex-col"
            >
              <ItemVisual
                imageUrl={spotlightReport.imageUrl}
                svgIllustrationKey={spotlightReport.svgIllustrationKey}
                itemName={spotlightReport.itemName}
                category={spotlightReport.category}
                className="aspect-[16/10]"
              />
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs text-[#6B584B] mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`font-semibold uppercase tracking-wide ${
                      spotlightReport.type === 'lost' ? 'text-[#9F2D20]' : 'text-[#2E6F40]'
                    }`}
                  >
                    {spotlightReport.type}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{spotlightReport.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[#3D3028]">
                    {spotlightReport.referenceCode}
                  </span>
                  {spotlightReport.isSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sample</span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#3D3028] leading-snug mb-3 group-hover:text-[#B45309] transition-colors">
                  {spotlightReport.itemName}
                </h3>
                <p className="text-sm text-[#6B584B] leading-relaxed mb-6 line-clamp-2">
                  {spotlightReport.publicDescription}
                </p>
                <div className="mt-auto pt-4 border-t border-[#D6C7B5]/60 flex items-center justify-between gap-2 text-xs text-[#6B584B]">
                  <span className="truncate">{spotlightReport.location}</span>
                  <span className="font-mono-tabular shrink-0 text-[#3D3028] font-medium">
                    {spotlightReport.date}
                  </span>
                </div>
              </div>
            </Link>

            {/* Right Editorial Index Stack */}
            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm divide-y divide-[#D6C7B5]/70 flex flex-col">
              {secondaryReports.map((item) => (
                <Link
                  key={item.id}
                  to={`/items/${item.id}`}
                  className="group p-4 sm:p-5 flex items-center gap-4 hover:bg-[#F5F0E8] transition-colors flex-1"
                >
                  <div className="w-28 sm:w-32 shrink-0 rounded-sm overflow-hidden border border-[#D6C7B5]">
                    <ItemVisual
                      imageUrl={item.imageUrl}
                      svgIllustrationKey={item.svgIllustrationKey}
                      itemName={item.itemName}
                      category={item.category}
                      className="aspect-[4/3]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#6B584B] mb-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-semibold uppercase tracking-wide ${
                          item.type === 'lost' ? 'text-[#9F2D20]' : 'text-[#2E6F40]'
                        }`}
                      >
                        {item.type}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.category}</span>
                      {item.isSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Sample</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-medium text-[#3D3028] leading-snug mb-1.5 group-hover:text-[#B45309] transition-colors line-clamp-1">
                      {item.itemName}
                    </h3>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B584B]">
                      <span className="truncate">{item.location}</span>
                      <span className="font-mono-tabular shrink-0">{item.date}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* How It Works: Horizontal Architectural Ledger */}
      <section id="how-it-works" className="bg-[#EDE5D8] border-y border-[#D6C7B5] py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
              Recovery Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3D3028]">
              Designed for accuracy, restraint, and verified handoffs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[#D6C7B5] divide-y md:divide-y-0 md:divide-x divide-[#D6C7B5] bg-[#FFFFFF]">
            {[
              {
                num: '01',
                title: 'Report with Private Clues',
                body: 'Submit photos, location, and date. Identifying details and contact info stay isolated from public listings.',
              },
              {
                num: '02',
                title: 'Multimodal Visual Analysis',
                body: 'Vision Agent extracts visible colors, materials, and legible brand marks without fabricating unseen traits.',
              },
              {
                num: '03',
                title: 'Explainable Matching',
                body: 'Matching Agent scores pairs transparently across visual (40%), description (30%), location (20%), and date (10%).',
              },
              {
                num: '04',
                title: 'Human-Confirmed Return',
                body: 'Verification Agent tests withheld details privately. Both parties confirm the physical return before closing.',
              },
            ].map((step) => (
              <div key={step.num} className="p-6">
                <p className="font-display italic text-3xl text-[#B45309] mb-4">{step.num}</p>
                <h3 className="font-display text-2xl font-medium text-[#3D3028] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#6B584B] leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Detective Architecture & Trust */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
              The FINDORA AI Detective Engine
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3D3028] mb-4">
              Four coordinated agents governed by strict privacy boundaries
            </h2>
            <p className="text-sm text-[#6B584B] leading-relaxed mb-8">
              A single backend orchestrator coordinates visual inspection, weighted
              correspondence scoring, private challenge generation, and recovery tracking —
              never presenting an automated score as proof of ownership.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-5">
                <Eye className="w-4 h-4 text-[#B45309] mb-3" />
                <h3 className="text-sm font-semibold text-[#3D3028] mb-1">
                  01. Vision Agent
                </h3>
                <p className="text-xs text-[#6B584B] leading-relaxed">
                  Structured Gemini multimodal extraction of observable shape, color, and markings.
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-5">
                <Search className="w-4 h-4 text-[#B45309] mb-3" />
                <h3 className="text-sm font-semibold text-[#3D3028] mb-1">
                  02. Matching Agent
                </h3>
                <p className="text-xs text-[#6B584B] leading-relaxed">
                  Configurable 40 / 30 / 20 / 10 weighting with explicit matching traits and differences.
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-5">
                <Lock className="w-4 h-4 text-[#B45309] mb-3" />
                <h3 className="text-sm font-semibold text-[#3D3028] mb-1">
                  03. Verification Agent
                </h3>
                <p className="text-xs text-[#6B584B] leading-relaxed">
                  Generates private ownership questions from withheld clues without exposing answers.
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-5">
                <CheckCircle2 className="w-4 h-4 text-[#B45309] mb-3" />
                <h3 className="text-sm font-semibold text-[#3D3028] mb-1">
                  04. Recovery Agent
                </h3>
                <p className="text-xs text-[#6B584B] leading-relaxed">
                  Tracks the 5-stage recovery timeline and requires dual human confirmation.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-8">
            <div className="flex items-center gap-2 text-[#B45309] mb-4">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-semibold tracking-wider">
                Demo Snapshot &amp; Privacy Guarantees
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6 py-6 border-y border-[#D6C7B5]/70 mb-6">
              <div>
                <p className="font-mono-tabular text-3xl font-semibold text-[#B45309]">
                  {reports.length}
                </p>
                <p className="text-xs text-[#6B584B] mt-1">
                  Active reports in current workspace
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-3xl font-semibold text-[#3D3028]">
                  {matches.length}
                </p>
                <p className="text-xs text-[#6B584B] mt-1">
                  Evaluated potential matches
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-3xl font-semibold text-[#2E6F40]">
                  0%
                </p>
                <p className="text-xs text-[#6B584B] mt-1">
                  Private contacts exposed publicly
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-3xl font-semibold text-[#3D3028]">
                  5
                </p>
                <p className="text-xs text-[#6B584B] mt-1">
                  Traceable recovery milestones
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {SAMPLE_STORIES.map((story) => (
                <blockquote key={story.author} className="text-sm text-[#3D3028] leading-relaxed">
                  &ldquo;{story.quote}&rdquo;
                  <footer className="text-xs text-[#6B584B] mt-1.5">
                    {story.author} · {story.context}
                  </footer>
                </blockquote>
              ))}
            </div>

            <div className="mt-7 pt-6 border-t border-[#D6C7B5]/70 flex flex-wrap gap-3">
              <Link
                to="/matches"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] transition-colors"
              >
                <span>Open AI Match Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/discover"
                className="inline-flex items-center px-5 py-2.5 text-xs font-medium text-[#3D3028] bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] transition-colors"
              >
                Explore Catalog
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
