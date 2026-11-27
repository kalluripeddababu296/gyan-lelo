import { createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode } from 'react'
import { api } from './api'
import { useAuth } from './auth/AuthContext'

// Notifications are built from data the app already has: exchange requests and sessions.
export type Notif={id:string;kind:'request'|'reply'|'session'|'cancel';title:string;body:string;to:string;at:number;pinned?:boolean}
type Ex={id:string;direction:'sent'|'received';other_name:string;offered_skill:string;requested_skill:string;status:string;created_at:string|null}
type Se={id:string;skill:string;scheduled_at:string;duration_min:number;status:'scheduled'|'cancelled';is_organizer:boolean;partner_name:string}
type Ctx={items:Notif[];unread:number;isRead:(id:string)=>boolean;markRead:(id:string)=>void;markAllRead:()=>void;loading:boolean;error:string;reload:()=>Promise<void>}
const C=createContext<Ctx>({items:[],unread:0,isRead:()=>true,markRead:()=>{},markAllRead:()=>{},loading:false,error:'',reload:async()=>{}})
export const useNotifications=()=>useContext(C)

const DAY=86_400_000
const readKey=(uid:string)=>`gl_notif_read_${uid}`
const loadRead=(uid:string):Set<string>=>{try{return new Set<string>(JSON.parse(localStorage.getItem(readKey(uid))||'[]'))}catch{return new Set<string>()}}
const saveRead=(uid:string,s:Set<string>)=>{try{localStorage.setItem(readKey(uid),JSON.stringify([...s].slice(-300)))}catch{/* storage unavailable */}}
const fmt=(iso:string)=>new Date(iso).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})

function build(ex:Ex[],se:Se[],now:number):Notif[]{
 const out:Notif[]=[]
 for(const x of ex){
  const at=x.created_at?Date.parse(x.created_at):now
  if(!Number.isFinite(at)||at<now-30*DAY)continue
  if(x.direction==='received'&&x.status==='pending')out.push({id:`ex-${x.id}-pending`,kind:'request',title:`${x.other_name} sent you an exchange request`,body:`They offer ${x.offered_skill} and ask for ${x.requested_skill}.`,to:'/app/exchanges',at})
  else if(x.direction==='sent'&&x.status==='accepted')out.push({id:`ex-${x.id}-accepted`,kind:'reply',title:`${x.other_name} accepted your request`,body:`${x.offered_skill} for ${x.requested_skill}. You can now schedule a session.`,to:'/app/sessions',at})
  else if(x.direction==='sent'&&(x.status==='declined'||x.status==='rejected'))out.push({id:`ex-${x.id}-declined`,kind:'reply',title:`${x.other_name} declined your request`,body:`${x.offered_skill} for ${x.requested_skill}. You can try another partner.`,to:'/app/discover',at})
  else if(x.direction==='received'&&x.status==='cancelled')out.push({id:`ex-${x.id}-cancelled`,kind:'cancel',title:`${x.other_name} cancelled their request`,body:`${x.offered_skill} for ${x.requested_skill}.`,to:'/app/exchanges',at})
 }
 for(const s of se){
  const start=Date.parse(s.scheduled_at),end=start+s.duration_min*60_000
  if(!Number.isFinite(start))continue
  if(s.status==='cancelled'){if(end>now-7*DAY)out.push({id:`se-${s.id}-cancel`,kind:'cancel',title:`Session with ${s.partner_name} was cancelled`,body:`${s.skill}, planned for ${fmt(s.scheduled_at)}.`,to:'/app/sessions',at:start});continue}
  if(end+30*60_000<now)continue // already over
  if(start-now<=DAY){
   const canJoin=now>=start-10*60_000
   out.push({id:`se-${s.id}-soon`,kind:'session',title:`${s.skill} with ${s.partner_name} ${canJoin?'is open to join':'is coming up'}`,body:`${fmt(s.scheduled_at)} · ${s.duration_min} min${canJoin?'. Open Sessions to join.':''}`,to:'/app/sessions',at:start,pinned:true})
  }else if(!s.is_organizer)out.push({id:`se-${s.id}-new`,kind:'session',title:`${s.partner_name} scheduled a session with you`,body:`${s.skill} · ${fmt(s.scheduled_at)}`,to:'/app/sessions',at:start})
 }
 return out.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.at-a.at)}

export function NotificationsProvider({children}:{children:ReactNode}){
 const{session}=useAuth();const uid=session?.user.id??''
 const[ex,setEx]=useState<Ex[]>([]);const[se,setSe]=useState<Se[]>([]);const[loading,setLoading]=useState(true);const[error,setError]=useState('')
 const[now,setNow]=useState(Date.now());const[read,setRead]=useState<Set<string>>(()=>new Set<string>())
 useEffect(()=>{setRead(uid?loadRead(uid):new Set<string>())},[uid])
 const reload=useCallback(async()=>{
  if(!uid)return
  const[a,b]=await Promise.allSettled([api<Ex[]>('GET','/api/exchanges'),api<Se[]>('GET','/api/sessions')])
  if(a.status==='fulfilled')setEx(a.value)
  if(b.status==='fulfilled')setSe(b.value)
  setError(a.status==='rejected'&&b.status==='rejected'?(a.reason as Error).message:'')
  setNow(Date.now());setLoading(false)},[uid])
 useEffect(()=>{
  reload()
  const t=setInterval(reload,60_000)
  const f=()=>{if(document.visibilityState==='visible')reload()}
  document.addEventListener('visibilitychange',f)
  return()=>{clearInterval(t);document.removeEventListener('visibilitychange',f)}},[reload])
 const items=useMemo(()=>build(ex,se,now),[ex,se,now])
 const isRead=useCallback((id:string)=>read.has(id),[read])
 const markRead=useCallback((id:string)=>setRead(p=>{if(p.has(id))return p;const n=new Set(p).add(id);if(uid)saveRead(uid,n);return n}),[uid])
 const markAllRead=useCallback(()=>setRead(p=>{const n=new Set(p);items.forEach(i=>n.add(i.id));if(uid)saveRead(uid,n);return n}),[items,uid])
 const unread=items.filter(i=>!read.has(i.id)).length
 return <C.Provider value={{items,unread,isRead,markRead,markAllRead,loading,error,reload}}>{children}</C.Provider>}
