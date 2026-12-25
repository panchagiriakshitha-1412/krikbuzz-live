# Krikbuzz Live – Hybrid Premium UI Upgrade

This package is based on the original `krikbuzz-live-vscode.zip` project. It preserves the React/Vite + Express/MongoDB architecture and existing API contracts while upgrading the frontend presentation.

## What changed

- Match-first home screen; removed the oversized marketing hero.
- Hybrid visual system: immersive dark scoreboard with clean light content panels.
- Compact responsive navigation and mobile menu.
- Redesigned scoreboard, live delivery feed, predictions, leaderboard and fan chat.
- Better empty/loading/error states and keyboard focus visibility.
- Chat message de-duplication on the client.
- Clearer API connection errors.
- Reduced-motion support.

## Run locally

Keep your existing private `.env` files outside this ZIP. Do not share JWT secrets or database passwords.

Terminal 1 – backend:

```bash
cd server
npm install
npm run dev
```

Terminal 2 – frontend:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173/`.

The frontend expects the API at `http://localhost:/api` and WebSocket at `ws://localhost:5002` by default. If your backend uses a different address, create `client/.env` using:

```env
VITE_API_URL=http://localhost:5002/api
VITE_WS_URL=ws://localhost:5002
```

Backend environment variables are configured in `server/.env`; use `server/.env.example` as a guide. A running MongoDB instance or Atlas connection is required for the backend to start.

## Important verification status

This is a frontend redesign, not a certification that the competition requirements pass. The uploaded project still needs backend fixes and end-to-end verification, especially:

- WebSocket replay/live-event ordering during reconnect.
- Prediction lock timing at the start of an over (including wides/no-balls).
- Simulator sequence continuity and match rollover.
- AI commentary broadcast after generation.
- Ask-the-match factual refusal when Gemini is unavailable.
- Server-side role enforcement and rate-limit/moderation tests.

Dependency installation timed out in the build environment, so run `npm install` and `npm run build` locally before deployment. Do not claim the live application is verified until these tests pass.
