import { Radio, CircleDot } from "lucide-react";
export default function BallFeed({balls=[]}){
 const items=[...balls].slice(-18).reverse();
 return <section className="panel feed-panel"><div className="panel-heading"><div><span className="eyebrow">THE ACTION, BALL BY BALL</span><h3>Live commentary</h3><p>Every delivery as it happens.</p></div><span className="live-feed-pill"><Radio size={13}/> LIVE FEED</span></div>
  {!items.length?<div className="empty-state"><CircleDot size={22}/><b>Waiting for the first delivery</b><span>Ball-by-ball updates will appear here as the demo match runs.</span></div>:<div className="delivery-list">{items.map(b=><article className="delivery-row" key={b.seq}><div className="delivery-over">{Number(b.over||0)+1}.{b.ballInOver||"–"}<small>#{b.seq}</small></div><div className={`delivery-result ${b.wicket?"result-wicket":b.batterRuns===4||b.batterRuns===6?"result-boundary":""}`}>{b.wicket?"W":b.extraType?b.extraType.toUpperCase():b.totalRuns}</div><div className="delivery-copy"><b>{b.wicket?"Wicket!":b.batterRuns===4?"FOUR!":b.batterRuns===6?"SIX!":`${b.totalRuns} run${b.totalRuns===1?"":"s"}`}</b><span>{b.commentary||`${b.batter||"Batter"} · ${b.bowler||"Bowler"}`}</span></div><span className="delivery-meta">{b.batter||""}</span></article>)}</div>}
 </section>;
}
