# WriteCraft AI Security Specification

## 1. Data Invariants
1. Every document in `documents`, `folders`, `conversations`, and `generations` must carry an `ownerId` strictly equal to `request.auth.uid`, which is immutable after creation.
2. User profiles in `users/{userId}` may only be read, created, updated, or deleted by `userId == request.auth.uid`; list queries on `/users` are denied to prevent PII enumeration.
3. Messages in `conversations/{convId}/messages/{messageId}` must satisfy the parent conversation ownership check (`get(.../conversations/$(convId)).data.ownerId == request.auth.uid`) and match `ownerId == request.auth.uid`.
4. All writes require verified authentication (`request.auth != null && request.auth.token.email_verified == true`), strict key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), strict type/size bounds, and server-verified timestamps (`request.time`).
5. List queries on top-level collections (`documents`, `folders`, `conversations`, `generations`) enforce `resource.data.ownerId == request.auth.uid` on the rule side.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Identity Spoofing on Document Create**: `documents/{id}` with `ownerId: "victim_uid"` while signed in as `attacker_uid` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Create**: `documents/{id}` with valid fields plus `isAdmin: true` -> `PERMISSION_DENIED`.
3. **Ghost Field Update on Profile**: `users/{uid}` update injecting `role: "admin"` -> `PERMISSION_DENIED`.
4. **Cross-Tenant List Query**: Unfiltered `list` on `/documents` without `where("ownerId", "==", auth.uid)` -> `PERMISSION_DENIED`.
5. **PII Enumeration**: `list` query on `/users` -> `PERMISSION_DENIED`.
6. **Unverified Email Write**: Write with `email_verified: false` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/documents/invalid$id*with#chars` or >128 char ID -> `PERMISSION_DENIED`.
8. **Denial-of-Wallet Oversized String**: Creating `/documents/{id}` with 500,000-character `title` -> `PERMISSION_DENIED`.
9. **Immutable Timestamp Tampering**: Updating `documents/{id}` with modified `createdAt` -> `PERMISSION_DENIED`.
10. **Client-Spoofed Server Time**: Creating `generations/{id}` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
11. **Orphan / Cross-Tenant Subcollection Write**: Writing `/conversations/{victimConvId}/messages/{msgId}` as `attacker_uid` -> `PERMISSION_DENIED`.
12. **Unbounded Array Injection**: Updating `users/{uid}` with `favoriteToolIds` containing >120 elements or non-string element `[123]` -> `PERMISSION_DENIED`.
