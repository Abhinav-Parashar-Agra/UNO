# WILD FLIP Design System

The visual direction is a warm, playful tabletop: soft cream surroundings,
handmade animal illustrations, a rich green felt surface, and readable,
oversized cards. Keep the interface distinct from existing card-game brands.

## Foundations

### Color

| Role | Token / value | Use |
| --- | --- | --- |
| Cream | `#FFF7E1` | Main light surfaces and text on dark panels |
| Butter | `#FFE9A8` | Secondary warm surface |
| Sunshine | `#FFC83D` | Primary highlight, active turn, and accents |
| Coral | `#FF6B6B` | Important action and loss/error emphasis |
| Ink | `#3B2A1A` | Main text and dark controls |
| Felt | green gradients in `game.css` | The central play surface |

Card colors are red, yellow, green, and blue. Color is always paired with a
symbol, value, label, or state so it is not the only way to understand an action.

### Typography

- **Baloo 2** for expressive display headings and short labels.
- **Nunito** for body copy, controls, and supporting information.
- Use compact uppercase tracking for small section labels; reserve display styling
  for titles, calls to action, and card faces.

### Shape and depth

- Rounded pill buttons for status and compact metadata.
- Softly rounded cards and dialogs with warm outlines.
- Layered shadows indicate elevation; the felt table receives a darker wood rim.
- Use motion for meaningful events (dealing, turns, flips, power results), not as
  a substitute for state or text.

## Layout and responsiveness

- The match screen is a full-viewport table; the central arena anchors the discard
  pile, draw pile, and opponent seat.
- The opponent hand is represented by face-down cards only. Never render hidden
  opponent card faces in the client.
- The player's hand fans along the lower edge, with card width and overlap reduced
  at narrower breakpoints.
- Keep turn actions and the player's power near the lower corners, clear of the
  card fan and system safe areas.
- Prefer flexible widths, `clamp()`, and viewport-relative spacing; preserve
  comfortable touch targets (approximately 44px or larger).

## Interaction states

- **Playable card:** brighter treatment and a clear hover/focus response.
- **Unplayable card:** visually subdued, but still labeled and available for
  inspection.
- **Current turn:** high-contrast dark pill with a highlighted indicator and
  visible countdown.
- **Disabled action:** muted appearance and native disabled semantics.
- **Power, penalty, and color choice:** focused dialog/sheet with explicit
  resolution actions.
- **WILD! call/catch:** time-limited visual alert and button; audio is not required.
- Honor reduced-motion preferences and provide accessible names for icon-only
  controls.

## Component map

- `BrandMark` — original WILD FLIP identity
- `Card` / `CardBack` — reusable two-sided card face and deck back
- `AnimalAvatar` — swappable original animal art
- `OpponentSeat` / `Hand` — privacy-safe opponent display and interactive hand fan
- `ActionBar` / `PowerDock` — turn controls and player ability
- `PenaltySheet`, `PowerModal`, `ColorPicker` — resolution flows
- `TableIntro`, `Countdown`, `FxLayer` — match arrival and event feedback
- `Lobby`, `GameScreen`, `GameOver` — match lifecycle screens

## Asset guidance

Keep new art original and visually consistent: friendly rounded silhouettes,
clear expressions, limited details, and a small palette coordinated with each
animal's accent color. Animal assets should remain replaceable through the
existing art components. Do not copy card faces, logos, characters, or layouts
from third-party games.
