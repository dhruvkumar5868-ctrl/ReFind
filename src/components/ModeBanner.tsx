import { Bell, Check, LogIn, LogOut, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFindora } from '../context/FindoraContext';

export function ModeBanner() {
  const {
    mode,
    setMode,
    user,
    capabilities,
    notifications,
    unreadCount,
    handleGoogleSignIn,
    handleSignOut,
    markNotificationRead,
    error,
  } = useFindora();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <div className="bg-[#EDE5D8] border-b border-[#D6C7B5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4 text-xs">
        <div className="flex items-center gap-3 min-w-0">
          {/* Interactive mode selector */}
          <div
            role="group"
            aria-label="Workspace data mode"
            className="inline-flex items-center p-0.5 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm shrink-0"
          >
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'demo'
                  ? 'bg-[#B45309] text-[#FFFFFF] font-semibold'
                  : 'text-[#6B584B] hover:text-[#3D3028]'
              }`}
            >
              Demo Mode
            </button>
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'live'
                  ? 'bg-[#2E6F40] text-[#FFFFFF] font-semibold'
                  : 'text-[#6B584B] hover:text-[#3D3028]'
              }`}
            >
              Live Mode
            </button>
          </div>

          <span className="hidden md:inline text-[#6B584B] truncate">
            {mode === 'demo'
              ? capabilities.geminiConfigured
                ? 'Sample registry · Live Gemini enabled for new analyses'
                : 'Sample registry · Deterministic demo baseline active'
              : capabilities.firebaseConfigured
                ? capabilities.geminiConfigured
                  ? 'Connected to Cloud Firestore & Gemini AI'
                  : 'Firestore active · Configure GEMINI_API_KEY on server for Live AI'
                : 'Firebase credentials required for Live Mode'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {mode === 'live' && (
            <>
              {user ? (
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="hidden sm:inline text-[#3D3028] font-medium truncate max-w-[180px]">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#3D3028] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] bg-[#B45309] rounded-sm hover:bg-[#92400E] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Sign in</span>
                  <span className="hidden sm:inline">Sign in with Google</span>
                </button>
              )}
            </>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-label={`Notifications, ${unreadCount} unread`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3D3028] bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm hover:border-[#B45309] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-[#B45309]" />
              <span>Notifications</span>
              <span className="font-mono-tabular text-[#B45309] font-semibold">
                ({unreadCount})
              </span>
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="Notification center"
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFFFF] border border-[#D6C7B5] rounded-sm shadow-sm z-40 overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#D6C7B5] bg-[#F5F0E8]">
                  <span className="text-xs font-semibold text-[#3D3028]">
                    Recovery &amp; Match Updates
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="p-1 text-[#6B584B] hover:text-[#3D3028]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#D6C7B5]/60">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-[#6B584B]">
                      {mode === 'live' && !user
                        ? 'Sign in with Google to view live match and recovery notifications.'
                        : 'No notifications yet.'}
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-4 text-xs ${n.read ? 'bg-[#FFFFFF]' : 'bg-[#F5F0E8]'}`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="font-semibold text-[#3D3028]">{n.title}</span>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => void markNotificationRead(n.id)}
                              aria-label={`Mark "${n.title}" as read`}
                              className="text-[#B45309] font-medium hover:text-[#92400E] hover:underline shrink-0 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              Read
                            </button>
                          )}
                        </div>
                        <p className="text-[#6B584B] leading-relaxed mb-2">{n.message}</p>
                        <div className="flex items-center justify-between text-[11px] text-[#6B584B]">
                          <span className="font-mono-tabular">
                            {n.type.replace(/_/g, ' ')}
                            {n.isSample ? ' · Sample' : ''}
                          </span>
                          <Link
                            to={`/matches?focus=${encodeURIComponent(n.matchId)}`}
                            onClick={() => setNotifOpen(false)}
                            className="font-semibold text-[#B45309] hover:text-[#92400E] hover:underline"
                          >
                            Inspect Match
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-[#FDF2F2] border-t border-[#9F2D20]/25 px-6 py-2 text-xs text-[#9F2D20] max-w-7xl mx-auto"
        >
          {error}
        </div>
      )}
    </div>
  );
}
