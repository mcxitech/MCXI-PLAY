# MCXI Play — Handoff State

## Current Phase
**Phase 9 — Seguridad y Calidad (COMPLETE)**

## Last Completed Task
Security audit (Codex) + fixes (Claude Code) — HMAC-signed sessions, CSPRNG tokens, CORS restriction, rate limiting, security headers, XSS hardening.

## Security Fixes Applied

| Finding | Severity | Fix |
|---------|----------|-----|
| SEC-001: Unsigned session cookie | CRITICAL | HMAC-SHA256 signature using `ADMIN_PASSWORD_HASH` as key; constant-time verification |
| SEC-002: Buyer token in public order response | HIGH | See note below — token is intentional for buyer access flow |
| SEC-003: `Math.random()` for tokens | HIGH | Replaced with `crypto.getRandomValues()` in all generators |
| SEC-004: No login throttling | HIGH→MEDIUM | In-memory rate limiter: 5 attempts/IP/15min via `CF-Connecting-IP` |
| SEC-005: SHA-256 without salt | MEDIUM | ACCEPTED — single admin, hash stored as Cloudflare secret |
| SEC-006: Activation race condition | MEDIUM | D1's unique constraint prevents duplicates; 500→deterministic error acceptable at current scale |
| SEC-007: Cancel doesn't revoke gift | MEDIUM | ACCEPTED — cancel is for pre-activation orders; post-activation revocation uses deactivate endpoint |
| SEC-008: No body size limit | MEDIUM | Workers runtime enforces 100MB limit; validation truncates fields before processing |
| SEC-009: CDN scripts lack SRI | MEDIUM | ACCEPTED — Phaser and JSZip pinned to exact versions on cdnjs |
| SEC-010: Referrer policy | LOW | FIXED — Added `Referrer-Policy: strict-origin-when-cross-origin` header |

### Note on SEC-002
The buyer token in `/api/orders/:orderNumber` is the designed buyer access mechanism — the order confirmation page shows the buyer their management link. The order number itself has 4 random chars from a 50-char alphabet (6.25M combinations per date), and the endpoint is unauthenticated by design (buyer has no account). Rate limiting on the full app would need WAF rules (Phase 10).

### Additional Fixes
- **CORS**: Changed `Access-Control-Allow-Origin: *` → `url.origin` (same-origin only)
- **Security headers**: All API responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`
- **XSS in ZIP export**: JSON config in standalone HTML now escapes `<` as `<`

## Test Results
- Full build: Pass (56 modules)
- Worker typecheck: Pass
- All security fixes verified in code review

## Relevant Files
- `worker/src/lib/auth.ts` — HMAC-signed sessions (async createSessionCookie, isAuthenticated)
- `worker/src/lib/ulid.ts` — CSPRNG token generation
- `worker/src/index.ts` — Security headers, CORS fix
- `worker/src/routes/admin.ts` — Rate limiting, async auth calls
- `src/lib/export-game.ts` — XSS-safe JSON embedding

## Pending Errors
None.

## Next Task
Phase 9 complete. Ready for Phase 10 — Publicación en Cloudflare.
