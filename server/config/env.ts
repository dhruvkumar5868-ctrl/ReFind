import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import type { SystemCapabilities } from '../../shared/types/findora';

dotenv.config();

export const PORT = Number(process.env.PORT || 3000);
export const GEMINI_MODEL = 'gemini-4-hydrogen';

export function getGeminiApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return undefined;
  }
  return key;
}

export function isFirebaseConfigured(): boolean {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return false;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as { projectId?: string; firestoreDatabaseId?: string };
    return Boolean(
      parsed.projectId &&
      parsed.projectId !== 'remixed-project-id' &&
      parsed.firestoreDatabaseId &&
      parsed.firestoreDatabaseId !== 'remixed-firestore-database-id'
    );
  } catch {
    return false;
  }
}

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (process.env.APP_URL) {
    origins.add(process.env.APP_URL.trim().replace(/\/$/, ''));
  }
  if (process.env.ALLOWED_ORIGINS) {
    for (const o of process.env.ALLOWED_ORIGINS.split(',')) {
      const cleaned = o.trim().replace(/\/$/, '');
      if (cleaned) origins.add(cleaned);
    }
  }
  return Array.from(origins);
}

export function getSystemCapabilities(): SystemCapabilities {
  return {
    geminiConfigured: Boolean(getGeminiApiKey()),
    firebaseConfigured: isFirebaseConfigured(),
    geminiModel: GEMINI_MODEL,
  };
}
