import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { supabase } from '../supabase'
import { Sparkles,CalendarDays,CheckCircle2,BookOpen } from 'lucide-react'
import { IconBox } from '../components/ui'
import { tools } from '../data'
type Se={id:string;skill:string;scheduled_at:string;duration_min:number;status:'scheduled'|'cancelled'}
type Ex={id:string;status:string}
const isDone=(s:Se)=>Date.parse(s.scheduled_at)+s.duration_min*60_000+30*60_000<Date.now() // same rule as Sessions/Progress pages
export default function Dashboard(){
 const{profile}=useAuth();const first=profile?.full_name.split(' ')[0]||'there'
 const h=new Date().getHours(); const greet=h<12?'Good morning':h<18?'Good afternoon':'Good evening'
 const[se,setSe]=useState<Se[]|null>(null);const[ex,setEx]=useState<Ex[]|null>(null);const[mats,setMats]=useState<number|null>(null)
 useEffect(()=>{(async()=>{
  const[a,b,c]=await Promise.allSettled([api<Se[]>('GET','/api/sessions'),api<Ex[]>('GET','/api/exchanges'),supabase.from('materials').select('id',{count:'exact',head:true})])
  if(a.status==='fulfilled')setSe(a.value)
  if(b.status==='fulfilled')setEx(b.value)
  if(c.status==='fulfilled'&&!c.value.error)setMats(c.value.count??0)})()},[])
 const live=(se??[]).filter(s=>s.status==='scheduled')
 const upcoming=live.filter(s=>!isDone(s)).sort((x,y)=>Date.parse(x.scheduled_at)-Date.parse(y.scheduled_at))
 const done=live.filter(isDone).length
 const active=(ex??[]).filter(x=>x.status==='accepted').length
 const v=(x:number|null)=>x===null?'-':String(x)
 const stats=[[Sparkles,'Active Exchanges',v(ex&&active),'bg-lav'],[CalendarDays,'Upcoming Sessions',v(se&&upcoming.length),'bg-pink'],[CheckCircle2,'Completed Sessions',v(se&&done),'bg-mint'],[BookOpen,'Study Materials',v(mats),'bg-peach']] as const
 return(<div className="space-y-6">
  <div><h1 className="text-3xl">{greet}, {first}!</h1><p className="text-mute">What would you like to learn today?</p></div>
  <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{stats.map(([I,l,val,bg])=><div key={l} className={`clay ${bg} flex items-center gap-3 p-4`}><IconBox icon={I} bg="bg-white" size={44}/><div><p className="text-xs text-mute">{l}</p><p className="font-head text-xl font-extrabold">{val}</p></div></div>)}</div>
  <div className="grid gap-6 xl:grid-cols-3">
   <section className="clay p-6 xl:col-span-2"><h2 className="text-lg">AI Quick Actions</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{tools.filter(t=>!t.path.startsWith('/')).slice(0,4).map(t=><Link key={t.name} to={`/app/ai/${t.path}`} className={`clay-lift rounded-2xl p-3 text-sm font-semibold ${t.bg}`}>{t.name}</Link>)}</div></section>
   <section className="clay p-6"><h2 className="text-lg">Learning Partners</h2><p className="mt-4 rounded-2xl bg-bg p-4 text-sm text-mute">Find people to swap skills with.</p><Link to="/app/discover" className="clay-btn mt-3 w-full !py-2">Discover partners</Link></section>
   <section className="clay p-6 xl:col-span-3"><div className="flex justify-between"><h2 className="text-lg">Upcoming Sessions</h2><Link to="/app/sessions" className="text-sm font-semibold text-deep">View all</Link></div>
    {upcoming.length?<ul className="mt-4 space-y-2">{upcoming.slice(0,3).map(s=><li key={s.id} className="flex justify-between rounded-2xl bg-bg p-4 text-sm"><span className="font-semibold">{s.skill}</span><span className="text-mute">{new Date(s.scheduled_at).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})} • {s.duration_min} min</span></li>)}</ul>
    :<p className="mt-4 rounded-2xl bg-bg p-4 text-sm text-mute">No sessions yet. Request an exchange to schedule one.</p>}</section>
  </div></div>)}
