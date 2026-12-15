# WILD FLIP

WILD FLIP is a responsive, two-player animal-powered card duel. It is an original
game with original branding and art, inspired by the broad idea of a double-sided
matching-card game; it is not affiliated with or endorsed by Mattel or any other
card-game trademark owner.

## Features

- **Single Player:** play against a server-side table bot.
- **Multiplayer:** create or join a room with a five-character code.
- **Server-authoritative matches:** shuffling, hands, legal plays, powers, timers,
  and outcomes are calculated on the Node server.
- **Reconnect:** a room token stored in session storage can restore a live seat
  after a refresh in the same browser session.
- **Installable PWA:** manifest, generated icons, and a production service worker.
- **Responsive table:** original animal avatars, custom cards, Light and Dark sides,
  animations, and accessible controls.

## Requirements

- Node.js 20 or newer (tested with Node 26)
- npm

## Run locally

```sh
npm install
npm run dev
```

The Vite client runs at [http://localhost:5173](http://localhost:5173). The
development server proxies Socket.IO traffic to the game server at port 3001.
Alternatively, start the server and client separately with `npm run dev:server`
and `npm run dev:client`.

## Build and serve

```sh
npm test
npm run build
npm start
```

The production server serves `dist` and listens on port 3001 by default. Set
`PORT` to change the port. The server also exposes `GET /health`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the server and Vite client together |
| `npm run dev:server` | Run the Node server in watch mode |
| `npm run dev:client` | Run Vite |
| `npm test` | Run engine and bot tests |
| `npm run build` | Create the production client in `dist` |
| `npm run icons` | Regenerate PWA icons using Sharp |
| `npm start` | Serve the built client and multiplayer server |

## How a duel works

Two players receive six cards. On your turn, match the discard by color, number,
or symbol, or play a wild. If no card is playable, draw one; if it is legal you
must play it and your turn ends, otherwise your turn ends. Chain legal plays,
then use **Pass** to finish. The first player to empty their hand wins.

The deck has two faces. Flip changes the active face of every card in both hands.
The app's in-game **How to play** guide describes every action, house rule,
challenge, timer, and animal ability. Notable custom rules include cumulative
penalty stacking, chaining, a fixed +3 Dark Wild Draw Colour, and a five-second
visual **WILD!** call/catch window.

## Project layout

- `src/` — React + TypeScript client, game UI, and PWA shell
- `src/art/` — replaceable animal artwork components
- `src/game/` — client state, socket integration, types, and display helpers
- `src/components/` — screens, cards, controls, dialogs, and animations
- `src/styles/` — app-wide and game-specific CSS
- `server/engine/` — authoritative match rules and engine tests
- `server/bot.js` — server-side single-player opponent
- `server/index.js` — Express, Socket.IO, room lifecycle, and server timers
- `public/` — manifest, service worker, favicon, and app icons
- `scripts/generate-icons.js` — icon generation script

See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for UI tokens and component conventions.

## Trademark note

WILD FLIP uses its own name, visual design, characters, and rule adaptations.
References to familiar matching-card mechanics describe gameplay only and do not
claim affiliation with any trademark owner. Review names and assets for your
distribution jurisdictions before public or commercial release.
