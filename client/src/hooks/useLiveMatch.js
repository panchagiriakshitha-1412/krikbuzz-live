
import { useEffect, useState } from "react";
import { api, WS_BASE } from "../services/api";

function applyBallToMatch(match, ball) {
  if (!match) return match;

  return {
    ...match,
    score: (match.score || 0) + (ball.totalRuns || 0),
    wickets: (match.wickets || 0) + (ball.wicket ? 1 : 0),
    legalBalls: (match.legalBalls || 0) + (ball.legal ? 1 : 0),
  };
}

export function useLiveMatch(id = "demo") {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [connection, setConnection] = useState("connecting");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let ws;
    let reconnectTimer;
    let simulatorTimer;
    let tickBusy = false;
    let lastSeq = 0;
    let processing = Promise.resolve();

    const rememberBall = (ball) => {
      if (
        !active ||
        !ball ||
        !Number.isSafeInteger(ball.seq) ||
        ball.seq <= lastSeq
      ) {
        return;
      }

      lastSeq = ball.seq;

      setBalls((current) => {
        if (current.some((item) => item.seq === ball.seq)) {
          return current;
        }

        return [...current, ball]
          .sort((a, b) => a.seq - b.seq)
          .slice(-150);
      });

      setMatch((current) => applyBallToMatch(current, ball));
    };

    async function recoverGap() {
      const result = await api(
        `/matches/${id}/balls?since=${lastSeq}`
      );

      for (const ball of result.balls || []) {
        rememberBall(ball);
      }
    }

    async function handleMessage(data) {
      if (
        !active ||
        data.type !== "ball" ||
        !Number.isSafeInteger(data.seq)
      ) {
        return;
      }

      if (data.seq <= lastSeq) return;

      if (data.seq > lastSeq + 1) {
        await recoverGap();
      }

      if (data.seq > lastSeq && data.ball) {
        rememberBall(data.ball);
      }
    }

    function connect() {
      if (!active) return;

      setConnection(
        lastSeq ? "reconnecting" : "connecting"
      );

      ws = new WebSocket(
        `${WS_BASE}/ws?matchId=${encodeURIComponent(id)}&since=${lastSeq}`
      );

      ws.onopen = () => {
        if (active) setConnection("live");
      };

      ws.onmessage = (event) => {
        processing = processing
          .then(() => handleMessage(JSON.parse(event.data)))
          .catch((err) => {
            if (active) {
              setError(
                err.message || "Unable to recover live deliveries."
              );
            }
          });
      };

      ws.onerror = () => ws.close();

      ws.onclose = () => {
        if (!active) return;

        setConnection("reconnecting");
        reconnectTimer = setTimeout(connect, 1200);
      };
    }

    async function tickDemo() {
      if (!active || id !== "demo" || tickBusy) return;

      tickBusy = true;

      try {
        // This request advances the demo by at most one delivery.
        // The backend simulator lock prevents duplicate deliveries.
        const matches = await api("/matches");

        if (!active) return;

        // Recover any deliveries missed through WebSocket.
        await recoverGap();

        if (!active) return;

        // Use the authoritative match state from the API response.
        const currentMatch = matches.find(
          (item) => item._id === id
        );

        if (currentMatch) {
          setMatch(currentMatch);
        }

        setError("");
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to update the live match."
          );
        }
      } finally {
        tickBusy = false;
      }
    }

    async function init() {
      try {
        const [matches, history] = await Promise.all([
          api("/matches"),
          api(`/matches/${id}/balls?since=0`),
        ]);

        if (!active) return;

        const currentMatch = matches.find(
          (item) => item._id === id
        ) || null;

        const initialBalls = history.balls || [];

        lastSeq = initialBalls.reduce(
          (max, ball) => Math.max(max, ball.seq),
          0
        );

        setMatch(currentMatch);
        setBalls(initialBalls.slice(-150));
        setError("");

        connect();

        // Poll only the demo match.
        if (id === "demo") {
          simulatorTimer = setInterval(tickDemo, 2500);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load the match."
          );
          setConnection("offline");
        }
      }
    }

    init();

    return () => {
      active = false;

      clearTimeout(reconnectTimer);
      clearInterval(simulatorTimer);

      ws?.close();
    };
  }, [id]);

  return {
    match,
    balls,
    connection,
    error
  };
}
