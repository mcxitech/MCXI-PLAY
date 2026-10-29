# MCXI Play — Project Overview

## Commercial Objective
MCXI Play is a web platform where visitors buy personalized videogames as gifts for occasions like Valentine's Day, birthdays, anniversaries, and romantic declarations.

## Business Flow
1. Visitor browses the catalog.
2. Selects a mini-game template.
3. Personalizes names, messages, and appearance.
4. Tests a demo.
5. Requests purchase.
6. Pays via external method (manual verification in MVP).
7. Admin verifies payment and activates the gift.
8. System generates an exclusive link.
9. Buyer shares the link with the recipient.
10. Recipient plays without creating an account.
11. Buyer can receive a standalone ZIP of their game.

## Architecture
- **Frontend:** React SPA served as Cloudflare static assets.
- **Game Engine:** Phaser 3, integrated into React via dedicated components.
- **Backend:** Cloudflare Worker handling API routes.
- **Database:** Cloudflare D1 (SQLite).
- **Deployment:** Cloudflare Workers with Static Assets (free tier).

## Key Design Principle
One game engine per template serves hundreds of personalized gifts. Personalization is data (JSON config), not code duplication.

## MVP Constraints
- Single admin, no user accounts.
- Manual payment verification.
- One initial game template.
- No multiplayer, no runtime AI, no subscriptions.
- Zero-cost infrastructure (Cloudflare free tier).

## Technology Stack
| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 |
| Build Tool | Vite 8 |
| Language | TypeScript 7 (strict) |
| Styling | Tailwind CSS 4 |
| Game Engine | Phaser 3 |
| Backend | Cloudflare Workers |
| Database | Cloudflare D1 |
| Hosting | Cloudflare (free plan) |
