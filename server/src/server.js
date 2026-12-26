
import "dotenv/config";

import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";

import { connectDB } from "./config/db.js";

import {
  User,
  Match
} from "./models.js";

import routes from "./routes.js";

import {
  ensureDemoMatch,
  createDelivery
} from "./services/matchService.js";

import {
  attachWebSocket,
  broadcast
} from "./websocket/socketServer.js";

// --------------------------------------------------
// EXPRESS APP
// --------------------------------------------------

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN?.split(",") || true
  })
);

app.use(express.json({ limit: "100kb" }));

// --------------------------------------------------
// BACKEND INITIALIZATION
// --------------------------------------------------

let initializationPromise = null;

async function initializeBackend() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error("Set MONGODB_URI and JWT_SECRET");
  }

  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();

      await ensureDemoMatch();

      if (
        process.env.ADMIN_EMAIL &&
        process.env.ADMIN_PASSWORD
      ) {
        const email = process.env.ADMIN_EMAIL.toLowerCase();

        await User.updateOne(
          { email },
          {
            $set: {
              role: "admin"
            },
            $setOnInsert: {
              name: "Krikbuzz Admin",
              email,
              passwordHash: await bcrypt.hash(
                process.env.ADMIN_PASSWORD,
                12
              )
            }
          },
          { upsert: true }
        );
      }
    })().catch(error => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}

// Ensure database initialization before API requests.
app.use(async (req, res, next) => {
  try {
    await initializeBackend();
    next();
  } catch (error) {
    console.error("Backend initialization failed:", error.message);

    res.status(503).json({
      error: "Backend temporarily unavailable"
    });
  }
});

// --------------------------------------------------
// API ROUTES
// --------------------------------------------------

app.use("/api", routes);

// --------------------------------------------------
// HTTP + WEBSOCKET SERVER
// --------------------------------------------------

const server = http.createServer(app);

attachWebSocket(server);

app.set("broadcast", broadcast);

// --------------------------------------------------
// LOCAL DEMO SIMULATOR
// --------------------------------------------------

function startLocalSimulator() {
  let busy = false;

  const simulatorInterval = Math.max(
    1000,
    Number(process.env.SIMULATOR_INTERVAL_MS || 2500)
  );

  setInterval(async () => {
    if (busy) return;

    busy = true;

    try {
      await connectDB();

      const match = await Match.findById("demo");

      if (!match || match.status !== "live") {
        return;
      }

      const ball = await createDelivery("demo");

      broadcast("demo", {
        type: "ball",
        seq: ball.seq,
        matchId: "demo",
        ball
      });

    } catch (error) {
      console.error("Simulator error:", error.message);

    } finally {
      busy = false;
    }
  }, simulatorInterval);

  console.log(
    "Local demo simulator interval:",
    simulatorInterval,
    "ms"
  );
}

// --------------------------------------------------
// LOCAL DEVELOPMENT STARTUP
// --------------------------------------------------

async function start() {
  await initializeBackend();

  startLocalSimulator();

  const PORT = process.env.PORT || 5002;

  server.listen(PORT, () => {
    console.log("Krikbuzz API listening on", PORT);
    console.log("Completed match history protection: ENABLED");
  });
}

// --------------------------------------------------
// EXPORT FOR VERCEL
// --------------------------------------------------

export default server;

// Only start a persistent listener during local development.
const isDirectExecution =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (!process.env.VERCEL && isDirectExecution) {
  start().catch(error => {
    console.error("Server startup failed:", error);
    process.exit(1);
  });
}
