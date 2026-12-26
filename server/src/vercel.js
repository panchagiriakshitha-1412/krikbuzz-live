
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";

import { connectDB } from "./config/db.js";

import { User } from "./models.js";

import routes from "./routes.js";

import { ensureDemoMatch } from "./services/matchService.js";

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
// DATABASE AND APPLICATION INITIALIZATION
// --------------------------------------------------

let initializationPromise = null;

async function initializeApplication() {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();

      // Create the demo match only if it doesn't exist.
      await ensureDemoMatch();

      // Initialize admin account if configured.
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
    })().catch((error) => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}

// Ensure the database is ready before API requests.
app.use(async (req, res, next) => {
  try {
    await initializeApplication();
    next();
  } catch (error) {
    console.error("Backend initialization failed:", error.message);

    res.status(503).json({
      error: "Backend initialization failed"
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
// VERCEL ENTRY POINT
// --------------------------------------------------

export default server;
