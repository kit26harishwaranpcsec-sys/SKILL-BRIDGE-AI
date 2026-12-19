# SkillBridge AI Security Specification

## 1. Data Invariants
- Every user document and subcollection document under `/users/{userId}` MUST belong strictly to `request.auth.uid == userId`.
- Document `ownerId` MUST match both the path wildcard `userId` and `request.auth.uid`, and is immutable on update.
- `createdAt` is immutable on update and MUST equal `request.time` on creation.
- `updatedAt` MUST equal `request.time` on both creation and update.
- No unauthenticated user may read, list, create, update, or delete any document.
- No user may read or list another user's profile (email/PII isolation), skills, projects, study plans, analyses, or interview sessions.
- All document IDs (`userId`, `skillId`, `projectId`, `planId`, `analysisId`, `interviewId`) MUST satisfy `^[a-zA-Z0-9_-]+$` and length `<= 128`.
- All strings and arrays have explicit upper bounds to prevent denial-of-wallet exhaustion.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Unauthenticated profile read**: `GET /users/userA` with no auth token.
2. **Cross-user profile read (PII leak)**: `GET /users/userA` authenticated as `userB`.
3. **Identity spoofing on create**: `POST /users/userB/skills/s1` with `{ ownerId: "userA", ... }` authenticated as `userB`.
4. **Cross-user subcollection write**: `POST /users/userA/projects/p1` authenticated as `userB`.
5. **Shadow field injection on profile create**: `{ ownerId: uid, ..., isAdmin: true }`.
6. **Immutable field tampering on skill update**: updating `ownerId` or `createdAt` on `/users/uid/skills/s1`.
7. **Forged client timestamp**: `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
8. **Invalid enum / level poisoning**: Skill `level: 99` or `cat: "Admin"`.
9. **Oversized string poisoning**: Skill `desc` exceeding 400 chars or Project `desc` exceeding 1500 chars.
10. **Oversized array poisoning**: User `certs` array with 51+ entries or Project `skills` with 21+ entries.
11. **ID poisoning**: Creating `/users/uid/skills/bad$id with spaces` or > 128 chars.
12. **Blanket list scraping**: `LIST /users/userA/skills` authenticated as `userB`.

## 3. Red Team Audit Summary
- **Global Safety Net**: Catch-all `match /{document=**} { allow read, write: if false; }` placed first.
- **Validation Blueprints**: Every `create` and `update` wraps validation with `isValidUserProfile`, `isValidSkill`, `isValidProject`, `isValidStudyPlan`, `isValidAnalysis`, `isValidInterview`.
- **Action-Based Updates**: Every `allow update` explicitly enforces `affectedKeys().hasOnly(...)` and immutability of `ownerId` and `createdAt`.
- **Secure List Queries**: Every `allow list` validates `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
- **PII Note**: Email/password signups require immediate dashboard access upon registration while verification emails are dispatched via `sendEmailVerification`; rules isolate all PII strictly to `isOwner(userId)`. Review and consider requiring `request.auth.token.email_verified == true` before launching publicly to untrusted audiences.
