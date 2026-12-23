# Security Specification — Plinto Multi-Consultant SaaS

## 1. Data Invariants
1. **Strict Studio Isolation:** Every document in `studios`, `projects`, `rab_items`, `termins`, and `site_visits` MUST belong to a single `studioId` equal to the authenticated consultant's `request.auth.uid`. One consultant can never `get`, `list`, `create`, `update`, or `delete` another consultant's documents.
2. **Email Verification Gate:** All authenticated consultant mutations require `request.auth.token.email_verified == true`.
3. **Immutable Ownership:** `studioId`, `ownerId`, `projectId`, and `createdAt` can never change during updates.
4. **Parent Project Existence:** Creating a `rab_items`, `termins`, or `site_visits` document verifies that the referenced `projects/{projectId}` exists and belongs to the same `studioId`.
5. **PIN-Gated Client Portal:** `client_portals/{portalKey}` forbids `allow list` to prevent scraping or enumeration. Only exact-key `get` is permitted for clients holding `PROJECT_CODE-PIN`, and sensitive studio fields (NPWP, bankAccount, email, phone) are excluded from the snapshot.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Cross-Tenant Read:** Consultant B attempts `get /studios/{studioA}`.
2. **Blanket List Query:** Consultant B attempts `list /projects` without `where('studioId', '==', uidB)`.
3. **Identity Spoofing on Create:** Consultant B attempts `create /projects/p1` with `studioId: uidA`.
4. **Ownership Hijack on Update:** Consultant A attempts `update /rab_items/r1` changing `studioId` to `uidB`.
5. **Orphaned RAB Write:** Consultant A attempts `create /rab_items/r1` referencing nonexistent `projectId: "ghost"`.
6. **Shadow Ghost Field:** Consultant A attempts `create /rab_items/r1` including extra field `isAdmin: true`.
7. **Unverified Email Write:** Unverified Email/Password user attempts `create /studios/{uid}`.
8. **ID Poisoning:** Attacker sends `create /projects/{1500_char_string}`.
9. **Client Portal Enumeration:** Anonymous visitor attempts `list /client_portals`.
10. **Client Portal Overwrite:** Anonymous visitor attempts `update /client_portals/PLT-2026-014-482910`.
11. **Value Poisoning:** Consultant A attempts `update /termins/t1` setting `percentage: "hacked"`.
12. **Client Timestamp Forgery:** Consultant A attempts `create /site_visits/v1` with backdated `createdAt`.
