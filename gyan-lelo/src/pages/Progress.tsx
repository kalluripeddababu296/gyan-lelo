import { useCallback,useEffect,useMemo,useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck,Clock,Repeat,BookOpen,Flame,ClipboardCheck } from 'lucide-react'
import { api } from '../api'
import { supabase } from '../supabase'
import { useAuth } from '../auth/AuthContext'
import { IconBox,Progress as Bar } from '../components/ui'
import { loadQuizzes } from '../activity'
type Se={id:string;skill:string;scheduled_at:string;duration_min:number;status:'scheduled'|'cancelled'}
type Ex={id:string;status:string}
const WEEK=7*86_400_000
const weekStart=(t:number)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()} // Monday
export default function ProgressPage(){
 const{session}=useAuth();const uid=session?.user.id??''
 const[se,setSe]=useState<Se[]>([]);const[ex,setEx]=useState<Ex[]>([]);const[mats,setMats]=useState<number|null>(null)
 const[loading,setLoading]=useState(true);const[err,setErr]=useState('')
 const load=useCallback(async()=>{
  setLoading(true)
  const[a,b,c]=await Promise.allSettled([api<Se[]>('GET','/api/sessions'),api<Ex[]>('GET','/api/exchanges'),supabase.from('materials').select('id',{count:'exact',head:true})])
  if(a.status==='fulfilled')setSe(a.value)
  if(b.status==='fulfilled')setEx(b.value)
  if(c.status==='fulfilled'&&!c.value.error)setMats(c.value.count??0)
  setErr(a.status==='rejected'&&b.status==='rejected'?(a.reason as Error).message:'')
  setLoading(false)},[])
 useEffect(()=>{load()},[load])
 const quizzes=useMemo(()=>uid?loadQuizzes(uid):[],[uid])
 const d=useMemo(()=>{
  const now=Date.now()
  const done=se.filter(s=>s.status==='scheduled'&&Date.parse(s.scheduled_at)+s.duration_min*60_000+30*60_000<now) // same rule as the Sessions page
  const upcoming=se.filter(s=>s.status==='scheduled'&&!done.includes(s)).length
  const minutes=done.reduce((n,s)=>n+s.duration_min,0)
  const thisWeek=weekStart(now)
  const weeks=Array.from({length:8},(_,i)=>{const t=thisWeek-(7-i)*WEEK;return{t,n:done.filter(s=>{const x=Date.parse(s.scheduled_at);return x>=t&&x<t+WEEK}).length}})
  let streak=0;for(let i=weeks.length-1;i>=0;i--){if(weeks[i].n>0)streak++;else if(i===weeks.length-1)continue;else break}
  const bySkill=Object.entries(done.reduce<Record<string,number>>((m,s)=>{m[s.skill]=(m[s.skill]||0)+1;return m},{})).sort((a,b)=>b[1]-a[1]).slice(0,6)
  return{done:done.length,upcoming,hours:Math.round(minutes/6)/10,weeks,streak,bySkill,maxWeek:Math.max(1,...weeks.map(w=>w.n)),maxSkill:Math.max(1,...bySkill.map(s=>s[1]))}},[se])
 const accepted=ex.filter(x=>x.status==='accepted').length,pending=ex.filter(x=>x.status==='pending').length
 const avg=quizzes.length?Math.round(quizzes.reduce((n,q)=>n+q.score/q.total*100,0)/quizzes.length):null
 const best=quizzes.length?Math.max(...quizzes.map(q=>Math.round(q.score/q.total*100))):null
 const stats=[[CalendarCheck,'Sessions completed',String(d.done),'bg-mint'],[Clock,'Hours learned',String(d.hours),'bg-lav'],[Flame,'Week streak',String(d.streak),'bg-peach'],[Repeat,'Active exchanges',String(accepted),'bg-sky'],[BookOpen,'Study materials',mats===null?'-':String(mats),'bg-pink'],[ClipboardCheck,'Quiz average',avg===null?'-':`${avg}%`,'bg-lav']] as const
 return(<div className="space-y-6">
  <div><h1 className="text-3xl">Progress</h1><p className="text-mute">Your learning activity, based on your sessions, exchanges and quizzes.</p></div>
  {err&&<div role="alert" className="rounded-2xl bg-pink p-4 text-sm font-medium text-ink">{err}<button onClick={load} className="clay-btn-soft ml-3 !px-3 !py-1">Retry</button></div>}
  <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{stats.map(([I,l,v,bg])=><div key={l} className={`clay ${bg} flex items-center gap-3 p-4`}><IconBox icon={I} bg="bg-white" size={44}/><div><p className="text-xs text-mute">{l}</p><p className="font-head text-xl font-extrabold">{loading?'…':v}</p></div></div>)}</div>
  <div className="grid gap-6 xl:grid-cols-2">
   <section className="clay p-6"><h2 className="text-lg">Sessions per week</h2><p className="text-xs text-mute">Last 8 weeks, completed sessions only</p>
    <div className="mt-4 flex h-40 items-end gap-2" role="img" aria-label="Completed sessions per week for the last 8 weeks">{d.weeks.map(w=><div key={w.t} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-xs font-semibold">{w.n}</span><div className="w-full rounded-t-xl bg-brand/80" style={{height:`${Math.max(4,w.n/d.maxWeek*100)}%`}}/></div>)}</div>
    <div className="mt-1 flex gap-2">{d.weeks.map(w=><span key={w.t} className="flex-1 text-center text-[10px] text-mute">{new Date(w.t).toLocaleDateString([],{day:'numeric',month:'short'})}</span>)}</div>
    {!loading&&!d.done&&<p className="mt-4 rounded-2xl bg-bg p-4 text-sm text-mute">No completed sessions yet. <Link to="/app/sessions" className="font-semibold text-deep">Schedule one</Link> with an accepted partner.</p>}</section>
   <section className="clay p-6"><h2 className="text-lg">Skills practised</h2><p className="text-xs text-mute">Completed sessions by skill</p>
    {d.bySkill.length?<ul className="mt-4 space-y-3">{d.bySkill.map(([s,n])=><li key={s}><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{s}</span><span className="text-mute">{n} session{n>1?'s':''}</span></div><Bar value={n/d.maxSkill*100}/></li>)}</ul>
    :<p className="mt-4 rounded-2xl bg-bg p-4 text-sm text-mute">Skills you practise in sessions will be listed here.</p>}</section>
   <section className="clay p-6"><h2 className="text-lg">Exchanges</h2>
    <div className="mt-4 grid grid-cols-3 gap-3 text-center"><div className="rounded-2xl bg-bg p-3"><p className="font-head text-2xl font-extrabold">{ex.length}</p><p className="text-xs text-mute">Total</p></div><div className="rounded-2xl bg-bg p-3"><p className="font-head text-2xl font-extrabold">{accepted}</p><p className="text-xs text-mute">Accepted</p></div><div className="rounded-2xl bg-bg p-3"><p className="font-head text-2xl font-extrabold">{pending}</p><p className="text-xs text-mute">Pending</p></div></div>
    <p className="mt-4 text-sm text-mute">{d.upcoming} upcoming session{d.upcoming===1?'':'s'}. <Link to="/app/exchanges" className="font-semibold text-deep">View exchanges</Link></p></section>
   <section className="clay p-6"><h2 className="text-lg">Quiz scores</h2>
    {quizzes.length?<><p className="text-xs text-mute">{quizzes.length} attempt{quizzes.length>1?'s':''} · best {best}% · saved on this device</p>
     <ul className="mt-4 space-y-2">{[...quizzes].reverse().slice(0,5).map((q,i)=>{const p=Math.round(q.score/q.total*100);return<li key={i} className="rounded-2xl bg-bg p-3"><div className="flex justify-between gap-3 text-sm"><span className="truncate font-medium">{q.label}</span><span className="shrink-0 font-semibold">{q.score}/{q.total} · {p}%</span></div><div className="mt-2"><Bar value={p}/></div><p className="mt-1 text-xs text-mute">{q.difficulty} · {new Date(q.at).toLocaleDateString()}</p></li>})}</ul></>
    :<p className="mt-4 rounded-2xl bg-bg p-4 text-sm text-mute">Finish a quiz in the <Link to="/app/ai/quiz" className="font-semibold text-deep">Quiz Generator</Link> and your scores will show up here. The sample quiz is not counted.</p>}</section>
  </div></div>)}
