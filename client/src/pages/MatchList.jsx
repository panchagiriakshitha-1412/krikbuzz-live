
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  RefreshCw,
  WifiOff
} from "lucide-react";
import { api } from "../services/api";

const PAGE_CONFIG = {
  live: {
    title: "Live Matches",
    subtitle: "Follow matches happening around the world.",
    tag: "LIVE"
  },
  upcoming: {
    title: "Upcoming Matches",
    subtitle: "Explore upcoming fixtures and schedules.",
    tag: "UPCOMING"
  },
  completed: {
    title: "Recent Results",
    subtitle: "Catch up on completed matches and results.",
    tag: "RESULT"
  }
};

function formatScores(scores = []) {
  if (!scores.length) return "Score not available";

  return scores
    .map(score => `${score.r ?? 0}/${score.w ?? 0} (${score.o ?? 0} ov)`)
    .join(" • ");
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export default function MatchList({ type = "live" }) {
  const config = PAGE_CONFIG[type] || PAGE_CONFIG.live;

  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadMatches(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await api("/cricket/matches");
      const list = Array.isArray(data[type]) ? data[type] : [];

      setMatches(list);

      setSelectedMatch(previous =>
        previous
          ? list.find(match => match.id === previous.id) || null
          : null
      );
    } catch (err) {
      setError(err.message || "Unable to load matches.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadMatches();

    const interval = setInterval(() => {
      loadMatches(true);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [type]);

  return (
    <main className="page match-page">
      <section className="real-cricket-centre">
        <div className="real-cricket-heading">
          <div>
            <Link to="/" className="real-view-more">
              <ArrowLeft size={15} />
              Match Centre
            </Link>

            <div className="eyebrow" style={{ marginTop: 20 }}>
              <span className="eyebrow-line" />
              REAL CRICKET
            </div>

            <h2>{config.title}</h2>
            <p>{config.subtitle}</p>
          </div>

          <button
            className="real-refresh-button"
            type="button"
            onClick={() => loadMatches(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={15}
              className={refreshing ? "refresh-spinning" : ""}
            />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <WifiOff size={17} />
            <div>
              <b>Unable to load matches</b>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadMatches(true)}
              aria-label="Retry loading matches"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="real-loading" aria-live="polite">
            <RefreshCw size={20} className="refresh-spinning" />
            <p>Loading matches...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="real-empty">
            <h3>No {config.title.toLowerCase()} available</h3>
            <p>Check again later for updated cricket matches.</p>
          </div>
        ) : (
          <>
            <div className="real-match-list">
              {matches.map(match => (
                <button
                  type="button"
                  key={match.id}
                  className={`real-match-card ${
                    selectedMatch?.id === match.id ? "selected" : ""
                  }`}
                  onClick={() =>
                    setSelectedMatch(previous =>
                      previous?.id === match.id ? null : match
                    )
                  }
                  aria-pressed={selectedMatch?.id === match.id}
                >
                  <div className="real-match-card-top">
                    <span className={`real-match-tag ${type}`}>
                      {config.tag}
                    </span>

                    <span className="real-match-format">
                      {match.matchType?.toUpperCase() || "CRICKET"}
                    </span>
                  </div>

                  <h3>
                    {match.teams?.join(" vs ") || "Teams unavailable"}
                  </h3>

                  <p className="real-match-score">
                    {formatScores(match.score)}
                  </p>

                  <p className="real-match-status">
                    {match.status || "Match details unavailable"}
                  </p>

                  <div className="real-match-card-bottom">
                    <span>
                      <CalendarDays size={13} />
                      {formatDate(match.dateTimeGMT || match.date)}
                    </span>
                    <ChevronRight size={17} />
                  </div>
                </button>
              ))}
            </div>

            {selectedMatch && (
              <section className="real-match-overview">
                <div className="real-overview-top">
                  <div>
                    <span className={`real-match-tag ${type}`}>
                      {config.tag} MATCH
                    </span>

                    <h2>
                      {selectedMatch.teams?.join(" vs ") ||
                        "Match overview"}
                    </h2>
                  </div>

                  <button
                    type="button"
                    className="real-close-button"
                    onClick={() => setSelectedMatch(null)}
                  >
                    Close
                  </button>
                </div>

                <div className="real-overview-score">
                  {formatScores(selectedMatch.score)}
                </div>

                <p className="real-overview-status">
                  {selectedMatch.status || "Status unavailable"}
                </p>

                <div className="real-overview-details">
                  <div>
                    <span>Format</span>
                    <b>
                      {selectedMatch.matchType?.toUpperCase() || "N/A"}
                    </b>
                  </div>

                  <div>
                    <span>Date</span>
                    <b>
                      {formatDate(
                        selectedMatch.dateTimeGMT || selectedMatch.date
                      )}
                    </b>
                  </div>

                  <div>
                    <span>Venue</span>
                    <b>{selectedMatch.venue || "Not available"}</b>
                  </div>
                </div>

                <p className="real-data-note">
                  This overview uses real cricket provider data. Live
                  ball-by-ball details are not available for this external
                  match in the current version.
                </p>
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}
