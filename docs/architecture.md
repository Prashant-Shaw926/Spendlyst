# Architecture

```
src/
  app/         root component, navigation, route types
  domain/      pure logic: models, money, dates, finance, recurrence, query, csv, validation
  data/        categories, sample data, legacy import, storage repository
  store/       Zustand store, referential integrity, ids
  services/    local sign-in, export, notifications
  theme/       tokens and useTheme
  components/  shared UI kit and charts
  features/    one folder per area (screens and their components)
  hooks/       shared hooks
```

Dependencies point inward: `features` use `store`, `components` and `domain`; `domain` imports no React or native code, so it is unit tested directly.

## Data rules

- Money is an integer number of paise.
- Balances, budget use, goal progress, insights and analytics are derived on read and never stored.
- A transfer is its own transaction type and never counts as income or expense.
- A card purchase is an expense; paying the card bill is a transfer. A negative card balance means money is owed.
- Goal contributions earmark money and do not move account balances.
- A recurring schedule posts nothing until you record an occurrence. Each record is keyed by schedule and due date.
- Sample data is deterministic, dated relative to when you load it, and loaded only on request.

## Storage

The store is persisted in MMKV under `spendlyst-v2`. Records you created under the old `spendlyst-store` key are imported; the old built-in samples are not.

The local password is kept only as a salted, iterated SHA-256 hash in the Android Keystore or iOS Keychain.
