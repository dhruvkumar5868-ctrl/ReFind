import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AppNotification,
  PotentialMatch,
  PublicReport,
  RecoveryRecord,
} from '../../shared/types/findora';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const isPlaceholderConfig =
  !firebaseConfig.projectId ||
  firebaseConfig.projectId === 'remixed-project-id' ||
  !firebaseConfig.firestoreDatabaseId ||
  firebaseConfig.firestoreDatabaseId === 'remixed-firestore-database-id';

const app = !isPlaceholderConfig ? initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;
export const db = app
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : null;
export const storage = app ? getStorage(app) : null;
export const firebaseReady = Boolean(app && db && auth);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Check firebase-applet-config.json.');
    }
    return false;
  }
}

export function subscribeToAuth(
  callback: (user: User | null) => void
): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function uploadImageToFirebaseStorage(file: File, userId: string): Promise<string> {
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `reports/${userId}/${Date.now()}_${cleanName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function fetchLivePublicReports(): Promise<PublicReport[]> {
  if (!db) return [];
  const path = 'reports';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['open', 'matched', 'verifying', 'recovered']),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        referenceCode: `FND-${String(d.id).slice(-4).toUpperCase()}`,
        type: data.type,
        itemName: data.itemName,
        category: data.category,
        publicDescription: data.publicDescription,
        visibleCharacteristics: Array.isArray(data.visibleCharacteristics)
          ? data.visibleCharacteristics
          : [],
        imageUrl: data.imageUrl || '',
        date: data.date,
        location: data.location,
        reporterDisplayName: data.reporterDisplayName,
        status: data.status,
        ownerUid: data.ownerUid,
        isSample: false,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      } as PublicReport;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLiveReportInFirestore(params: {
  id: string;
  type: 'lost' | 'found';
  itemName: string;
  category: string;
  publicDescription: string;
  visibleCharacteristics: string[];
  imageUrl: string;
  date: string;
  location: string;
  reporterDisplayName: string;
  privateContact: string;
  hiddenIdentifyingDetails: string;
  ownerUid: string;
}): Promise<PublicReport> {
  if (!db || !auth?.currentUser) {
    throw new Error('Google sign-in is required to submit a Live Mode report.');
  }

  const batch = writeBatch(db);
  const reportRef = doc(db, 'reports', params.id);
  const privateRef = doc(db, 'reports', params.id, 'private', 'details');

  batch.set(reportRef, {
    id: params.id,
    type: params.type,
    itemName: params.itemName,
    category: params.category,
    publicDescription: params.publicDescription,
    visibleCharacteristics: params.visibleCharacteristics.slice(0, 10),
    imageUrl: params.imageUrl.startsWith('data:') ? '' : params.imageUrl,
    date: params.date,
    location: params.location,
    reporterDisplayName: params.reporterDisplayName,
    status: 'open',
    ownerUid: params.ownerUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(privateRef, {
    reportId: params.id,
    ownerUid: params.ownerUid,
    privateContact: params.privateContact,
    hiddenIdentifyingDetails: params.hiddenIdentifyingDetails,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${params.id}`);
  }

  const now = new Date().toISOString();
  return {
    id: params.id,
    referenceCode: `FND-${params.id.slice(-4).toUpperCase()}`,
    type: params.type,
    itemName: params.itemName,
    category: params.category,
    publicDescription: params.publicDescription,
    visibleCharacteristics: params.visibleCharacteristics.slice(0, 10),
    imageUrl: params.imageUrl,
    date: params.date,
    location: params.location,
    reporterDisplayName: params.reporterDisplayName,
    status: 'open',
    ownerUid: params.ownerUid,
    isSample: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function fetchLiveMatchesForUser(uid: string): Promise<PotentialMatch[]> {
  if (!db) return [];
  const path = 'matches';
  try {
    const q = query(
      collection(db, path),
      where('participantUids', 'array-contains', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        lostReportId: data.lostReportId,
        foundReportId: data.foundReportId,
        participantUids: data.participantUids,
        overallScore: data.overallScore,
        breakdown: {
          visualScore: data.overallScore,
          descriptionScore: data.overallScore,
          locationScore: data.overallScore,
          dateScore: data.overallScore,
          weights: { visual: 0.4, description: 0.3, location: 0.2, date: 0.1 },
        },
        confidenceLevel: data.confidenceLevel,
        matchingCharacteristics: data.matchingCharacteristics || [],
        differences: data.differences || [],
        explanation: data.explanation,
        analysisSource: 'gemini-live',
        ownershipDisclaimer:
          'This correspondence score is an investigative signal based on public traits only and does not verify ownership.',
        status: data.status,
        isSample: false,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      } as PotentialMatch;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLiveMatchToFirestore(match: PotentialMatch): Promise<void> {
  if (!db) return;
  const path = `matches/${match.id}`;
  try {
    await setDoc(doc(db, 'matches', match.id), {
      id: match.id,
      lostReportId: match.lostReportId,
      foundReportId: match.foundReportId,
      participantUids: match.participantUids,
      overallScore: match.overallScore,
      confidenceLevel: match.confidenceLevel,
      matchingCharacteristics: match.matchingCharacteristics.slice(0, 15),
      differences: match.differences.slice(0, 15),
      explanation: match.explanation,
      status: match.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchLiveNotificationsForUser(uid: string): Promise<AppNotification[]> {
  if (!db) return [];
  const path = 'notifications';
  try {
    const q = query(
      collection(db, path),
      where('recipientUid', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        recipientUid: data.recipientUid,
        type: data.type,
        title: data.title,
        message: data.message,
        matchId: data.matchId,
        read: Boolean(data.read),
        isSample: false,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      } as AppNotification;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markLiveNotificationRead(notificationId: string): Promise<void> {
  if (!db) return;
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchLiveRecoveriesForUser(uid: string): Promise<RecoveryRecord[]> {
  if (!db) return [];
  const path = 'recovery_records';
  try {
    const q = query(
      collection(db, path),
      where('claimantUid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        matchId: data.matchId,
        lostReportId: '',
        foundReportId: '',
        claimantUid: data.claimantUid,
        finderUid: data.finderUid,
        status: data.status,
        handoffNotes: data.handoffNotes || '',
        claimantConfirmed: Boolean(data.claimantConfirmed),
        finderConfirmed: Boolean(data.finderConfirmed),
        timeline: [],
        isSample: false,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      } as RecoveryRecord;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
