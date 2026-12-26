
import { WebSocketServer } from "ws";
import { Ball } from "../models.js";
import { connectDB } from "../config/db.js";

const rooms = new Map();

// --------------------------------------------------
// ATTACH WEBSOCKET SERVER
// --------------------------------------------------

export function attachWebSocket(server) {
  const wss = new WebSocketServer({
    noServer: true
  });

  // ------------------------------------------------
  // HANDLE CONNECTION UPGRADES
  // ------------------------------------------------

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  // ------------------------------------------------
  // HANDLE NEW CLIENT CONNECTION
  // ------------------------------------------------

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url, "http://localhost");

    const matchId =
      url.searchParams.get("matchId") || "demo";

    const since = Number(
      url.searchParams.get("since") || 0
    );

    if (!Number.isSafeInteger(since) || since < 0) {
      ws.close(1008, "Invalid sequence");
      return;
    }

    // ----------------------------------------------
    // REGISTER CLIENT IN MATCH ROOM
    // ----------------------------------------------

    let clients = rooms.get(matchId);

    if (!clients) {
      clients = new Set();
      rooms.set(matchId, clients);
    }

    clients.add(ws);

    // Register replay queue before awaiting MongoDB.
    const replayState = {
      replaying: true,
      pending: []
    };

    ws.meta = { matchId };
    ws.replayState = replayState;

    const send = (message) => {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify(message));
      }
    };

    // ----------------------------------------------
    // REPLAY MISSED DELIVERIES
    // ----------------------------------------------

    (async () => {
      let lastSentSeq = since;

      try {
        // Ensure MongoDB is connected before replay.
        await connectDB();

        const history = await Ball.find({
          matchId,
          seq: { $gt: since }
        })
          .sort({ seq: 1 })
          .lean();

        // Send historical deliveries in sequence order.
        for (const ball of history) {
          if (ws.readyState !== 1) return;

          if (ball.seq <= lastSentSeq) continue;

          send({
            type: "ball",
            seq: ball.seq,
            matchId,
            ball
          });

          lastSentSeq = ball.seq;
        }

        // ------------------------------------------
        // DRAIN EVENTS RECEIVED DURING REPLAY
        // ------------------------------------------

        replayState.pending.sort(
          (a, b) => (a.seq || 0) - (b.seq || 0)
        );

        for (const event of replayState.pending) {
          if (ws.readyState !== 1) return;

          if (
            Number.isSafeInteger(event.seq) &&
            event.seq > lastSentSeq
          ) {
            send(event);
            lastSentSeq = event.seq;
          }
        }

        replayState.pending.length = 0;

        // Switch to live broadcasting.
        replayState.replaying = false;

      } catch (error) {
        console.error(
          "WebSocket replay failed:",
          error.message
        );

        send({
          type: "error",
          message:
            "Replay failed. Reconnect to recover missed deliveries."
        });

        ws.close(1011, "Replay failed");
      }
    })();

    // ----------------------------------------------
    // CLEANUP DISCONNECTED CLIENTS
    // ----------------------------------------------

    const cleanup = () => {
      clients.delete(ws);

      if (clients.size === 0) {
        rooms.delete(matchId);
      }
    };

    ws.on("close", cleanup);
    ws.on("error", cleanup);
  });

  return wss;
}

// --------------------------------------------------
// BROADCAST EVENTS TO MATCH ROOM
// --------------------------------------------------

export function broadcast(matchId, event) {
  const clients = rooms.get(matchId);

  if (!clients) return;

  for (const ws of clients) {
    if (ws.readyState !== 1) continue;

    const replayState = ws.replayState;

    if (replayState?.replaying) {
      replayState.pending.push(event);
    } else {
      ws.send(JSON.stringify(event));
    }
  }
}
