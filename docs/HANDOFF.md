# MCXI Play — Handoff State

## Current Phase
**Phase 8 — Exportación Individual (COMPLETE)**

## Last Completed Task
Client-side ZIP export of standalone game with personalization, README, and license.

## Important Changes
- Created standalone game HTML generator (`src/lib/export-game.ts`): converts game scenes to plain JS (no ES modules), loads Phaser 3.80.1 from CDN, bakes personalization config inline. Also generates README.txt and LICENCIA.txt.
- Created ZIP builder (`src/lib/download-zip.ts`): loads JSZip 3.10.1 from CDN on demand, creates ZIP with index.html + config.json + README.txt + LICENCIA.txt, triggers browser download.
- Added "Descargar juego (ZIP)" button to BuyerManagePage — buyer can download their gift.
- Added "Descargar ZIP" button to AdminOrderDetail — admin can export any active gift.
- Added `deactivateGift()` to Repo and PATCH /api/gifts/manage/:buyerToken/deactivate endpoint (Phase 7 carryover).
- Standalone game works without D1 or MCXI APIs — it's a self-contained HTML file.
- README documents how to host the game on any static server.
- No admin code, API code, or other buyers' data included in the export.
- Audio is generated programmatically (no external audio files needed).
- Phaser loaded from CDN (requires internet first time, cached after). Documented in README.

## Test Results
- Full build: Pass (56 modules)
- Worker typecheck: Pass
- Standalone HTML: Self-contained game code (BootScene, MainScene, VictoryScene) transpiled to Phaser.Class syntax (no ES module imports)
- ZIP contents: index.html, config.json, README.txt, LICENCIA.txt
- No admin/API/other-buyer data in export
- README includes hosting instructions

## Relevant Files
- `src/lib/export-game.ts` — Standalone HTML + README + license generators
- `src/lib/download-zip.ts` — Client-side ZIP builder using JSZip CDN
- `src/pages/BuyerManagePage.tsx` — Added ZIP download button
- `src/pages/admin/AdminOrderDetail.tsx` — Added ZIP download button

## Pending Errors
None.

## Next Task
Phase 8 complete. Waiting for approval to begin Phase 9 — Seguridad y Calidad.
