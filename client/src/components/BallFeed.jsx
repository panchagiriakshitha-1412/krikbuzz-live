import { Radio, CircleDot } from "lucide-react";

export default function BallFeed({ balls = [], match }) {
  const innings = Number(match?.innings || 1);

  const items = [...balls]
    .filter((ball) => Number(ball.innings) === innings)
    .slice(-18)
    .reverse();

  return (
    <section className="panel feed-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">THE ACTION, BALL BY BALL</span>
          <h3>Live commentary</h3>
          <p>Every delivery as it happens.</p>
        </div>

        <span className="live-feed-pill">
          <Radio size={13} /> LIVE FEED
        </span>
      </div>

      {!items.length ? (
        <div className="empty-state">
          <CircleDot size={22} />
          <b>Waiting for the first delivery</b>
          <span>
            Ball-by-ball updates will appear here as the demo match runs.
          </span>
        </div>
      ) : (
        <div className="delivery-list">
          {items.map((ball) => (
            <article className="delivery-row" key={ball.seq}>
              <div className="delivery-over">
                {Number(ball.over || 0)}.{ball.ballInOver || "–"}
                <small>#{ball.seq}</small>
              </div>

              <div
                className={`delivery-result ${
                  ball.wicket
                    ? "result-wicket"
                    : ball.batterRuns === 4 || ball.batterRuns === 6
                    ? "result-boundary"
                    : ""
                }`}
              >
                {ball.wicket
                  ? "W"
                  : ball.extraType
                  ? ball.extraType.toUpperCase()
                  : ball.totalRuns}
              </div>

              <div className="delivery-copy">
                <b>
                  {ball.wicket
                    ? "Wicket!"
                    : ball.batterRuns === 4
                    ? "FOUR!"
                    : ball.batterRuns === 6
                    ? "SIX!"
                    : `${ball.totalRuns} run${ball.totalRuns === 1 ? "" : "s"}`}
                </b>

                <span>
                  {ball.commentary ||
                    `${ball.batter || "Batter"} · ${ball.bowler || "Bowler"}`}
                </span>
              </div>

              <span className="delivery-meta">{ball.batter || ""}</span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
