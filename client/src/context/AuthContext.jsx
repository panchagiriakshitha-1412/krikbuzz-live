import {createContext,useContext,useState} from "react";import {api} from "../services/api";
const C=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem("krikbuzz_user"));}catch{return null;}});
 async function auth(path,body){const x=await api(path,{method:"POST",body:JSON.stringify(body)});localStorage.setItem("krikbuzz_token",x.token);localStorage.setItem("krikbuzz_user",JSON.stringify(x.user));setUser(x.user);}
 function logout(){localStorage.removeItem("krikbuzz_token");localStorage.removeItem("krikbuzz_user");setUser(null);}
 return <C.Provider value={{user,login:b=>auth("/auth/login",b),signup:b=>auth("/auth/signup",b),logout}}>{children}</C.Provider>;
}
export const useAuth=()=>useContext(C);
