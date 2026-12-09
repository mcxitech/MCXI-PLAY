# MCXI Play — Handoff State

## Current Phase
**Phase 12 — Nuevas Plantillas de Juego (COMPLETE) + Security Fixes**

## Last Completed Task
Security fixes (SEC-002, SEC-004, SEC-007), price standardization ($30 MXN all games), custom domain setup.

## Production URL
**https://play.mcxi.dev**

## Deployment Details
- Worker: `mcxi-play` on account `mcxi.tech@gmail.com`
- D1 Database: `mcxi-play-db` (ID: `72d7b25c-7907-49fd-b4c4-86c87768115a`)
- Secret: `ADMIN_PASSWORD_HASH` configured via `wrangler secret put`
- Custom domain: `play.mcxi.dev` (configured in wrangler.toml)
- All migrations applied (0001–0005)

## Games Available (8 total)
1. **Atrapa mi corazón** (catch-hearts) — Arcade heart collector, $30 MXN
2. **Encuentra tu sorpresa** (memory-match) — Card matching memorama, $30 MXN
3. **Lluvia de deseos** (star-catcher) — Catch falling stars, $30 MXN
4. **Rompe la piñata** (pinata-smash) — Tap to break piñata, $30 MXN
5. **Serpiente de regalos** (gift-snake) — Classic snake game, $30 MXN
6. **Simón dice** (simon-says) — Color sequence memory, $30 MXN
7. **Rompe los bloques** (brick-breaker) — Breakout clone, $30 MXN
8. **Globos de fiesta** (balloon-pop) — Pop balloons before they escape, $30 MXN

All prices stored in centavos (3000) in D1. Frontend `formatPriceMXN()` converts centavos to pesos for display. Admin can change prices per template via admin panel.

## Architecture
- `createGame.ts` — Factory pattern dispatching scenes by gameType
- Each game has its own MainScene but shares BootScene and VictoryScene
- `export-game.ts` — Standalone HTML export per game type
- ZIP download passes gameType for correct standalone export

## Security Fixes Applied (2026-12-04)

### SEC-002 — FIXED
- Removed `buyerToken` from public `/api/orders/:orderNumber` response
- Removed buyerToken display from `OrderConfirmationPage.tsx`
- buyerToken now only visible via admin panel

### SEC-004 — FIXED
- Replaced in-memory `Map` rate limiting with D1-backed `rate_limits` table
- Persists across Worker isolates and redeployments
- Login: 5 attempts / 15 min per IP
- Order creation: 10 attempts / 1 hour per IP

### SEC-007 — FIXED
- Cancelling an activated order now deactivates the associated gift
- Audit log records the deactivation with reason

### SEC-005 — FIXED
- Migrated from SHA-256 to PBKDF2 (100k iterations, 16-byte random salt)
- Legacy SHA-256 hash still accepted for backward compat (existing secret works)
- Format: `pbkdf2:<iterations>:<salt_hex>:<hash_hex>`

### SEC-006 — FIXED
- Gift activation now uses D1 batch (atomic): gift insert + order status update + audit log in one transaction
- Race conditions eliminated

### SEC-008 — FIXED
- `readJson()` now enforces 8 KB body limit
- Checks both Content-Length header and actual body size
- Returns null (treated as bad request) for oversized payloads

### SEC-009 — FIXED
- JSZip CDN script now has SRI integrity attribute + crossorigin="anonymous"
- Phaser CDN in standalone export now has SRI integrity attribute + crossorigin="anonymous"
- `_headers` file serves CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy for all static assets

### SEC-010 — FIXED
- `/mi-regalo/*` pages now served with `Referrer-Policy: no-referrer` via `_headers`

## Security Findings Still Open

**All HIGH, MEDIUM, and LOW findings are now resolved.**

## Pending Actions
- Phase 10 remaining: mobile test, visual review
- Phase 11: Lanzamiento Comercial (marketing, screenshots, video demo)
- Phase 13: Pagos Automáticos (Mercado Pago integration)
- Future: bundle/package pricing system

## Segunda tanda — 2026-12-07

- Añadida `worker/migrations/0007_rate_limits_reset_at.sql`, que reconstruye la tabla efímera con el esquema `reset_at` y reinicia sus contadores.
- El rate limit usa un `UPSERT ... RETURNING` atómico para evitar que solicitudes concurrentes superen el límite.
- El flujo de pago ahora usa `VITE_PAYMENT_*` desde `.env`/configuración de despliegue y bloquea compras si faltan datos reales.
- Añadido el script `npm run test:api` para alinear la documentación con el repositorio.
- Verificada una base D1 local nueva con todas las migraciones: `rate_limits` termina con `key`, `count` y `reset_at`.

## Migrations

## Revisión de lanzamiento — 2026-12-07

### Cambios aplicados
- Catálogo, detalle y personalizador leen plantillas activas y precios desde `/api/templates`.
- Se conservaron aliases públicos en español y se añadió fallback SPA en `wrangler.toml`.
- La experiencia de regalo se sirve sin el header/footer comercial.
- La dificultad se valida y persiste; la exportación ZIP también la incluye.
- Se agregó validación de `Origin`, protección de datos de comprador y se dejó de revelar el slug privado del regalo por consulta pública.
- Se redujo el trabajo inicial de Phaser en tarjetas y se mejoraron reduced-motion, labels, estados `aria-pressed` y metadata social.

### Verificaciones
- `npm run typecheck` — PASS.
- `npx tsc --noEmit -p worker/tsconfig.json` — PASS.
- `npm run build` — PASS; queda advertencia de chunk Phaser grande.
- `npm run lint` — BLOQUEADO por incompatibilidad de `typescript-eslint` con TypeScript 7.0.

### Bloqueadores antes de aceptar pedidos públicos
1. Las migraciones de rate limits tienen esquemas incompatibles (`window_start` frente a `reset_at`). Hace falta una migración correctiva compatible y probar base nueva y actualización antes de desplegar.
2. Faltan datos reales de transferencia y canal para comprobantes; no activar campañas hasta configurarlos.
3. La descarga ZIP aún debe verificarse sin red antes de prometer funcionamiento offline.
- `0001_initial.sql` — Base schema (templates, orders, gifts, buyers, audit_log)
- `0002_new_templates.sql` — 3 new games + template_versions
- `0003_more_templates.sql` — 4 more games (snake, simon, breaker, balloons)
- `0004_rate_limits.sql` — Rate limiting table
- `0005_standardize_prices.sql` — All templates to $30 MXN (3000 centavos)
