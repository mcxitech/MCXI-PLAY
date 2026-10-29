# MCXI Play — Handoff State

## Current Phase
**Phase 4 — Personalizador y Vista Previa (NEARLY COMPLETE)**

## Last Completed Task
Complete customizer with 3-step flow (form → preview → summary), input sanitization, character limits, color presets, theme selection, live Phaser preview, and purchase summary.

## Important Changes
- Created `CustomizePage` with 3-step wizard: form, live preview, purchase summary.
- Form fields: recipient name (30 chars), sender name (30 chars), dedication (200 chars), theme (romantic/birthday/friendship), colors (4 presets + custom color pickers).
- Input sanitization via `sanitizeText()` — strips HTML tags and angle brackets.
- Character counters on all text fields.
- Live config preview card shows all personalization before game preview.
- Step 2 launches a real Phaser game instance with the customized config.
- Preview clearly labeled as "vista previa" — distinct from purchased game.
- Step 3 shows full order summary with price and "Solicitar compra" button (placeholder for Phase 7).
- Route: `/personalizar/:slug`.

## Relevant Files
- `src/pages/CustomizePage.tsx` — Full customizer (form + preview + summary)
- `src/lib/sanitize.ts` — HTML escaping, text sanitization, character limits
- `src/game/config.ts` — GameConfig type (reused, not modified)
- `src/App.tsx` — Added `/personalizar/:slug` route

## Pending Errors
None.

## Pending Manual Verification
- Open `/personalizar/atrapa-mi-corazon` and test:
  - Fill all fields, see character counters.
  - Try different themes and color presets.
  - Click "Ver vista previa" — game should reflect custom names/colors.
  - Play through to victory — dedication should show custom text.
  - Go to summary, verify all info displayed correctly.
  - Try two completely different configurations to verify no state leaks.

## Next Task
Manual verification of different personalizations, then Phase 4 complete. Waiting for approval to begin Phase 5 — Base de Datos y API.
