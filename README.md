# 🏏 Krikbuzz Live

**A real-time cricket experience powered by React, WebSockets, MongoDB and Gemini AI.**

Krikbuzz Live is a full-stack cricket match platform designed to bring fans closer to the game through live score updates, ball-by-ball commentary, match predictions, fan interaction and AI-powered cricket insights.

The application combines persistent match data, real-time communication and AI-assisted analysis in a responsive web experience.

**Live Demo:** https://krikbuzz-live-ten-gamma.vercel.app

**Source Code:** https://github.com/panchagiriakshitha-1412/krikbuzz-live

---

## ✨ Features

### Match Centre
- Live match scoreboard with runs, wickets and overs.
- Ball-by-ball delivery feed.
- Persistent match and delivery records.
- Automatic demo match advancement while the live match page is active.

### Real-Time Communication
- Native WebSocket-based match updates.
- Sequenced delivery events.
- Reconnection and missed-event recovery.
- Duplicate event protection.

### Authentication and User Features
- User registration and login.
- Fan and administrator roles.
- Match predictions.
- Prediction leaderboard.

### Fan Engagement
- Live fan chat.
- Message rate limiting.
- AI-assisted chat moderation.

### Gemini AI Integration
- AI-generated cricket commentary.
- Natural-language Ask the Match experience.
- Match analysis using available statistics.
- AI-generated innings summaries.

### Responsive Experience
- Responsive interface for desktop and mobile.
- Match-focused dashboard.
- Loading, error and empty states.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | CSS, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-time communication | Native WebSockets (`ws`) |
| AI integration | Google Gemini, `@google/genai` |
| Authentication | JWT |
| Deployment | Vercel |

---

## 🏗️ Project Structure

```text
krikbuzz-live/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── routes.js
│   │   ├── server.js
│   │   ├── vercel.js
│   │   ├── models.js
│   │   └── services/
│   └── package.json
│
├── README.md
├── ARCHITECTURE.md
├── AI_USAGE.md
└── vercel.json
```

---

## 🚀 Local Setup

### Prerequisites

- Node.js 20 or later
- MongoDB connection
- Gemini API key (for AI features)

### 1. Clone the repository

```bash
git clone https://github.com/panchagiriakshitha-1412/krikbuzz-live.git

cd krikbuzz-live
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env
npm install
```

Configure the required environment variables in `server/.env`:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

For local administrator access, also configure:

```env
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
```

Start the backend:

```bash
npm run dev
```

### 3. Configure the frontend

Open a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 4. Open the application

Visit:

http://localhost:5173

The frontend uses the local backend at port `5002` by default.

---

## 🧠 AI Integration

Krikbuzz Live integrates Google Gemini through the official `@google/genai` SDK.

AI capabilities include:

- Cricket commentary generation.
- Natural-language match questions.
- Match statistics and performance explanations.
- Innings summaries.
- Fan chat moderation.

Match-specific answers are provided with available application data to reduce unsupported claims. MongoDB and backend