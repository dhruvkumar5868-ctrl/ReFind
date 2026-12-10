import type { User } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AppNotification,
  DataMode,
  PotentialMatch,
  PublicReport,
  RecoveryRecord,
  SystemCapabilities,
} from '../../shared/types/findora';
import { apiClient } from '../services/apiClient';
import {
  fetchLiveMatchesForUser,
  fetchLiveNotificationsForUser,
  fetchLivePublicReports,
  fetchLiveRecoveriesForUser,
  firebaseReady,
  markLiveNotificationRead,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
  testFirestoreConnection,
} from '../services/firebaseClient';

interface FindoraContextValue {
  mode: DataMode;
  setMode: (mode: DataMode) => void;
  user: User | null;
  authReady: boolean;
  capabilities: SystemCapabilities;
  reports: PublicReport[];
  matches: PotentialMatch[];
  notifications: AppNotification[];
  recoveries: RecoveryRecord[];
  loading: boolean;
  error: string | null;
  unreadCount: number;
  refreshAll: () => Promise<void>;
  handleGoogleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
}

const FindoraContext = createContext<FindoraContextValue | undefined>(undefined);

export function FindoraProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<DataMode>('demo');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [capabilities, setCapabilities] = useState<SystemCapabilities>({
    geminiConfigured: false,
    firebaseConfigured: firebaseReady,
    geminiModel: 'gemini-4-hydrogen',
  });
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [matches, setMatches] = useState<PotentialMatch[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [recoveries, setRecoveries] = useState<RecoveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeToAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    apiClient
      .health()
      .then((res) => setCapabilities(res.capabilities))
      .catch(() => {});
    return unsub;
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'demo') {
        const [repRes, matchRes, notifRes, recRes] = await Promise.all([
          apiClient.listReports(),
          apiClient.listMatches(),
          apiClient.listNotifications(),
          apiClient.listRecoveries(),
        ]);
        setReports(repRes.reports);
        setMatches(matchRes.matches);
        setNotifications(notifRes.notifications);
        setRecoveries(recRes.records);
      } else {
        if (!firebaseReady) {
          throw new Error('Firebase configuration is missing. Switch to Demo Mode or configure Firebase.');
        }
        const liveReports = await fetchLivePublicReports();
        setReports(liveReports);
        if (user) {
          const [liveMatches, liveNotifs, liveRecs] = await Promise.all([
            fetchLiveMatchesForUser(user.uid),
            fetchLiveNotificationsForUser(user.uid),
            fetchLiveRecoveriesForUser(user.uid),
          ]);
          const enrichedMatches = liveMatches.map((m) => ({
            ...m,
            lostReport: liveReports.find((r) => r.id === m.lostReportId),
            foundReport: liveReports.find((r) => r.id === m.foundReportId),
          }));
          setMatches(enrichedMatches);
          setNotifications(liveNotifs);
          setRecoveries(liveRecs);
        } else {
          setMatches([]);
          setNotifications([]);
          setRecoveries([]);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load FINDORA records.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [mode, user]);

  useEffect(() => {
    if (!authReady) return;
    void refreshAll();
  }, [authReady, refreshAll]);

  const handleGoogleSignIn = useCallback(async () => {
    setError(null);
    await signInWithGoogle();
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        await apiClient.markNotificationRead(id);
      } else {
        await markLiveNotificationRead(id);
      }
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [mode]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <FindoraContext.Provider
      value={{
        mode,
        setMode,
        user,
        authReady,
        capabilities,
        reports,
        matches,
        notifications,
        recoveries,
        loading,
        error,
        unreadCount,
        refreshAll,
        handleGoogleSignIn,
        handleSignOut,
        markNotificationRead,
      }}
    >
      {children}
    </FindoraContext.Provider>
  );
}

export function useFindora(): FindoraContextValue {
  const ctx = useContext(FindoraContext);
  if (!ctx) {
    throw new Error('useFindora must be used inside FindoraProvider');
  }
  return ctx;
}
