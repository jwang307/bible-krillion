# KRILLION — Bible Edition (Youth Retreat Scaffold)

A local web replica of the [krillion.io](https://krillion.io) game interface built for a Bible-themed youth retreat with multi-team scoring.

## How It Plays

- **7 Prompts per Dive**: Teams compete to name the *rarest* valid Bible answer to each open-ended prompt.
- **Rarer Answers Sink Deeper**: Every point sinks your team **10 meters** deeper into the ocean (`700 pts = 7,000m`).
  - **Plankton** (`+10 pts` / `100m`): The obvious answer everyone blurts out.
  - **Too Clever** (`+15 pts` / `150m`): The answer everyone *thinks* is clever.
  - **Schooler** (`+30 pts` / `300m`): Solid, familiar answer.
  - **Rare** (`+60 pts` / `600m`): Genuinely uncommon pull.
  - **Deep Cut** (`+85 pts` / `850m`): Serious Bible knowledge.
  - **One in a Krillion** (`+100 pts` / `1,000m`): Legendary obscure gem.
- **Team Scoring Built In**:
  - Add, rename, color-code, or remove teams right on the landing screen (or mid-game via Settings).
  - Track every team's live score, ocean depth, and per-question answers through all 7 rounds.
  - Click the sonar timer to pause/resume or reset it between team huddles.
  - **Host Judge Override**: If a team gives a genuinely valid Bible answer that isn't in the starter list yet, the host can immediately award any rarity tier on the reveal screen.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Customizing Prompts for Your Retreat

All prompts and tiered answers live in [`src/data/prompts.ts`](src/data/prompts.ts). Add or edit prompts, aliases, rarity tiers, and Scripture notes directly in that file.

## Scripts

- `npm run dev` — Start the local Vite dev server
- `npm run build` — Type-check and build for production
- `npm run test` — Run scoring and answer-matching unit tests
