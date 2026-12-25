# Krikbuzz Live
React + Vite, Express, MongoDB, native WebSockets (`ws`) and Gemini starter project.

## Setup
Requirements: Node.js 20+, MongoDB, optional Gemini API key.

Backend:
```bash
cd server
cp .env.example .env
# Set MONGODB_URI and a long JWT_SECRET. Add GEMINI_API_KEY for Gemini.
npm install
npm run dev
```
Frontend, in another terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open http://localhost:5173. API defaults to http://localhost:5002.

For a local admin, set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env before starting.
Create fan accounts through the UI.

## Included
Auth and roles; demo match simulator; persisted sequenced balls; score calculations;
WebSocket replay; predictions and leaderboard; fan chat, rate limiting and moderation;
Gemini commentary, grounded Ask the Match and innings summary; responsive UI;
health route, tests, deployment configuration and architecture notes.

This is a runnable starter, not a guarantee of passing external load tests. Verify
all features on the deployed URL. The demo feed is simulated, not official live data.
