# Hold: pause before you buy

![Pause before you buy, next to an engraved rosette](public/preview.png)

A phone web app for people who buy too fast. Before a purchase it asks eight questions, then makes you wait. It also follows a monthly budget, so the answer rests on money that is really free.

## Choices behind it

- **Friction only where it helps.** Buying early needs a written reason. Giving up takes one tap.
- **An honest reward.** Money kept counts a purchase dropped after all the questions, and gives it back if it is bought in the end.
- **Private by design.** No account, no server, no tracking. The host sees visits, as for any website.

## What it does

- **The gate**: eight questions, one per screen, each drawing a petal of an engraved rosette. Then a wait of 1, 3 or 30 days, by price.
- **Free money**: income minus what already has a job (food, subscriptions, savings, investments, debt).
- **Growth**: money kept by dropping purchases, savings by month, contingency fund, monthly review.

All data stays in the browser of the phone. Save a backup from Settings.

## Install

1. Open https://nsdlasagesse.github.io/hold/ on the phone: Safari on iPhone, Chrome on Android.
2. iPhone: Share, then Add to Home Screen. Android: browser menu, then Add to Home screen.
3. Always open Hold from its icon: the installed app keeps its own data.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Logic tests |
| `npm run check` | Types and tests |
| `npm run build && npm run serve` | Built app on http://127.0.0.1:4319 |
| `npm run deploy` | Checks, builds and publishes on GitHub Pages. Commit first |

## Layout

- `src/lib`: rules and data, no interface. `gate.ts` holds the questions, `budget.ts` the free money.
- `src/screens`: one file per area. `src/ui`: shared parts and the rosette. `src/styles`: tokens, then parts.
- `scripts/icon.mjs`: draws `public/icon.svg`. The PNG icons are captures of it. `scripts/preview.mjs` does the same for the picture of a shared link.
- `vite.config.ts` holds the public address, used by that picture.

Never put real amounts in this repository. The tests use made-up ones.
