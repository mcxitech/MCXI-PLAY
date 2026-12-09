# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People organizing gifts, invitations, celebrations, baby showers, outings and events who want a short, personalized interactive experience to share with one or many guests.

## Product Purpose

MCXI Play turns an occasion into a playable digital invitation: a guest opens a private link, enjoys a short minigame with recognizable personal details, and reaches the host's final message or event information. Success means the recipient has a memorable moment before receiving the invitation or message, and the buyer can configure one or many personalized copies without technical work.

## Positioning

A playful invitation platform rather than a static card or a romantic-only gift: reusable minigames, occasion-aware content, configurable play duration, and batch personalization for groups.

## Operating Context

The product is a React/Vite frontend with Phaser games and Cloudflare Workers + D1. Buyers currently browse templates, customize one instance, submit an order, and the administrator activates the private playable link. The platform is planned for online payments but Stripe is not yet implemented.

## Capabilities and Constraints

- Spanish-first with English translations already present.
- Prices are stored in MXN centavos.
- A catalog can contain multiple minigame templates.
- A single purchase may contain one or many game instances, with the same or different minigames.
- A campaign/message can be shared across instances while recipient names and selected personal details vary.
- Products need occasion, duration and package information.
- The product must work on mobile, tablet and desktop without requiring an app or account.
- Existing order, gift, admin and export flows must remain compatible while the product model evolves.

## Brand Commitments

The product name is MCXI Play. The voice should be warm, playful, clear and commercial without being limited to romance. Existing visual identity uses a dark purple/pink game-inspired interface and is an incumbent constraint for this extension.

## Evidence on Hand

The repository contains working Phaser minigames, a catalog, customizer, private gift links, an admin order flow and marketing screenshots in `docs/marketing/`. No real customer testimonials or production analytics are available and must not be fabricated.

## Product Principles

1. Make every occasion feel playable.
2. Keep the first preview instant and the buying decision obvious.
3. Personalize one-to-one and one-to-many without multiplying effort.
4. Show the value of duration and extras before checkout.
5. Deliver a private, shareable link that works immediately.

## Accessibility & Inclusion

The web experience must support keyboard focus, readable contrast, mobile touch targets, reduced motion preferences and clear labels. Occasion copy must not assume romantic relationships or a specific family structure.
