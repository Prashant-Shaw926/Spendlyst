# Implementation report

Date: 25 December 2026. Branch: `feat/product-transformation`. Nothing is committed. The original code is on `main`.

## 1. Original architecture and its issues

A mock API (axios with a custom adapter) fed a Zustand store persisted in MMKV, with NativeWind styling.

- Stored records carried derived labels and colours. Money was floating-point USD.
- No accounts, budgets, recurring items, sign-in, onboarding or tests.
- Deleted sample records came back, monthly chart buckets started at noon, Groceries showed the wrong icon and the daily trend window was wrong.
- Release builds were signed with the debug key (still true).

## 2. New architecture

Layered and feature-based: `app`, `domain`, `data`, `store`, `services`, `theme`, `components`, `features`, `hooks`. See [architecture.md](architecture.md).

## 3. Screens

All are new or rebuilt: splash, four-slide onboarding, welcome, login, register, forgot password, Home, Transactions, transaction form and detail, Budgets, budget form and detail, Analytics, category detail, accounts (list, detail, form), savings goals (list, detail, form), recurring (list, form), categories (list, form), Profile, edit profile, settings, security and privacy, help and about, notifications. Five bottom tabs and a global add button.

## 4. Functionality

- Income, expenses and transfers with search, filters, sorting and month grouping
- Overall and category budgets with near-limit and over-limit states
- Analytics by week, month, quarter and year, with comparisons and insights from real data
- Accounts, custom categories, savings goals with contributions and withdrawals
- Recurring schedules that post nothing until recorded; recording early asks first
- Light, dark and system themes; INR, USD, EUR, GBP and AED display; hidden amounts
- Bill reminders, CSV export, profile photo, local profile lock, demo mode

## 5. Dependencies

Added: `@react-native-community/datetimepicker`, `react-native-keychain`, `react-native-image-picker`, `js-sha256`. Bundled the Inter font.

Removed: `nativewind`, `tailwindcss`, `axios`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `@react-navigation/stack`, `@react-native-masked-view/masked-view`, `@react-native/new-app-screen`, `react-native-svg-transformer`.

## 6. Data models and state

- Money is integer paise. Balances and all summaries are derived, never stored.
- Transfers are a separate type with a source and destination account.
- One persisted Zustand store (MMKV, key `spendlyst-v2`) with referential integrity rules for deletes.
- Records you typed into the old app are imported. Old built-in samples are not.

## 7. Testing

**Automated:** TypeScript passes. 32 of 32 Jest tests pass (domain logic and store). ESLint has 0 errors and 15 warnings, mostly inline styles. There are no component or UI tests.

**Android emulator (Pixel 6a images), debug and release builds.** The release APK built from the final code installs and launches. Release cold start was 1.8 s.

Exercised by hand: onboarding; demo mode; register, wrong password, log in, log out, erase; transaction add, edit, delete, transfer, search, filter reset, date and time pickers; category budget add, edit, delete; account add, edit, delete; category add, rename and delete; credit card with an amount owed, added and re-saved; analytics by week, month, quarter and year; goal add, contribute, withdraw, edit, delete; recurring add, record, early-record prompt, skip, pause, edit, delete; profile photo surviving a restart; themes; currency; hidden amounts; empty states; very large amounts and long titles; CSV share sheet; reminder jobs being scheduled and cancelled; data surviving a force-stop.

Not every screen was checked in both themes.

**Defects found by this testing and fixed:** chart overflowing its card, month labels offset from their bars, runaway percentages (now capped at 999%+), demo data being replaced without a warning, no explanation for a transfer with one account, erase leaving you on stale screens, a settings row that was hard to toggle, and deprecation warnings.

## 8. Known limitations

- **iOS is not built or tested.** Run `pod install` first.
- `google-services.json` is git-ignored and must be supplied to build.
- Release is signed with the debug key.
- The local profile only locks the screen. Records are not encrypted.
- Creating a profile from demo mode replaces the demo data, including anything you added to it (the app asks first).
- A reminder actually firing was not observed, only its scheduling. Android may delay it, and an item due today gets none after 9 am.
- Push messaging was not tested (there is no server).
- Import of old-app records is covered by a unit test only. It reads the same storage and key as the old app, but was not run on a device over old data.
- After a failed login, screen readers may still report the Log in button as busy.
- CSV is shared as text, not as a file.
- No biometric unlock. The toggle was left out instead of faked.
- Currency choice changes formatting only.
- Alerts have no read state; the badge stays while the condition holds.
- The add button can cover a link at some scroll positions.
- Screen readers, large system font sizes and small screens were not tested.

## 9. Run it

See [setup.md](setup.md).

```sh
npm install
npm start
npm run android
```
