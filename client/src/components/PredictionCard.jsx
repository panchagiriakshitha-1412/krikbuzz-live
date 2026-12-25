
import { useEffect, useMemo, useState } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function PredictionCard({ match, legalBalls, balls = [] }) {
  const { user } = useAuth();

  const [bucket, setBucket] = useState("6-10");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const innings = Number(match?.innings || 1);
  const totalLegalBalls = Number(legalBalls || 0);

  const over = Math.floor(totalLegalBalls / 6);

  // Check persisted delivery history for the current innings and over.
  const currentOverStarted = useMemo(() => {
    return balls.some(
      ball =>
        Number(ball.innings) === innings &&
        Number(ball.over) === over
    );
  }, [balls, innings, over]);

  const completed = match?.status !== "live";

  const locked = completed || currentOverStarted;

  useEffect(() => {
    setSaved(false);
    setMsg("");
  }, [innings, over]);

  async function submit() {
    if (!user) {
      setMsg("Sign in to submit your prediction.");
      return;
    }

    if (locked) {
      setMsg(
        completed
          ? "Predictions are unavailable because the match has ended."
          : "This over has already started. Try the next over."
      );
      return;
    }

    if (saved || busy) return;

    setBusy(true);
    setMsg("");

    try {
      await api(`/matches/${match._id}/predictions`, {
        method: "POST",
        body: JSON.stringify({
          innings,
          over,
          bucket
        })
      });

      setSaved(true);
      setMsg("Your prediction is saved for the next over.");
    } catch (error) {
      setMsg(error.message || "Unable to save prediction.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel prediction-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">MAKE YOUR CALL</span>
          <h3>Predict the next over</h3>
        </div>

        <span className="prediction-icon">
          <Sparkles size={17} />
        </span>
      </div>

      <p className="panel-description">
        How many runs will come in over {over + 1}?
      </p>

      <div className="bucket-grid">
        {["0-5", "6-10", "11+"].map(option => (
          <button
            type="button"
            className={`bucket ${
              bucket === option ? "selected" : ""
            }`}
            key={option}
            onClick={() => setBucket(option)}
            aria-pressed={bucket === option}
            disabled={locked || saved || busy}
          >
            <b>{option}</b>
            <small>runs</small>
          </button>
        ))}
      </div>

      <button
        className="primary full prediction-submit"
        onClick={submit}
        disabled={busy || locked || saved}
      >
        <LockKeyhole size={15} />

        {busy
          ? "Saving prediction…"
          : saved
            ? "Prediction saved"
            : completed
              ? "Match completed"
              : locked
                ? "Prediction window closed"
                : "Lock my prediction"}
      </button>

      {locked && !completed && (
        <p className="inline-hint">
          Predictions lock when the first delivery of an over begins.
        </p>
      )}

      {msg && (
        <p className="form-feedback" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}
