# Hold

A phone web app to pause before each purchase and follow a monthly budget.

- **The gate**: eight questions, one per screen, each drawing a petal of an engraved rosette. Then a wait of 1, 3 or 30 days, by price.
- **Free money**: income minus what already has a job (food, subscriptions, savings, investments, debt).
- **Growth**: money kept by dropping purchases, savings by month, contingency fund, monthly review.

All data stays in the browser of the phone. There is no account, no server and no tracking. Save a backup from Settings.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Logic tests |
| `npm run check` | Types and tests |
| `npm run build && npm run serve` | Built app on http://127.0.0.1:4319 |

## Layout

- `src/lib`: rules and data, no interface. `gate.ts` holds the questions, `budget.ts` the free money.
- `src/screens`: one file per area. `src/ui`: shared parts and the rosette. `src/styles`: tokens, then parts.
- `scripts/icon.mjs`: draws `public/icon.svg`. The PNG icons are captures of it.

Never put real amounts in this repository. The tests use made-up ones.
