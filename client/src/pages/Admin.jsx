import {useState} from "react";import {api} from "../services/api";import {useAuth} from "../context/AuthContext";
export default function Admin(){const {user}=useAuth(),[msg,M]=useState("");async function run(){try{const x=await api("/matches/demo/simulate",{method:"POST",body:"{}"});M(`Created delivery #${x.ball.seq}`);}catch(e){M(e.message);}}
 if(user?.role!=="admin")return <main className="page"><section className="panel">Admin access required.</section></main>;
 return <main className="page"><section className="panel"><span className="eyebrow">CONTROL ROOM</span><h1>Admin dashboard</h1><button className="primary" onClick={run}>Generate one delivery</button><p>{msg}</p></section></main>;
}
