import {useLiveMatch} from "../hooks/useLiveMatch";
export default function Scorecard(){const {balls,match}=useLiveMatch(),stats={};for(const b of balls){stats[b.batter]||={runs:0,balls:0};stats[b.batter].runs+=b.batterRuns;if(b.legal)stats[b.batter].balls++;}
 return <main className="page"><section className="panel"><span className="eyebrow">MATCH DETAILS</span><h1>Scorecard</h1><p className="muted">{match?.teamA} vs {match?.teamB}</p><div className="table-wrap"><table><thead><tr><th>Batter</th><th>Runs</th><th>Legal balls</th></tr></thead><tbody>{Object.entries(stats).map(([n,s])=><tr key={n}><td>{n}</td><td>{s.runs}</td><td>{s.balls}</td></tr>)}</tbody></table></div></section></main>;
}
