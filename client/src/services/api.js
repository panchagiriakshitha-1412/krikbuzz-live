const API=(import.meta.env.VITE_API_URL||"http://localhost:5002/api").replace(/\/$/,"");
export const WS_BASE=(import.meta.env.VITE_WS_URL||"ws://localhost:5002").replace(/\/$/,"");
export const token=()=>localStorage.getItem("krikbuzz_token");
export async function api(path,options={}){
 const headers={...(options.body?{"Content-Type":"application/json"}:{}),...(options.headers||{})};
 if(token())headers.Authorization=`Bearer ${token()}`;
 let response;
 try{response=await fetch(`${API}${path.startsWith("/")?path:`/${path}`}`,{...options,headers});}
 catch(error){throw new Error(`Cannot reach the Krikbuzz API at ${API}. Make sure the backend is running and VITE_API_URL is correct.`);}
 const contentType=response.headers.get("content-type")||"";
 const data=contentType.includes("application/json")?await response.json().catch(()=>({})):{};
 if(!response.ok)throw new Error(data.error||`Request failed (${response.status})`);
 return data;
}
