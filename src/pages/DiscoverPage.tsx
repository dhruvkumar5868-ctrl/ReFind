import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ITEM_CATEGORIES } from '../../shared/types/findora';
import { ItemVisual } from '../components/ItemVisual';
import { useFindora } from '../context/FindoraContext';

export function DiscoverPage() {
  const { reports, loading, mode } = useFindora();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'All');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    const paramCat = searchParams.get('category') || 'All';
    if (paramQ !== query) {
      setQuery(paramQ);
    }
    if (paramCat !== categoryFilter) {
      setCategoryFilter(paramCat);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filtered = useMemo(() => {
    return reports.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (locationFilter.trim()) {
        if (!item.location.toLowerCase().includes(locationFilter.trim().toLowerCase())) {
          return false;
        }
      }
      if (dateFilter && item.date !== dateFilter) return false;
      if (query.trim()) {
        const hay = [
          item.itemName,
          item.category,
          item.publicDescription,
          item.location,
          item.referenceCode,
          ...item.visibleCharacteristics,
        ]
          .join(' ')
          .toLowerCase();

        const rawTokens = query
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length >= 2);

        if (rawTokens.length > 0) {
          const allMatched = rawTokens.every((tok) => {
            if (hay.includes(tok)) return true;
            if (tok.endsWith('es') && tok.length > 4 && hay.includes(tok.slice(0, -2))) return true;
            if (tok.endsWith('s') && tok.length > 3 && hay.includes(tok.slice(0, -1))) return true;
            return false;
          });
          if (!allMatched) return false;
        } else if (!hay.includes(query.trim().toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [reports, typeFilter, categoryFilter, locationFilter, dateFilter, query]);

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setCategoryFilter('All');
    setLocationFilter('');
    setDateFilter('');
    setSearchParams({});
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#D6C7B5]">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#B45309] mb-2">
            {mode === 'demo' ? 'Demo Registry · Sample Items Labeled' : 'Live Cloud Firestore Registry'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#3D3028]">
            Discover Lost &amp; Found Reports
          </h1>
        </div>

        <div
          role="group"
          aria-label="Filter by report type"
          className="inline-flex items-center p-1 bg-[#EDE5D8] border border-[#D6C7B5] rounded-sm self-start"
        >
          {(['all', 'lost', 'found'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-4 py-2 text-xs font-medium rounded-[2px] transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === tab
                  ? 'bg-[#B45309] text-[#FFFFFF] font-semibold'
                  : 'text-[#6B584B] hover:text-[#3D3028]'
              }`}
            >
              {tab === 'all' ? 'All Items' : `${tab} Items`}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Console */}
      <section
        aria-label="Search and filter controls"
        className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <div className="lg:col-span-2">
          <label htmlFor="discover-search" className="block text-xs font-medium text-[#6B584B] mb-1.5">
            Search Item or Reference
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#B45309] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="discover-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Camera, backpack, watch, FND-2041..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="discover-category" className="block text-xs font-medium text-[#6B584B] mb-1.5">
            Category
          </label>
          <select
            id="discover-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] focus:outline-none focus:border-[#B45309]"
          >
            <option value="All">All Categories</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="discover-location" className="block text-xs font-medium text-[#6B584B] mb-1.5">
            Location
          </label>
          <input
            id="discover-location"
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="City, airport, station..."
            className="w-full px-3 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] placeholder:text-[#6B584B]/70 focus:outline-none focus:border-[#B45309]"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="discover-date" className="block text-xs font-medium text-[#6B584B] mb-1.5">
              Date
            </label>
            <input
              id="discover-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm text-[#3D3028] focus:outline-none focus:border-[#B45309]"
            />
          </div>
          <button
            type="button"
            onClick={resetFilters}
            aria-label="Reset search filters"
            className="p-2.5 text-[#6B584B] hover:text-[#B45309] bg-[#F5F0E8] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </section>

      <p className="text-xs text-[#6B584B] mb-5 font-mono-tabular">
        Showing {filtered.length} of {reports.length} public reports (private contact info withheld)
      </p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm h-80 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm p-12 text-center">
          <h2 className="font-display text-2xl font-medium text-[#3D3028] mb-2">
            No matching reports found
          </h2>
          <p className="text-sm text-[#6B584B] mb-6 max-w-md mx-auto">
            Try clearing filters or file a new lost or found report so the AI Detective can watch
            for incoming matches.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium text-[#3D3028] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] cursor-pointer"
            >
              Clear Filters
            </button>
            <Link
              to="/report-lost"
              className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E]"
            >
              Report Lost Item
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to={`/items/${item.id}`}
              className="group bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm overflow-hidden hover:border-[#B45309] transition-colors flex flex-col"
            >
              <ItemVisual
                imageUrl={item.imageUrl}
                svgIllustrationKey={item.svgIllustrationKey}
                itemName={item.itemName}
                category={item.category}
              />
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#6B584B] mb-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`font-semibold uppercase tracking-wide ${
                      item.type === 'lost' ? 'text-[#9F2D20]' : 'text-[#2E6F40]'
                    }`}
                  >
                    {item.type}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[#3D3028]">{item.referenceCode}</span>
                  {item.isSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sample</span>
                    </>
                  )}
                </div>

                <h2 className="font-display text-2xl font-medium text-[#3D3028] group-hover:text-[#B45309] transition-colors mb-2 leading-snug">
                  {item.itemName}
                </h2>
                <p className="text-sm text-[#6B584B] line-clamp-2 leading-relaxed mb-4">
                  {item.publicDescription}
                </p>

                <div className="mt-auto pt-3 border-t border-[#D6C7B5]/60 flex items-center justify-between gap-2 text-xs text-[#6B584B]">
                  <span className="truncate">{item.location}</span>
                  <span className="font-mono-tabular shrink-0 text-[#3D3028] font-medium">
                    {item.date}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
