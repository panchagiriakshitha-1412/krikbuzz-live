import {useState} from "react";import {api} from "../services/api";
export default function AskMatch(){const [q,Q]=useState("Who is the top scorer?"),[a,A]=useState(""),[busy,B]=useState(false);
 async function ask(e){e.preventDefault();B(true);try{A((await api("/matches/demo/ask",{method:"POST",body:JSON.stringify({question:q})})).answer);}catch(x){A(x.message);}finally{B(false);}}
 return <main className="page narrow"><section className="panel"><span className="eyebrow">GEMINI MATCH INTELLIGENCE</span><h1>Ask the Match</h1><p className="muted">Answers use stored match facts and refuse unsupported statistics.</p><form onSubmit={ask}><textarea rows="3" value={q} onChange={e=>Q(e.target.value)}/><button className="primary" disabled={busy}>{busy?"Thinking…":"Ask question"}</button></form>{a&&<div className="answer">{a}</div>}</section></main>;
}
