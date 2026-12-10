# FINDORA Firestore Security Specification

## 1. Data Invariants
1. Public discovery documents (`/reports/{reportId}`) MUST NEVER contain PII (`privateContact`) or withheld verification secrets (`hiddenIdentifyingDetails`).
2. Private details (`/reports/{reportId}/private/details`) MUST only be readable and writable by the report owner (`reports/{reportId}.ownerUid == request.auth.uid`) or a verified admin.
3. Matches (`/matches/{matchId}`), verification sessions (`/verification_sessions/{sessionId}`), and recovery records (`/recovery_records/{recordId}`) MUST enforce `participantUids` / `claimantUid` / `finderUid` membership on every `get`, `list`, and `update`.
4. Terminal states (`status == 'returned'` on matches, `status == 'approved'` on verification sessions, `status == 'successfully_returned'` on recovery records) are immutable to non-admin users.
5. All `createdAt` and `updatedAt` timestamps MUST equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Report Create**: `{ ...validReport, isAdminVerified: true }` -> Blocked by `hasOnly(...)`.
2. **PII Leak Attempt on Public Report**: `{ ...validReport, privateContact: "+1-555-0100" }` -> Blocked by `hasOnly(...)`.
3. **Owner UID Spoofing**: `{ ...validReport, ownerUid: "other-user-uid" }` -> Blocked by `data.ownerUid == request.auth.uid`.
4. **Non-Owner Reading Private Details**: User B calls `get(/reports/rep_1/private/details)` -> Blocked by Master Gate `get(.../reports/rep_1).data.ownerUid == request.auth.uid`.
5. **Client-Spoofed Timestamp**: `{ ...validReport, createdAt: "2020-01-01T00:00:00Z" }` -> Blocked by `incoming().createdAt == request.time`.
6. **ID Poisoning Attack**: Writing to `/reports/${"a".repeat(200)}` or `/reports/bad$id` -> Blocked by `isValidId(reportId)`.
7. **Unbounded Array Resource Exhaustion**: `{ ...validReport, visibleCharacteristics: [20 items] }` -> Blocked by `.size() <= 10`.
8. **Orphaned Match Creation**: Creating a match with non-existent `lostReportId` -> Blocked by `exists(...)`.
9. **Blanket List Scraping on Matches**: User C queries `/matches` without being in `participantUids` -> Blocked by `request.auth.uid in resource.data.participantUids`.
10. **Terminal State Tampering**: User updates `/recovery_records/rec_1` after `status == 'successfully_returned'` -> Blocked by terminal state lock.
11. **Unverified Email Write**: Authenticated user with `email_verified == false` attempts write -> Blocked by `request.auth.token.email_verified == true`.
12. **Immortal Field Mutation**: Owner attempts to change `ownerUid` or `createdAt` during report update -> Blocked by immutability check.
