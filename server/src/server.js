
import "dotenv/config";

import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";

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
// APP CONFIGURATION
// --------------------------------------------------

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN?.split(",") || true
  })
);

app.use(express.json({ limit: "100kb" }));

app.use("/api", routes);

// --------------------------------------------------
// HTTP + WEBSOCKET SERVER
// --------------------------------------------------

const server = http.createServer(app);

attachWebSocket(server);

app.set("broadcast", broadcast);

// --------------------------------------------------
// SERVER STARTUP
// --------------------------------------------------

async function start() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error("Set MONGODB_URI and JWT_SECRET");
  }

  // Connect MongoDB.
  await connectDB();

  // Create demo match only if it does not already exist.
  await ensureDemoMatch();

  // ------------------------------------------------
  // ADMIN ACCOUNT SETUP
  // ------------------------------------------------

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

  // ------------------------------------------------
  // AUTOMATIC DEMO SIMULATOR
  // ------------------------------------------------

  let busy = false;

  const simulatorInterval = Math.max(
    1000,
    Number(process.env.SIMULATOR_INTERVAL_MS || 2500)
  );

  setInterval(async () => {
    if (busy) return;

    busy = true;

    try {
      const match = await Match.findById("demo");

      if (!match) {
        console.error("Simulator: Demo match not found");
        return;
      }

      // IMPORTANT:
      // Never delete historical deliveries.
      // Never automatically reset a completed match.
      if (match.status !== "live") {
        return;
      }

      // Create and persist one delivery.
      const ball = await createDelivery("demo");

      // Broadcast the saved delivery to connected fans.
      broadcast("demo", {
        type: "ball",
        seq: ball.seq,
        matchId: "demo",
        ball
      });

    } catch (error) {
      console.error(
        "Simulator error:",
        error.message
      );

    } finally {
      busy = false;
    }

  }, simulatorInterval);

  // ------------------------------------------------
  // START SERVER
  // ------------------------------------------------

  const PORT = process.env.PORT || 5002;

  server.listen(PORT, () => {
    console.log(
      "Krikbuzz API listening on",
      PORT
    );

    console.log(
      "Demo simulator interval:",
      simulatorInterval,
      "ms"
    );

    console.log(
      "Completed match history protection: ENABLED"
    );
  });
}

// --------------------------------------------------
// START APPLICATION
// --------------------------------------------------

start().catch(error => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
