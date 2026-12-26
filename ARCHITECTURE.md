# System Architecture — Krikbuzz Live

## 1. Overview

Krikbuzz Live follows a client-server architecture built around React, Express, MongoDB, native WebSockets and Google Gemini.

The frontend handles user interaction and real-time match presentation. The backend manages authentication, match operations, scoring, predictions, chat, persistence and AI integration.

MongoDB acts as the persistent source of truth, while WebSockets distribute match events to connected clients.

## 2. High-Level Architecture

```mermaid
flowchart TD
    U["Fan / Administrator"]
    FE["React + Vite Frontend"]
    API["Express REST API"]
    WS["Native WebSocket Server"]
    AUTH["JWT Authentication"]
    MS["Match Services"]
    AI["Gemini AI Service"]
    DB[("MongoDB")]

    U --> FE
    FE -->|"HTTP / JSON"| API
    FE <-->|"WebSocket Events"| WS
    API --> AUTH
    API --> MS
    API --> AI
    MS --> DB
    API --> DB
    AI -->|"Contextual AI Requests"| GEM["Google Gemini"]
    GEM --> AI
    MS -->|"Persisted Match Events"| WS
    WS --> FE
```

### Component Responsibilities

| Component | Responsibility |
|---|---|
| React + Vite | UI, navigation and match presentation |
| Express | API endpoints and request handling |
| JWT | Authentication and role-based authorization |
| Match services | Delivery creation and score updates |
| MongoDB | Persistent application data |
| WebSocket server | Real-time event distribution |
| Gemini service | Commentary, match Q&A, summaries and moderation |

## 3. Backend Architecture

The backend separates request handling from business logic.

### Routes

`server/src/routes.js`

Handles:
- Authentication endpoints.
- Match retrieval and delivery history.
- Prediction submission and leaderboard.
- Fan chat and moderation.
- Ask the Match requests.
- Innings summaries.
- Administrator match operations.

### Match Service

`server/src/services/matchService.js`

Responsible for:
- Demo match initialization.
- Delivery generation.
- Sequential ball numbering.
- Score, wicket and legal-ball updates.
- Innings transitions.
- Match persistence.
- Triggering asynchronous commentary.

### AI Service

`server/src/services/aiService.js`

Encapsulates Gemini integration for:
- Delivery commentary.
- Match statistics and