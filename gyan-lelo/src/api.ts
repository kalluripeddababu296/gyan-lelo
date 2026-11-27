import { supabase } from './supabase'
export async function api<T=any>(method:'GET'|'POST'|'PUT',path:string,body?:unknown):Promise<T>{
 const base=import.meta.env.VITE_API_URL as string|undefined
 if(!base) throw new Error('Backend is not connected. Add VITE_API_URL to the frontend .env file and start the backend.')
 const{data}=await supabase.auth.getSession()
 let r:Response
 try{r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(data.session?{Authorization:`Bearer ${data.session.access_token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)})}
 catch{throw new Error('Cannot reach the backend. Is it running on '+base+'?')}
 if(!r.ok){const e=await r.json().catch(()=>null);throw new Error([e?.error||`Request failed (${r.status}).`,...(e?.details??[])].join(' '))}
 return r.json()}
