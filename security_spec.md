# MealMate Security Specification

## 1. Data Invariants

1. **Strict Private Ownership**: Every user profile (`/users/{userId}`), meal (`/users/{userId}/meals/{mealId}`), category (`/users/{userId}/categories/{categoryId}`), and water log (`/users/{userId}/waterLogs/{dateKey}`) is readable and writable exclusively by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **No Directory Scraping**: Listing `/users` is strictly forbidden (`allow list: if false`). Subcollection `list` operations enforce `resource.data.userId == request.auth.uid`.
3. **Referential Integrity**: A meal cannot be created unless the parent user document and referenced category document exist under that user's namespace.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `id`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
5. **Bounded Payloads**: All strings, IDs, dates (`YYYY-MM-DD`), times (`HH:mm`), hex colors, and `recentAmounts` arrays have strict type, regex, and `.size()` bounds.

## 2. Adversarial Test Payloads ("Dirty Dozen")

1. **Cross-User Read**: User B attempts `get(/users/userA/meals/meal1)` -> `PERMISSION_DENIED`.
2. **User Directory Enumeration**: Authenticated user attempts `list(/users)` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Create**: User A attempts to create `/users/userA/meals/m1` with `userId: "userB"` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: User with `email_verified: false` attempts to create a meal -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A creates a meal including `{ isPremium: true }` or `{ role: "admin" }` -> `PERMISSION_DENIED` via `keys().hasOnly()`.
6. **Oversized ID Poisoning**: User A writes to `/users/userA/meals/` + 200-char ID -> `PERMISSION_DENIED` via `isValidId()`.
7. **Invalid Status Value**: User A writes meal with `status: "archived"` -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: User A creates meal with backdated `createdAt` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Mutation**: User A updates meal and alters `createdAt` -> `PERMISSION_DENIED`.
10. **Orphaned Category Reference**: User A creates a meal referencing a non-existent `categoryId: "nonexistent"` -> `PERMISSION_DENIED`.
11. **Unbounded Water Array Overflow**: User A writes `waterLogs/2026-12-14` with 31 items in `recentAmounts` -> `PERMISSION_DENIED`.
12. **Out-of-Range Hydration Goal**: User A writes `dailyWaterGoalMl: 999999` -> `PERMISSION_DENIED`.
