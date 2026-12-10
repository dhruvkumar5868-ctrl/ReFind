# FINDORA — Lost Today. Found Tomorrow.

FINDORA is an AI-powered Lost & Found recovery platform that connects lost-item reports with found-item reports using multimodal visual analysis, explainable correspondence scoring, private ownership verification, and human-confirmed recovery workflows.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide icons.
- **Backend (`server/`, `server.ts`)**: Node.js, Express, TypeScript, Zod validation, Multer image validation, CORS, and rate limiting.
- **Shared Contracts (`shared/types/findora.ts`)**: End-to-end TypeScript types shared between client and server.
- **AI Detective Engine (`server/agents/`)**:
  - **Agent A (`visionAgent.ts`)**: Multimodal Gemini analysis (`@google/genai`, `gemini-4-hydrogen`) returning structured JSON without fabricating unseen details.
  - **Agent B (`matchingAgent.ts`)**: Explainable weighted matching baseline (40% Visual, 30% Description, 20% Location, 10% Date) with configurable weights and ownership disclaimers.
  - **Agent C (`verificationAgent.ts`)**: Generates private ownership questions from withheld clues and evaluates answers for manual review without revealing secrets.
  - **Agent D (`recoveryAgent.ts`)**: Creates notifications and tracks the 5-stage recovery pipeline (`Match detected` → `Owner verification pending` → `Verification completed` → `Recovery arranged` → `Successfully returned`), requiring human confirmation before marking items returned.
- **Database & Auth**: Firebase Firestore (`firebase-blueprint.json` + hardened `firestore.rules` with split public/private subcollections) and Google Sign-In.

---

## Demo Mode vs. Live Mode

- **Demo Mode**: Pre-seeded with 10 labeled sample reports, 2 sample potential matches, verification session, notifications, and recovery timeline. When `GEMINI_API_KEY` is absent, deterministic baseline evaluators run and explicitly label outputs as `Demo Baseline` (never impersonating live Gemini AI).
- **Live Mode**: Uses Firebase Auth + Cloud Firestore (`/reports`, `/reports/{id}/private/details`, `/matches`, `/verification_sessions`, `/notifications`, `/recovery_records`) and server-side Gemini API calls. If credentials are missing, Live Mode shows an informative setup/sign-in notice instead of silently substituting fake results.

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` (or AI Studio Secrets) for live Gemini AI analysis and assistant chat.
3. Start the full-stack development server (Express API + Vite SPA on port `3000`):
   ```bash
   npm run dev
   ```
4. Run automated unit and API tests:
   ```bash
   npm test
   ```
5. Validate TypeScript compilation, production build, and Firestore security rules:
   ```bash
   npm run lint
   npm run lint:rules
   npm run build
   ```

---

## Configuring Firebase & Gemini

- **Gemini API**: Configure `GEMINI_API_KEY` on the backend server only (never expose it in frontend `VITE_*` variables).
- **Firebase**: `firebase-applet-config.json` configures the Firebase project, Auth, Storage, and Firestore database ID (`firestoreDatabaseId`). Deploy security rules using Firebase CLI or AI Studio deployment:
  ```bash
  firebase deploy --only firestore:rules
  ```

---

## Deploying to Google Cloud Run (Backend + Production App)

1. Authenticate and select your Google Cloud project:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_GCP_PROJECT_ID
   ```
2. Build and deploy using the included `Dockerfile`:
   ```bash
   gcloud run deploy findora-app \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars "NODE_ENV=production,APP_URL=https://YOUR_CLOUD_RUN_URL" \
     --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest"
   ```
3. (Optional) To host the static frontend separately on Vercel, set `vercel.json` rewrites and configure `ALLOWED_ORIGINS` on Cloud Run to include your Vercel domain.
