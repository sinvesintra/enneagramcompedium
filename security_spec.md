# Security Specification — Enneagram Index

## 1. Data Invariants
1. **Owner Supremacy**: Only the verified owner account (`charolettegastrell@gmail.com` with `email_verified == true`) can create or revoke `/admins/{userId}` grants and `/adminInvites/{emailHash}` pre-approvals, and only the owner can list or read all `/users/{userId}` directory records.
2. **No Self-Role Escalation**: Authenticated users signing in via Google OAuth may create and update only their own `/users/{userId}` profile. No role/admin/permission fields are permitted on `/users/{userId}`.
3. **PII Isolation**: User emails reside exclusively in `/users/{userId}`, `/admins/{userId}`, and `/adminInvites/{emailHash}`. Reads are strictly limited to the matching user or the app owner.
4. **Editor-Only Mutations on Entries**: Only the app owner (`isSuperAdmin()`) or verified users with `/admins/{uid}` or `/adminInvites/{sha256(email)}` may create, update, or delete `/entries/{entryId}`.
5. **Published Read Boundary on Entries**: Any visitor may `get` or `list` `/entries/{entryId}` only where `resource.data.visibility == 'published'`, unless they are a verified editor (`isEditor()`), who may also view drafts.
6. **Public Pending Submissions**: Any visitor may create a `/submissions/{submissionId}` document strictly validated with `status == 'pending'` and server timestamp `request.time`. Only verified editors may read, list, update status, or delete submissions.
7. **Strict Schema & Bounds**: Every string has explicit `.size()` checks matching `firebase-blueprint.json` verbatim. Document IDs match `^[a-zA-Z0-9_\-]+$` (and 64-char lowercase hex for `emailHash`).
8. **Immutable Audit Fields & Server Timestamps**: `createdAt`, `createdBy`, `uid`, `emailHash`, `grantedAt`, `grantedBy`, and `addedBy` are strictly protected and validated against `request.time`.
