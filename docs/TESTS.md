# MCXI Play — Test Log

## Phase 0

| Test | Command | Result | Date |
|------|---------|--------|------|
| npm install | `npm install` | Pass | 2026-10-28 |
| Vite build | `npm run build` | Pass — 16 modules, 125ms | 2026-10-28 |
| Dev server | `npm run dev` | Pass — serves HTML | 2026-10-28 |

## Phase 2

| Test | Command | Result | Date |
|------|---------|--------|------|
| Vite build | `npm run build` | Pass — 32 modules, 731ms | 2026-10-28 |
| Dev server | `curl localhost:5173` | Pass — HTML served correctly | 2026-10-28 |

## Phase 3

| Test | Command | Result | Date |
|------|---------|--------|------|
| Vite build | `npm run build` | Pass — 41 modules, Phaser code-split (1.2MB chunk) | 2026-10-28 |
| TypeScript | `tsc -b` | Pass — all game scenes type-check | 2026-10-28 |

## Phase 4

| Test | Command | Result | Date |
|------|---------|--------|------|
| Vite build | `npm run build` | Pass — 43 modules, 547ms | 2026-10-28 |

## Phase 5

| Test | Command | Result | Date |
|------|---------|--------|------|
| Worker typecheck | `cd worker && npx tsc --noEmit` | Pass | 2026-10-28 |
| D1 migration | `wrangler d1 execute --local --file=...` | Pass — 14 commands | 2026-10-28 |
| GET /api/templates | `curl localhost:8787/api/templates` | 200 — returns seeded template | 2026-10-28 |
| GET /api/templates/:slug | `curl localhost:8787/api/templates/atrapa-mi-corazon` | 200 — correct data | 2026-10-28 |
| POST /api/orders (valid) | `curl -X POST ...` | 201 — order created with number | 2026-10-28 |
| POST /api/orders (invalid) | `curl -X POST ...` | 422 — field-level errors | 2026-10-28 |
| GET /api/orders/:num | `curl localhost:8787/api/orders/MCXI-...` | 200 — no email exposed | 2026-10-28 |
| GET /api/nonexistent | `curl localhost:8787/api/nonexistent` | 404 | 2026-10-28 |

## Phase 6

| Test | Command | Result | Date |
|------|---------|--------|------|
| Worker typecheck | `cd worker && npx tsc --noEmit` | Pass | 2026-10-29 |
| Full build | `npm run build` | Pass — 51 modules | 2026-10-29 |
| Login (wrong password) | `curl -X POST .../login` | 401 "Contraseña incorrecta" | 2026-10-29 |
| Login (correct password) | `curl -X POST .../login` | 200 + session cookie | 2026-10-29 |
| Unauthorized access | `curl .../admin/stats` (no cookie) | 401 "No autorizado" | 2026-10-29 |
| GET /api/admin/stats | `curl .../admin/stats` | 200 — correct counts | 2026-10-29 |
| GET /api/admin/orders | `curl .../admin/orders` | 200 — orders with buyer info | 2026-10-29 |
| GET /api/admin/orders/:id | `curl .../admin/orders/:id` | 200 — full detail | 2026-10-29 |
| PATCH .../pay | `curl -X PATCH .../pay` | 200 — pending→paid | 2026-10-29 |
| PATCH .../activate | `curl -X PATCH .../activate` | 200 — paid→activated, gift created | 2026-10-29 |
| Double activate | `curl -X PATCH .../activate` | 400 — rejected | 2026-10-29 |
| GET /api/admin/templates | `curl .../admin/templates` | 200 — all templates | 2026-10-29 |
| PATCH /api/admin/templates/:id | `curl -X PATCH .../templates/:id` | 200 — price updated | 2026-10-29 |
| GET /api/admin/audit | `curl .../admin/audit` | 200 — action log | 2026-10-29 |
| POST /api/admin/logout | `curl -X POST .../logout` | 200 — cookie cleared | 2026-10-29 |

## Phase 7

| Test | Command | Result | Date |
|------|---------|--------|------|
| Full build | `npm run build` | Pass — 54 modules | 2026-11-17 |
| Worker typecheck | `cd worker && npx tsc --noEmit` | Pass | 2026-11-17 |
| POST /api/orders | `curl -X POST ...` | 201 — order created | 2026-11-17 |
| GET /api/orders/:num (pending) | `curl ...` | 200 — no gift links | 2026-11-17 |
| Admin pay + activate | `curl -X PATCH ...` | 200 — full flow works | 2026-11-17 |
| GET /api/orders/:num (activated) | `curl ...` | 200 — giftSlug + buyerToken | 2026-11-17 |
| GET /api/gifts/:slug | `curl ...` | 200 — personalized config, play count | 2026-11-17 |
| GET /api/gifts/manage/:token | `curl ...` | 200 — full gift info | 2026-11-17 |
| PATCH .../deactivate | `curl -X PATCH ...` | 200 — gift deactivated | 2026-11-17 |
| GET /api/gifts/:slug (deactivated) | `curl ...` | 404 — blocked | 2026-11-17 |
| Multiple orders | Two independent orders | Both work independently | 2026-11-17 |

## Phase 8

| Test | Command | Result | Date |
|------|---------|--------|------|
| Full build | `npm run build` | Pass — 56 modules | 2026-11-18 |
| Worker typecheck | `cd worker && npx tsc --noEmit` | Pass | 2026-11-18 |
| Standalone HTML | Generated inline game code | No ES modules, no imports, Phaser CDN | 2026-11-18 |
| ZIP contents | index.html + config.json + README + LICENCIA | No admin/API/buyer data | 2026-11-18 |
| No D1 dependency | Standalone HTML has no fetch calls | Works offline after Phaser cached | 2026-11-18 |

## Phase 9

| Test | Command | Result | Date |
|------|---------|--------|------|
| Full build | `npm run build` | Pass — 56 modules | 2026-11-22 |
| Worker typecheck | `cd worker && npx tsc --noEmit` | Pass | 2026-11-22 |
| HMAC session signing | Code review | createSessionCookie signs exp with HMAC-SHA256 | 2026-11-22 |
| Session verification | Code review | isAuthenticated verifies HMAC signature (constant-time) | 2026-11-22 |
| CSPRNG tokens | Code review | crypto.getRandomValues() in ulid, slugs, tokens | 2026-11-22 |
| CORS restriction | Code review | Origin set to url.origin, not wildcard | 2026-11-22 |
| Rate limiting | Code review | 5 attempts/IP/15min on login endpoint | 2026-11-22 |
| Security headers | Code review | X-Content-Type-Options, X-Frame-Options, Referrer-Policy | 2026-11-22 |
| XSS in export | Code review | JSON.stringify escapes < as < | 2026-11-22 |
| SQL injection | Code review | All queries use D1 bind parameters | 2026-11-22 |
| Input validation | Code review | sanitize() strips HTML, hex color regex, field limits | 2026-11-22 |
| Data leakage | Code review | Public order endpoint exposes only needed fields | 2026-11-22 |
| ZIP security | Code review | No admin/API code, no path traversal | 2026-11-22 |

## Phase 10

| Test | Command | Result | Date |
|------|---------|--------|------|
| Homepage | `curl https://mcxi-play.mcxi-tech.workers.dev/` | 200 — HTML served | 2026-11-22 |
| Catalog API | `curl .../api/templates` | 200 — 1 template returned | 2026-11-22 |
| Create order | `curl -X POST .../api/orders` | 201 — MCXI-20261122-HVY7 | 2026-11-22 |
| Admin login | `curl -X POST .../api/admin/login` | 200 — signed cookie | 2026-11-22 |
| Forged cookie | `curl -b "forged_cookie" .../api/admin/stats` | 401 — rejected | 2026-11-22 |
| Pay order | `curl -X PATCH .../api/admin/orders/:id/pay` | 200 — paid | 2026-11-22 |
| Activate order | `curl -X PATCH .../api/admin/orders/:id/activate` | 200 — gift created | 2026-11-22 |
| Gift play | `curl .../api/gifts/:slug` | 200 — config + playCount | 2026-11-22 |
| Buyer manage | `curl .../api/gifts/manage/:token` | 200 — full info | 2026-11-22 |

## Manual Tests Pending
- Download ZIP from buyer page and open index.html in browser.
- Test full UI flow on mobile device.
- Visual review by Antigravity.
