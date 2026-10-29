# MCXI Play — Technical Decisions

## D001 — TypeScript 7 with legacy-peer-deps
**Date:** 2026-10-28
**Decision:** Keep TypeScript 7 (shipped with Vite 8 scaffold) and use `--legacy-peer-deps` for eslint packages that don't yet support TS7.
**Alternatives:** Downgrade to TS 5.x.
**Reason:** Vite 8 defaults to TS 7. Downgrading would fight the toolchain. The peer-dep warnings are non-blocking.

## D002 — Tailwind CSS v4 with Vite plugin
**Date:** 2026-10-28
**Decision:** Use `@tailwindcss/vite` plugin (v4 approach) instead of PostCSS config.
**Reason:** Tailwind v4 recommends the Vite plugin. Simpler config, faster builds.

## D003 — Cloudflare Workers with Static Assets
**Date:** 2026-10-28
**Decision:** Single Worker serving both API routes and static frontend via Cloudflare's static assets feature.
**Alternatives:** Cloudflare Pages + separate Worker, or Pages Functions.
**Reason:** Simpler deployment. One `wrangler deploy` handles everything. Free tier covers our needs.

## D005 — TypeScript 7 path aliases without baseUrl
**Date:** 2026-10-28
**Decision:** Use `"paths": {"@/*": ["./src/*"]}` without `baseUrl` (removed in TS 7).
**Reason:** TS 7 requires relative paths in the `paths` config and no longer supports `baseUrl`.

## D004 — Monorepo-lite structure
**Date:** 2026-10-28
**Decision:** Keep frontend (`src/`) and worker (`worker/`) in the same repo with separate tsconfigs.
**Alternatives:** Separate repos, npm workspaces.
**Reason:** Simplicity for a solo-developer MVP. No build orchestration overhead.
