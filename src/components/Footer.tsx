import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#D6C7B5] bg-[#EDE5D8] mt-20">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <Link to="/" className="font-display text-2xl font-semibold tracking-[0.06em] text-[#3D3028]">
            FINDORA
          </Link>
          <p className="text-sm text-[#6B584B] mt-3 max-w-md leading-relaxed">
            Lost Today. Found Tomorrow. A privacy-first recovery platform connecting lost and
            found reports with explainable visual correspondence and private ownership challenges.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-[#3D3028] mb-3">
            Platform
          </h3>
          <ul className="space-y-2 text-sm text-[#6B584B]">
            <li>
              <Link to="/discover" className="hover:text-[#B45309] transition-colors">
                Discover Reports
              </Link>
            </li>
            <li>
              <Link to="/report-lost" className="hover:text-[#B45309] transition-colors">
                Report Lost Item
              </Link>
            </li>
            <li>
              <Link to="/report-found" className="hover:text-[#B45309] transition-colors">
                Report Found Item
              </Link>
            </li>
            <li>
              <Link to="/matches" className="hover:text-[#B45309] transition-colors">
                AI Match Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-[#3D3028] mb-3">
            Privacy &amp; Architecture
          </h3>
          <ul className="space-y-2 text-sm text-[#6B584B]">
            <li>Private contacts isolated from public discovery</li>
            <li>Hidden clues protected by ownership verification</li>
            <li>Human confirmation required before return</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#D6C7B5] py-5 px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B584B]">
        <span>© {new Date().getFullYear()} FINDORA Recovery Network</span>
        <span>Demo records are clearly labeled · Live Mode persists to Cloud Firestore</span>
      </div>
    </footer>
  );
}
