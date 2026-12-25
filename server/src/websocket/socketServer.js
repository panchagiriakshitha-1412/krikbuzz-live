import { WebSocketServer } from "ws";
import { Ball } from "../models.js";

const rooms = new Map();

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
  });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url, "http://localhost");
    const matchId = url.searchParams.get("matchId") || "demo";
    const since = Number(url.searchParams.get("since") || 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      ws.close(1008, "Invalid sequence");
      return;
    }

    let clients = rooms.get(matchId);
    if (!clients) {
      clients = new Set();
      rooms.set(matchId, clients);
    }
    clients.add(ws);

    // Register the replay queue BEFORE awaiting MongoDB. This closes the race
    // where a live delivery could otherwise be sent before historical balls.
    const replayState = { replaying: true, pending: [] };
    ws.meta = { matchId };
    ws.replayState = replayState;

    const send = (message) => {
      if (ws.readyState === 1) ws.send(JSON.stringify(message));
    };

    (async () => {
      let lastSentSeq = since;
      try {
        const history = await Ball.find({ matchId, seq: { $gt: since } })
          .sort({ seq: 1 })
          .lean();

        for (const ball of history) {
          if (ws.readyState !== 1) return;
          if (ball.seq <= lastSentSeq) continue;
          send({ type: "ball", seq: ball.seq, matchId, ball });
          lastSentSeq = ball.seq;
        }

        // No await occurs while draining, so broadcasts cannot interleave
        // between the final pending event and switching to live mode.
        replayState.pending.sort((a, b) => a.seq - b.seq);
        for (const event of replayState.pending) {
          if (ws.readyState !== 1) return;
          if (Number.isSafeInteger(event.seq) && event.seq > lastSentSeq) {
            send(event);
            lastSentSeq = event.seq;
          }
        }
        replayState.pending.length = 0;
        replayState.replaying = false;
      } catch (error) {
        console.error("WebSocket replay failed:", error.message);
        send({ type: "error", message: "Replay failed. Reconnect to recover missed deliveries." });
        // Keep buffering until the socket closes; do not silently switch to
        // live mode after an incomplete replay.
        ws.close(1011, "Replay failed");
      }
    })();

    ws.on("close", () => {
      clients.delete(ws);
      if (clients.size === 0) rooms.delete(matchId);
    });
    ws.on("error", () => {
      clients.delete(ws);
      if (clients.size === 0) rooms.delete(matchId);
    });
  });

  return wss;
}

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
