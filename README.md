# Guess the Flag 🌍
A free, local two-player flag duel. Built with Svelte, TypeScript and Vite. No login, backend, tracking or paid infrastructure.

## Development
Node 22 or newer. Run `npm install`, `npm test`, `npm run check`, `npm run dev`. Production: `npm run build`.

## Deploy
Repository Settings → Pages → Source: GitHub Actions. On GitHub Free the repository must be public. The workflow builds, checks, tests and publishes the static dist folder. Relative base works on the project URL or a dedicated custom domain. No secrets needed.

## Rules
Each player gets 5, 10 or 20 different flags, with the same difficulty sequence and 15 seconds per question. Correct answers score one point; ties remain ties. Recent flags are avoided within the available pool. Geography review uses a low-resolution Natural Earth map and approximate country location markers (including small islands). Names/history remain in local browser storage.

## Data
Flags: flag-icons (MIT). Country data: world-countries (ODbL, see package attribution). Map: world-atlas, derived from Natural Earth public domain data. Difficulty is subjective, not a measured ranking. The scope is UN members and observer states, rather than a statement about sovereignty or recognition.