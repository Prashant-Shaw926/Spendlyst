# Spendlyst transformation: audit and plan

Branch: `feat/product-transformation`. Original code: commit `ca2740f`.

## Audit

- One mock API (axios + adapter) feeding a Zustand store persisted in MMKV.
- Stored models carry derived labels and colours; money is floating-point USD.
- No accounts, budgets, recurring items, auth, onboarding or tests.
- Bugs: deleted samples return, month buckets start at noon, "Groceries" gets the wrong icon, daily trend window is wrong.
- Keep: React Native 0.84, React Navigation, Zustand, MMKV, gifted-charts, Notifee, Firebase Messaging.

## Decisions

- Theme: typed TS tokens and `useTheme`. NativeWind, Reanimated, gesture-handler, axios and the SVG transformer are removed.
- Money: integer paise. Balances, budget use and analytics are always derived, never stored.
- Transfers are their own transaction type and never count as income or expense.
- Card spend is an expense; paying the card bill is a transfer. Card balances are negative when money is owed.
- Goal contributions earmark money. They do not move account balances.
- Recurring schedules post nothing by themselves; the user records each occurrence, keyed by schedule and due date.
- Seed data is deterministic, dated relative to the first launch, loaded only on request.
- Local sign-in only, with a salted hash in the Keystore. It is labelled as such.
- Biometric toggle is left out rather than faked.

## Layout

`src/domain` (pure logic) · `src/data` (seed, repository) · `src/store` · `src/services` · `src/theme` · `src/components` · `src/features/*` · `src/app`

## Progress

- [x] Domain + tests
- [x] Seed, repository, store
- [x] Theme, UI kit, navigation
- [x] Screens
- [x] Cleanup of old code and dependencies
- [x] Verification on an Android emulator (iOS not built)
- [x] Docs and report
