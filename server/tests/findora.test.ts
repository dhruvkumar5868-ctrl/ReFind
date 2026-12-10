import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import type { InternalReport, PublicReport } from '../../shared/types/findora';
import { createApp } from '../app';
import { transitionRecoveryStatus, createInitialRecoveryRecord } from '../agents/recoveryAgent';
import { demoStore } from '../services/demoStore';
import {
  classifyConfidence,
  evaluateDeterministicMatch,
  evaluateVerificationAnswersBaseline,
  normalizeWeights,
  searchAndFilterReports,
} from '../utils/matchingEngine';
import { toPublicReport } from '../utils/validation';

const sampleLost: PublicReport = {
  id: 'lost_1',
  referenceCode: 'FND-1001',
  type: 'lost',
  itemName: 'Silver Rangefinder Camera',
  category: 'Cameras & Optics',
  publicDescription: 'Silver 35mm rangefinder camera with green strap lost at SFO Terminal 2.',
  visibleCharacteristics: ['Silver body', 'Green strap', '50mm lens'],
  imageUrl: '',
  date: '2026-12-07',
  location: 'San Francisco Airport, Terminal 2',
  reporterDisplayName: 'Clara V.',
  status: 'open',
  ownerUid: 'uid_clara',
  createdAt: '2026-12-07T10:00:00.000Z',
  updatedAt: '2026-12-07T10:00:00.000Z',
};

const sampleFound: PublicReport = {
  id: 'found_1',
  referenceCode: 'FND-1002',
  type: 'found',
  itemName: 'Silver Film Camera with Green Strap',
  category: 'Cameras & Optics',
  publicDescription: 'Found silver rangefinder camera with green strap near Gate D4 SFO Terminal 2.',
  visibleCharacteristics: ['Silver body', 'Green strap', '50mm lens'],
  imageUrl: '',
  date: '2026-12-07',
  location: 'SFO Terminal 2, Gate D4',
  reporterDisplayName: 'Marcus H.',
  status: 'open',
  ownerUid: 'uid_marcus',
  createdAt: '2026-12-07T14:00:00.000Z',
  updatedAt: '2026-12-07T14:00:00.000Z',
};

test('normalizeWeights normalizes custom weights to sum to 1', () => {
  const weights = normalizeWeights({ visual: 4, description: 3, location: 2, date: 1 });
  assert.equal(weights.visual, 0.4);
  assert.equal(weights.description, 0.3);
  assert.equal(weights.location, 0.2);
  assert.equal(weights.date, 0.1);
});

test('evaluateDeterministicMatch computes high correspondence for aligned items', () => {
  const result = evaluateDeterministicMatch(sampleLost, sampleFound);
  assert.ok(result.overallScore >= 70, `Expected >=70, got ${result.overallScore}`);
  assert.equal(result.confidenceLevel, 'high');
  assert.ok(result.matchingCharacteristics.length > 0);
  assert.match(result.explanation, /Weighted correspondence score/);
});

test('classifyConfidence categorizes high, medium, and low correctly', () => {
  assert.equal(classifyConfidence(85), 'high');
  assert.equal(classifyConfidence(55), 'medium');
  assert.equal(classifyConfidence(25), 'low');
});

test('toPublicReport strips privateContact and hiddenIdentifyingDetails', () => {
  const internal: InternalReport = {
    ...sampleLost,
    privateContact: 'clara@secret.example',
    hiddenIdentifyingDetails: 'Engraved initials C.M.V. inside baseplate',
  };
  const pub = toPublicReport(internal) as unknown as Record<string, unknown>;
  assert.equal(pub.privateContact, undefined);
  assert.equal(pub.hiddenIdentifyingDetails, undefined);
  assert.equal(pub.itemName, 'Silver Rangefinder Camera');
});

test('evaluateVerificationAnswersBaseline scores matching private clues higher than wrong answers', () => {
  const secret = 'Engraved initials CMV inside baseplate and Kodak Portra film';
  const good = evaluateVerificationAnswersBaseline(secret, [
    'It has engraved initials CMV inside the baseplate with Kodak Portra film.',
  ]);
  const bad = evaluateVerificationAnswersBaseline(secret, ['Black plastic strap and digital card']);
  assert.ok(good.score > bad.score);
  assert.ok(good.score >= 60);
});

test('searchAndFilterReports filters by type, category, location, and query', () => {
  const list = [sampleLost, sampleFound];
  assert.equal(searchAndFilterReports(list, { type: 'lost' }).length, 1);
  assert.equal(searchAndFilterReports(list, { query: 'Gate D4' }).length, 1);
  assert.equal(searchAndFilterReports(list, { category: 'Electronics' }).length, 0);
});

test('RecoveryAgent requires both claimant and finder confirmation before marking successfully_returned', () => {
  const match = demoStore.listMatches()[0];
  let record = createInitialRecoveryRecord(match);
  record = transitionRecoveryStatus({
    record,
    nextStatus: 'successfully_returned',
    note: 'Claimant confirmed',
    actor: 'Claimant',
    claimantConfirmed: true,
    finderConfirmed: false,
  });
  assert.equal(record.status, 'recovery_arranged');

  record = transitionRecoveryStatus({
    record,
    nextStatus: 'successfully_returned',
    note: 'Finder confirmed',
    actor: 'Finder',
    finderConfirmed: true,
  });
  assert.equal(record.status, 'successfully_returned');
});

test('Express API endpoints enforce validation, protect PII, and support end-to-end flows', async () => {
  demoStore.reset();
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string };
    assert.equal(healthJson.status, 'ok');

    // 2. Public reports strip PII
    const reportsRes = await fetch(`${baseUrl}/api/reports`);
    assert.equal(reportsRes.status, 200);
    const reportsJson = (await reportsRes.json()) as { reports: Array<Record<string, unknown>> };
    assert.ok(reportsJson.reports.length >= 8);
    for (const r of reportsJson.reports) {
      assert.equal(r.privateContact, undefined);
      assert.equal(r.hiddenIdentifyingDetails, undefined);
    }

    // 3. Invalid report payload rejected with 400
    const badRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'lost', itemName: 'A' }),
    });
    assert.equal(badRes.status, 400);

    // 4. Create valid lost report and verify it appears cleanly without leaking PII
    const createRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'lost',
        itemName: 'Matte Titanium Fountain Pen',
        category: 'Personal Accessories',
        publicDescription: 'Brushed titanium fountain pen lost at Kyoto Station café.',
        visibleCharacteristics: ['Matte titanium', 'Fine nib'],
        imageUrl: '',
        date: '2026-12-09',
        location: 'Kyoto Station, Japan',
        reporterDisplayName: 'Sora K.',
        privateContact: 'sora@example.invalid',
        hiddenIdentifyingDetails: 'Blue ink cartridge and tiny scratch near clip',
        mode: 'demo',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdJson = (await createRes.json()) as { report: Record<string, unknown> };
    assert.equal(createdJson.report.itemName, 'Matte Titanium Fountain Pen');
    assert.equal(createdJson.report.privateContact, undefined);

    // 5. Verification -> Submit -> Review -> Recovery confirmation flow
    const verCreate = await fetch(`${baseUrl}/api/verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId: 'match_demo_camera', mode: 'demo' }),
    });
    assert.equal(verCreate.status, 201);
    const verJson = (await verCreate.json()) as { session: { id: string; questions: unknown[] } };
    assert.ok(verJson.session.questions.length >= 2);

    const verSubmit = await fetch(`${baseUrl}/api/verification/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: verJson.session.id,
        answers: ['Engraved initials C.M.V. inside baseplate, loaded with Kodak Portra 400 frame 24.', 'Leatherette pouch', 'Morning around 9am'],
        mode: 'demo',
      }),
    });
    assert.equal(verSubmit.status, 200);
    const verSubJson = (await verSubmit.json()) as { session: { status: string; score: number } };
    assert.equal(verSubJson.session.status, 'under_review');
    assert.ok(verSubJson.session.score >= 50);

    const verReview = await fetch(`${baseUrl}/api/verification/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: verJson.session.id, decision: 'approved' }),
    });
    assert.equal(verReview.status, 200);

    // 6. Assistant chat grounded response (including "Show me cameras" regression check)
    const chatRes = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Show me cameras',
        history: [],
        mode: 'demo',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatJson = (await chatRes.json()) as { reply: string; referencedReportIds: string[] };
    assert.ok(chatJson.reply.length > 10);
    assert.ok(
      chatJson.referencedReportIds.includes('rep_lost_camera') &&
        chatJson.referencedReportIds.includes('rep_found_camera'),
      `Expected camera report IDs, got ${JSON.stringify(chatJson.referencedReportIds)}`
    );

    // 7. Reject disallowed file upload MIME type
    const form = new FormData();
    form.append('image', new Blob(['hello'], { type: 'text/plain' }), 'test.txt');
    const uploadRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      body: form,
    });
    assert.equal(uploadRes.status, 400);
  } finally {
    server.close();
  }
});
