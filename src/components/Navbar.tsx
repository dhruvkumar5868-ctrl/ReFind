import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleHowItWorks = () => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/#how-it-works');
      return;
    }
    const el = document.getElementById('how-it-works');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-1 border-b ${
      location.pathname === path
        ? 'text-[#B45309] border-[#B45309]'
        : 'text-[#6B584B] border-transparent hover:text-[#3D3028] hover:border-[#D6C7B5]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#F5F0E8] border-b border-[#D6C7B5]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-2xl font-semibold tracking-[0.06em] text-[#3D3028] whitespace-nowrap shrink-0"
        >
          FINDORA
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          <Link to="/discover" className={navLinkClass('/discover')}>
            Discover
          </Link>
          <button
            type="button"
            onClick={handleHowItWorks}
            className="text-sm font-medium text-[#6B584B] hover:text-[#3D3028] transition-colors whitespace-nowrap shrink-0 pb-1 border-b border-transparent hover:border-[#D6C7B5] cursor-pointer"
          >
            How It Works
          </button>
          <Link to="/report-lost" className={navLinkClass('/report-lost')}>
            Report Lost
          </Link>
          <Link to="/report-found" className={navLinkClass('/report-found')}>
            Report Found
          </Link>
          <Link to="/matches" className={navLinkClass('/matches')}>
            AI Matches
          </Link>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/matches"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] transition-colors whitespace-nowrap shrink-0"
          >
            Explore Demo
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2.5 text-[#3D3028] rounded-sm border border-[#D6C7B5] bg-[#FFFFFF] min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#FFFFFF] border-b border-[#D6C7B5] px-6 py-4 flex flex-col gap-1"
        >
          <Link
            to="/discover"
            onClick={() => setMobileOpen(false)}
            className="py-3 text-sm font-medium text-[#3D3028] border-b border-[#D6C7B5]/50"
          >
            Discover
          </Link>
          <button
            type="button"
            onClick={handleHowItWorks}
            className="py-3 text-left text-sm font-medium text-[#3D3028] border-b border-[#D6C7B5]/50"
          >
            How It Works
          </button>
          <Link
            to="/report-lost"
            onClick={() => setMobileOpen(false)}
            className="py-3 text-sm font-medium text-[#3D3028] border-b border-[#D6C7B5]/50"
          >
            Report Lost
          </Link>
          <Link
            to="/report-found"
            onClick={() => setMobileOpen(false)}
            className="py-3 text-sm font-medium text-[#3D3028] border-b border-[#D6C7B5]/50"
          >
            Report Found
          </Link>
          <Link
            to="/matches"
            onClick={() => setMobileOpen(false)}
            className="py-3 text-sm font-semibold text-[#B45309]"
          >
            AI Matches &amp; Explore Demo
          </Link>
        </nav>
      )}
    </header>
  );
}
