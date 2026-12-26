
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Radio,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
  CalendarDays,
  ChevronRight
} from "lucide-react";

import { api } from "../services/api";
import { useLiveMatch } from "../hooks/useLiveMatch";

import Scoreboard from "../components/Scoreboard";
import BallFeed from "../components/BallFeed";
import PredictionCard from "../components/PredictionCard";
import Leaderboard from "../components/Leaderboard";
import ChatBox from "../components/ChatBox";

function formatScores(scores = []) {
  if (!scores.length) return "Score not available";

  return scores.map(score =>
    `${score.r ?? 0}/${score.w ?? 0} (${score.o ?? 0} ov)`
  ).join(" • ");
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

// One horizontal row with two match cards and a View All link.
function MatchSection({
  title,
  matches,
  type,
  selectedId,
  onSelect,
  viewAllPath
}) {
  return (
    <section className={`real-match-section ${type}-section`}>
      <div className="real-section-heading">
        <div className="real-section-title">
          <h2>{title}</h2>
          <span>{matches.length} matches</span>
        </div>

        <Link className="real-view-more" to={viewAllPath}>
          View All <ArrowUpRight size={15} />
        </Link>
      </div>

      {matches.length === 0 ? (
        <p className="real-empty">No matches available right now.</p>
      ) : (
        <div className="real-match-list">
          {matches.slice(0, 2).map(match => {
            const selected = selectedId === match.id;

            return (
              <button
                type="button"
                key={match.id}
                className={`real-match-card ${selected ? "selected" : ""}`}
                onClick={() => onSelect(match, type)}
                aria-pressed={selected}
              >
                <div className="real-match-card-top">
                  <span className={`real-match-tag ${type}`}>
                    {type === "live"
                      ? "LIVE"
                      : type === "upcoming"
                      ? "UPCOMING"
                      : "RESULT"}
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
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { match, balls, connection, error } = useLiveMatch();

  const [realMatches, setRealMatches] = useState({
    live: [],
    upcoming: [],
    completed: []
  });

  const [selectedMatchId, setSelectedMatchId] = useState(null);
  const [selectedType, setSelectedType] = useState("live");

  const [loadingMatches, setLoadingMatches] = useState(true);
  const [matchesError, setMatchesError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const connected = connection === "live";

  // Always derive the selected match from the latest API data.
  const allMatches = [
    ...realMatches.live,
    ...realMatches.upcoming,
    ...realMatches.completed
  ];

  const selectedMatch = allMatches.find(
    item => item.id === selectedMatchId
  );

  async function loadRealMatches(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoadingMatches(true);
      }

      setMatchesError("");

      const data = await api("/cricket/matches");

      const updatedMatches = {
        live: Array.isArray(data.live) ? data.live : [],
        upcoming: Array.isArray(data.upcoming) ? data.upcoming : [],
        completed: Array.isArray(data.completed) ? data.completed : []
      };

      setRealMatches(updatedMatches);

      const updatedAll = [
        ...updatedMatches.live,
        ...updatedMatches.upcoming,
        ...updatedMatches.completed
      ];

      setSelectedMatchId(previous => {
        if (
          previous &&
          !updatedAll.some(item => item.id === previous)
        ) {
          return null;
        }
        return previous;
      });
    } catch (err) {
      setMatchesError(
        err.message || "Unable to load cricket matches."
      );
    } finally {
      setLoadingMatches(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadRealMatches();

    const interval = setInterval(() => {
      loadRealMatches(true);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  function selectMatch(matchData, type) {
    setSelectedMatchId(matchData.id);
    setSelectedType(type);
  }

  return (
    <main className="page match-page">

      {/* MAIN HEADING */}
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            THE MATCH CENTRE
          </div>

          <h1>
            Cricket, <em>in the moment.</em>
          </h1>

          <p>
            Every delivery, every decision, every fan — together in real time.
          </p>
        </div>

        <Link className="ai-shortcut" to="/ask">
          <span className="ai-shortcut-icon">✳</span>
          <span>
            <b>Ask the Match</b>
            <small>Get answers from live match data</small>
          </span>
          <ArrowUpRight size={17} />
        </Link>
      </section>

      {/* REAL CRICKET MATCH CENTRE */}
      <section className="real-cricket-centre">

        <div className="real-cricket-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-line" />
              REAL CRICKET
            </div>

            <h2>Matches around the world</h2>
            <p>Follow live action, upcoming fixtures and recent results.</p>
          </div>

          <button
            className="real-refresh-button"
            type="button"
            onClick={() => loadRealMatches(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={15}
              className={refreshing ? "refresh-spinning" : ""}
            />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>

        {matchesError && (
          <div className="error-banner" role="alert">
            <WifiOff size={17} />
            <div>
              <b>Unable to load real cricket matches</b>
              <span>{matchesError}</span>
            </div>
            <button
              type="button"
              onClick={() => loadRealMatches(true)}
              aria-label="Retry loading matches"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        {loadingMatches ? (
          <div className="real-loading" aria-live="polite">
            <RefreshCw size={20} className="refresh-spinning" />
            <p>Loading cricket matches...</p>
          </div>
        ) : (
          <>
            <div className="real-match-sections">

              <MatchSection
                title="Live Matches"
                matches={realMatches.live}
                type="live"
                selectedId={selectedMatchId}
                onSelect={selectMatch}
                viewAllPath="/matches/live"
              />

              <MatchSection
                title="Upcoming Matches"
                matches={realMatches.upcoming}
                type="upcoming"
                selectedId={selectedMatchId}
                onSelect={selectMatch}
                viewAllPath="/matches/upcoming"
              />

              <MatchSection
                title="Recent Results"
                matches={realMatches.completed}
                type="completed"
                selectedId={selectedMatchId}
                onSelect={selectMatch}
                viewAllPath="/matches/recent"
              />

            </div>

            {/* SELECTED MATCH OVERVIEW */}
            {selectedMatch && (
              <section className="real-match-overview">
                <div className="real-overview-top">
                  <div>
                    <span className={`real-match-tag ${selectedType}`}>
                      {selectedType === "live"
                        ? "LIVE MATCH"
                        : selectedType === "upcoming"
                        ? "UPCOMING MATCH"
                        : "COMPLETED MATCH"}
                    </span>

                    <h2>
                      {selectedMatch.teams?.join(" vs ") ||
                        "Match overview"}
                    </h2>
                  </div>

                  <button
                    type="button"
                    className="real-close-button"
                    onClick={() => setSelectedMatchId(null)}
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
                  <Radio size={15} />
                  This overview uses real cricket provider data.
                  Ball-by-ball updates and predictions are not available
                  for this external match in the current version.
                </p>
              </section>
            )}
          </>
        )}
      </section>

      {/* EXISTING DEMO MATCH CENTRE */}
      <section className="demo-match-centre">

        <div className="match-toolbar">
          <div className="match-label">
            <Activity size={16} />
            <span>INTERACTIVE DEMO MATCH</span>
            <span className="toolbar-divider" />
            <span className="muted-inline">DEMO · T20</span>
          </div>

          <div
            className={`connection-state ${
              connected ? "is-live" : "is-waiting"
            }`}
          >
            <i />
            {connected
              ? "LIVE CONNECTION"
              : connection?.toUpperCase() || "CONNECTING"}
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <WifiOff size={17} />
            <div>
              <b>We couldn't reach the demo match server</b>
              <span>
                {error}. Start the backend and verify its database connection.
              </span>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              aria-label="Retry connection"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        {!match ? (
          <section className="score-skeleton" aria-live="polite">
            <div className="skeleton-line wide" />
            <div className="skeleton-line short" />
            <p>
              {error
                ? "Demo match data is unavailable."
                : "Connecting to the demo match..."}
            </p>
          </section>
        ) : (
          <Scoreboard match={match} balls={balls} />
        )}

        <div className="match-facts">
          <div>
            <span className="fact-icon"><Radio size={15} /></span>
            <span>
              <b>Ball-by-ball</b>
              <small>Live demo delivery updates</small>
            </span>
          </div>

          <div>
            <span className="fact-icon"><ShieldCheck size={15} /></span>
            <span>
              <b>Fan predictions</b>
              <small>One prediction per over</small>
            </span>
          </div>

          <div>
            <span className="fact-icon"><Wifi size={15} /></span>
            <span>
              <b>Live sync</b>
              <small>Reconnect and catch up</small>
            </span>
          </div>
        </div>

        <div className="content-grid">
          <div className="stack">
            <BallFeed balls={balls} match={match} />
            <ChatBox />
          </div>

          <aside className="stack">
            {match && (
              <PredictionCard
               match={match}
               legalBalls={match.legalBalls}
                balls={balls}
              />
            )}
            <Leaderboard />
          </aside>
        </div>

      </section>
    </main>
  );
}
