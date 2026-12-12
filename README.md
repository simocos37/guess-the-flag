# Guess the Flag 🌍
A free flag game with solo training and local two-player duels. Built with Svelte, TypeScript and Vite. No login, backend, tracking or paid infrastructure.

## Development
Node 22 or newer. Run `npm install`, `npm test`, `npm run check`, `npm run dev`. Production: `npm run build`.

## Deploy
Repository Settings → Pages → Source: GitHub Actions. On GitHub Free the repository must be public. The workflow builds, checks, tests and publishes the static dist folder. Relative base works on the project URL or a dedicated custom domain. No secrets needed.

## Rules
Play alone or take turns on one device. Each player gets 5, 10 or 20 flags and 15 seconds per question; duel opponents receive distinct flags with the same difficulty sequence. Choose multiple choice or typed names (English and Italian, case/accent-insensitive, plus selected aliases). Exact normalized matches only; no fuzzy spelling correction. Correct answers score one point; ties remain ties. Recent flags are avoided within the available pool. Geography review uses a 1:50m Natural Earth map, pan/zoom, approximate boundaries and markers, a wrong-answer comparison, and country metadata. Tiny countries without a polygon use a marker. Names, recent history (20 matches), solo records by match length and answer format, and settings remain in local browser storage. No online rooms in this release.

## Data
Flags: flag-icons (MIT). Country data: world-countries (ODbL, see package attribution). Map: world-atlas, derived from Natural Earth public domain data. Difficulty is subjective, not a measured ranking. The scope is UN members and observer states, rather than a statement about sovereignty or recognition.
## Online rooms (optional)
The Cloudflare Worker uses SQLite-backed Durable Objects and hibernating WebSockets. Start locally with `npm run worker:dev` and `VITE_ONLINE_API=http://127.0.0.1:8787 npm run dev`. Test with two separate browser contexts. Production: authenticate your dedicated Cloudflare account with `npx wrangler login`, then `npm run worker:deploy`. Set the returned HTTPS workers.dev URL as the api value in public/online-config.json, commit and publish the frontend. Never commit Cloudflare tokens. The Worker accepts only the production GitHub Pages origin and local development origins. Keep the Cloudflare account on the Free plan. Rooms expire after 30 minutes, private codes are random, player tokens are server generated and stored per tab. Online is casual rather than cheat-proof; flag identifiers are visible to a technically sophisticated client. No online server is configured until explicitly activated.
