# FitHub

A private gym, food and mind companion for two people. It runs free on Cloudflare (Workers + D1 + Workers AI).

- **Per-person plans:** bulking (muscle builder A/B) or fat loss & fitness (A/B plus cardio). The plan follows the goal in each person's profile.
- **Food:** calorie and protein targets (Mifflin-St Jeor), meal logging with AI estimates ("2 dosa and sambar"), saved foods.
- **Body:** weight and waist log, with charts.
- **Coach:** AI chat in Trainer, Food and Mind modes, using that person's own data.

## Setup
1. Cloudflare → Workers & Pages → Create → Import from GitHub → `fithub` → Deploy. The D1 database is created automatically.
2. Settings → Variables and Secrets → add one **Secret** per person: `PASSWORD_AJAY`, and one for your wife (for example `PASSWORD_MEERA`, whatever name she will type at login)
3. Open the site, log in with your name and password, then fill in the profile (⚙).

Each person sees only their own data. Use Profile → Download backup to export.

## Running on Pages (for fithub.ajaykumar.is-a.dev)
The same code runs as a Cloudflare Pages project ("advanced mode": `public/_worker.js/`).
- Pages project build settings: no framework, no build command, output directory `public`.
- Settings → Bindings: D1 database `DB` → `personal-db`, Workers AI `AI`.
- Settings → Variables and Secrets: the same `PASSWORD_<NAME>` secrets.
