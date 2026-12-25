# Spendlyst

A personal finance app for React Native, built around Indian rupees. Everything is stored on the device. There is no backend, no bank connection and no cloud sync.

## Features

- Dashboard: balance, monthly income, expenses and savings, accounts, budget, top spending, insights
- Transactions: income, expense and transfers, with search, filters, sorting, edit and delete
- Budgets: an overall monthly limit and per-category limits, with warnings
- Analytics: weekly, monthly, quarterly and yearly views with charts and comparisons
- Accounts, categories, savings goals and recurring schedules
- Light and dark themes, several display currencies (values are not converted), hidden amounts
- Bill reminders, CSV export through the share sheet
- A local profile lock, or a demo mode with sample data

The local profile locks the app screen. It is not account security and it does not encrypt your records.

## Run

```sh
npm install
npm start
npm run android   # or: npm run ios
```

Native setup, including the Firebase files you must supply, is in [docs/setup.md](docs/setup.md).

## Check

```sh
npx tsc --noEmit
npm run lint
npm test
```

## Docs

- [Setup](docs/setup.md)
- [Architecture](docs/architecture.md)
- [Transformation plan and status](docs/transformation-plan.md)
- [Implementation report](docs/implementation-report.md)
