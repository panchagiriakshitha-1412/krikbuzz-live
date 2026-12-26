import { Shield, Zap, Target } from "lucide-react";

export default function Scoreboard({ match, balls = [] }) {
  if (!match) {
    return (
      <section className="score-panel score-loading" aria-label="Loading score">
        <div className="skeleton-line wide" />
        <div className="skeleton-line short" />
      </section>
    );
  }

  const legal = Number(match.legalBalls || 0);
  const score = Number(match.score || 0);
  const wickets = Number(match.wickets || 0);
  const innings = Number(match.innings || 1);

  const overs = `${Math.floor(legal / 6)}.${legal % 6}`;
  const crr = legal ? (score / (legal / 6)).toFixed(2) : "0.00";

  const currentInningsBalls = balls.filter(
    (ball) => Number(ball.innings) === innings
  );

  const recent = currentInningsBalls.slice(-6);

  return (
    <section className="score-panel" aria-label="Live match score">
      <div className="score-panel-top">
        <div className="live-match-tag">
          <i /> LIVE <span>·</span> DEMO MATCH
        </div>
        <span className="format-tag">T20 · INNINGS {innings}</span>
      </div>

      <div className="score-main">
        <div className="team-block">
          <div className="team-crest india-crest">
            {(match.currentBattingTeam || match.teamA || "I").slice(0, 1)}
          </div>
          <div>
            <small>BATTING NOW</small>
            <h2>{match.currentBattingTeam || match.teamA || "Team A"}</h2>
            <span className="team-caption">Batting side</span>
          </div>
        </div>

        <div className="score-centre">
          <div className="score-number">
            {score}<span>/{wickets}</span>
          </div>
          <div className="overs-line">
            {overs} <span>OVERS</span>
          </div>
        </div>

        <div className="team-block team-away">
          <div className="team-crest aus-crest">
            {(match.currentBowlingTeam || match.teamB || "A").slice(0, 1)}
          </div>
          <div>
            <small>BOWLING</small>
            <h2>{match.currentBowlingTeam || match.teamB || "Team B"}</h2>
            <span className="team-caption">Bowling side</span>
          </div>
        </div>
      </div>

      <div className="score-bottom">
        <div className="score-stat">
          <Zap size={15} />
          <span>Run rate</span>
          <b>{crr}</b>
        </div>

        <div className="score-stat">
          <Target size={15} />
          <span>Legal balls</span>
          <b>{legal}</b>
        </div>

        <div className="score-stat">
          <Shield size={15} />
          <span>Wickets</span>
          <b>{wickets}/10</b>
        </div>

        <div className="last-balls">
          <span>LAST 6</span>
          <div>
            {recent.length
              ? recent.map((ball, index) => (
                  <b
                    key={ball.seq || index}
                    className={ball.wicket ? "ball-w" : ""}
                  >
                    {ball.wicket ? "W" : ball.totalRuns}
                  </b>
                ))
              : <small>Waiting for deliveries</small>}
          </div>
        </div>
      </div>
    </section>
  );
}
