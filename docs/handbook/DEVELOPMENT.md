# Development and operations

Run commands from the **repository root**. Use a fresh checkout for the first local database setup.

## Reproducible checkout

Use **Node 24** and the committed lockfile. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
git clone https://github.com/generalgroovy/hextactics.git
cd hextactics
npm run install:ci
npm run docs:check
npm run db:local
npm run dev -- --hostname 127.0.0.1
```

Development defaults to port 5173. Story and solo Tower use browser-local progress; online Arena and cooperative Tower require the local D1 schema. Local mock hosting identity is for preview only. Private match seats still use their own protocol credentials.

`install:ci` invokes npm through its JavaScript entrypoint, includes optional/dev dependencies and checks that Vinext was installed. Native dependencies such as Sharp are platform-specific; do not copy `node_modules` between computers. Clean clones select the portable execution profile automatically. `.sites-runtime/execution-profile.json`, when present on a managed host, is local configuration and is intentionally untracked.

## Database

[wrangler.local.jsonc](../../wrangler.local.jsonc) describes **only a local** D1 database. Its placeholder ID matches the binding created by [vite.config.ts](../../vite.config.ts). `npm run db:local` applies the five SQL migrations in [drizzle/](../../drizzle) with Wrangler's migration ledger and can be rerun on a fresh ledger-managed database.

| Migration | Purpose |
|---|---|
| `0000_fair_franklin_richards.sql` | Historical two-seat rooms and rate-limit storage |
| `0001_tiny_master_mold.sql` | Multi-company Arena rooms |
| `0002_silly_franklin_storm.sql` | Earlier shared-squad Tower rooms |
| `0003_nervous_swarm.sql` | Current independent-squad Tower climbs |
| `0004_moontrail_pair.sql` | Two-player Moontrail runs |

Local state lives in `.wrangler/state/`. Never run development and built Worker servers against that directory simultaneously. Do not copy the local database to production or commit it.

If an older local database was created by executing SQL files directly, it has no migration ledger: do not blindly rerun `db:local` against it. Preserve that database and use a new checkout for the documented fresh setup, or inspect and explicitly reconcile its existing tables and ledger. Avoid changing the historical migrations after release.

## Build and verify

```sh
npm run typecheck
npm test
npm run build
npm run assets:check
npm start -- --port 8787
```

The build emits `dist/client/` and `dist/server/wrangler.json`. `assets:check` validates every referenced client asset in both RSC and SSR manifests. `npm start` uses the built Worker with local D1. It does not publish.

In another terminal, after the Worker is ready:

```sh
node --experimental-strip-types tests/http-v18-smoke.mjs http://127.0.0.1:8787
node --experimental-strip-types tests/http-tower-v23-smoke.mjs http://127.0.0.1:8787 --same-room
node --experimental-strip-types tests/http-tower-v23-smoke.mjs http://127.0.0.1:8787 --split-rooms
```

Run these network suites sequentially on a constrained local machine. They each exercise several concurrent seats internally. The Tower transport retries bounded transient failures with stable request identity; the older Arena smoke deliberately fails immediately on unexpected responses.

## Publishing

The public game at [hex.onetruepath.chatgpt.site](https://hex.onetruepath.chatgpt.site) uses Sites, a Worker and a D1 database. The source repository and the hosted project have separate release histories. [.openai/hosting.json](../../.openai/hosting.json) specifies the local database binding. Keep account identifiers, credentials and live data outside the repository.

For a release, integrate the reviewed application changes into the current hosting checkout. Keep its deployment configuration, database and save formats intact. Build and verify there, then publish through the hosting provider. Check the deployed assets and play through independent private seats. A static upload of `dist/client/` would omit server rendering and the room APIs.

## Saves, privacy and recovery

Use `/saves` for validated export/import through the UI. Backups may include private multiplayer seat access; keep them out of Git and public issue attachments. Story/Tower progression, settings and tab-scoped seats are distinct from server room data. Read [Architecture](ARCHITECTURE.md) before changing storage keys or protocol versions.

Keep previous releases and source identities when shipping. A rollback must respect the existing database and browser save versions; replacing code does not erase or downgrade saves. Prefer additive compatibility and explicit legacy routes to silent reinterpretation.
