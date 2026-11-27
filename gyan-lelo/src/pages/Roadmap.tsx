import { useState,useEffect } from 'react'
import { Plus,Trash2,ChevronDown,ChevronRight,Copy,Check,RotateCcw,BookOpen } from 'lucide-react'
import { Progress,Badge } from '../components/ui'
import { askAI } from '../ai'
type T={id:number;title:string;done:boolean}
type MS={id:number;title:string;weeks:number;description:string;resources:string[];tasks:T[];open:boolean}
type State={goal:string;level:string;hours:number;date:string;summary:string;ms:MS[]}
type Res={title?:string;summary?:string;milestones:{title:string;weeks?:number;description?:string;tasks:string[];resources?:string[]}[]}
const KEY='gl_roadmap_v2'
const levels=['Beginner','Intermediate','Advanced']
let uid=Date.now()
const nid=()=>uid++
const empty:State={goal:'',level:levels[0],hours:8,date:'',summary:'',ms:[]}
const load=():State=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Array.isArray(v.ms)){uid=Math.max(uid,...v.ms.flatMap((m:MS)=>[m.id,...m.tasks.map(t=>t.id)]),0)+1;return{...empty,...v}}}catch{}return empty}
const tpl=():MS[]=>[['HTML & CSS',2],['JavaScript',4],['React',4],['Backend with Node.js',4],['Databases',3],['Deployment & projects',2]].map(([t,w])=>({id:nid(),title:t as string,weeks:w as number,description:'',resources:[],open:true,tasks:[`Learn the basics of ${t}`,`Build a small ${t} exercise`].map(x=>({id:nid(),title:x,done:false}))}))
const today=()=>new Date().toISOString().slice(0,10)
export default function Roadmap(){
 const [s,setS]=useState<State>(load); const [err,setErr]=useState(''); const [busy,setBusy]=useState(false)
 const [drafts,setDrafts]=useState<Record<number,string>>({}); const [copied,setCopied]=useState(false)
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}},[s])
 const {goal,level,hours,date,ms}=s
 const set=(p:Partial<State>)=>setS(x=>({...x,...p}))
 const updM=(id:number,f:(m:MS)=>MS)=>setS(x=>({...x,ms:x.ms.map(m=>m.id===id?f(m):m)}))
 const all=ms.flatMap(m=>m.tasks), doneN=all.filter(t=>t.done).length
 const pct=all.length?Math.round(doneN/all.length*100):0
 const totalWeeks=Math.round(ms.reduce((a,m)=>a+(Number(m.weeks)||0),0)*10)/10
 const weeksLeft=date?Math.ceil((new Date(date).getTime()-Date.now())/(7*864e5)):null
 const guard=()=>doneN===0||confirm('This replaces your current roadmap and its progress. Continue?')
 const gen=async()=>{if(!guard())return;setBusy(true);setErr('')
  try{const r=await askAI<Res>('/api/ai/roadmap',{goal:goal.trim(),level,hoursPerWeek:hours,targetDate:date||undefined})
   set({summary:r.summary||'',ms:r.milestones.map((m,i)=>({id:nid(),title:m.title,weeks:m.weeks??2,description:m.description??'',resources:m.resources??[],open:i===0,tasks:m.tasks.map(t=>({id:nid(),title:t,done:false}))}))});setDrafts({})}
  catch(e:any){setErr(e.message)}finally{setBusy(false)}}
 const asText=()=>[`Learning Roadmap: ${goal||'My goal'}`,`Level: ${level} | ${hours} h/week${date?` | Target: ${date}`:''}`,'',...ms.flatMap((m,i)=>[`${i+1}. ${m.title} (~${m.weeks} wk)`,...m.tasks.map(t=>`   [${t.done?'x':' '}] ${t.title}`),''])].join('\n')
 const label='mb-1 block text-sm font-medium'
 const overdue=date&&date<today()&&pct<100
 return(<div><h1 className="text-3xl">Learning Roadmap</h1><p className="text-mute">Plan milestones and tasks, then tick them off. Progress is saved on this device and follows what you actually complete.</p>
  <div className="clay mt-6 grid gap-4 p-6 md:grid-cols-4 md:items-end">
   <div className="md:col-span-4"><label htmlFor="g" className={label}>Goal</label><input id="g" maxLength={200} value={goal} onChange={e=>set({goal:e.target.value})} className="clay-input" placeholder="e.g. Become a Full-Stack Developer"/></div>
   <div><label htmlFor="lv" className={label}>Your level</label><select id="lv" value={level} onChange={e=>set({level:e.target.value})} className="clay-input">{levels.map(l=><option key={l}>{l}</option>)}</select></div>
   <div><label htmlFor="hr" className={label}>Hours per week</label><input id="hr" type="number" min={1} max={60} value={hours} onChange={e=>set({hours:Math.min(60,Math.max(1,Math.round(Number(e.target.value))||1))})} className="clay-input"/></div>
   <div><label htmlFor="dt" className={label}>Target date <span className="font-normal text-mute">(optional)</span></label><input id="dt" type="date" min={today()} value={date} onChange={e=>set({date:e.target.value})} className="clay-input"/></div>
   <div className="flex gap-2"><button disabled={goal.trim().length<2||busy} onClick={gen} className="clay-btn flex-1">{busy?'Generating…':ms.length?'Regenerate':'Generate with AI'}</button>
    <button disabled={busy} onClick={()=>{if(!guard())return;set({goal:goal||'Full-Stack Developer',summary:'',ms:tpl()});setDrafts({})}} className="clay-btn-soft">Template</button></div></div>
  {err&&<p role="alert" className="mt-3 text-sm font-medium text-bad">{err}</p>}
  {ms.length===0?<p className="clay mt-6 p-8 text-center text-mute">No roadmap yet. Enter a goal and generate one, or start from the template and edit it.</p>:<>
   <div className="clay mt-6 p-5"><div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold"><span>{goal||'Roadmap'} <Badge bg="bg-peach">Editable draft</Badge></span><span>{doneN}/{all.length} tasks · {pct}% complete</span></div>
    <Progress value={pct}/>
    {s.summary&&<p className="mt-3 text-sm text-mute">{s.summary}</p>}
    <p className="mt-2 text-xs text-mute">Estimated length: ~{totalWeeks} weeks at {hours} h/week{weeksLeft!==null&&weeksLeft>0?` · ${weeksLeft} weeks until your target date${totalWeeks>weeksLeft?' (you may need more hours per week)':''}`:''}.{overdue?' Your target date has passed.':''}</p>
    <div className="mt-3 flex flex-wrap gap-2">
     <button onClick={()=>{navigator.clipboard?.writeText(asText());setCopied(true);setTimeout(()=>setCopied(false),1500)}} className="clay-btn-soft flex items-center gap-2 !px-4 !py-2 text-sm">{copied?<><Check size={14}/>Copied</>:<><Copy size={14}/>Copy as text</>}</button>
     <button onClick={()=>setS(x=>({...x,ms:x.ms.map(m=>({...m,tasks:m.tasks.map(t=>({...t,done:false}))}))}))} className="clay-btn-soft flex items-center gap-2 !px-4 !py-2 text-sm"><RotateCcw size={14}/>Reset progress</button>
     <button onClick={()=>{if(confirm('Delete this roadmap?'))set({ms:[],summary:''})}} className="clay-btn-soft flex items-center gap-2 !px-4 !py-2 text-sm"><Trash2 size={14}/>Delete roadmap</button></div></div>
   <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">{ms.map((m,mi)=>{const d=m.tasks.filter(t=>t.done).length,p=m.tasks.length?Math.round(d/m.tasks.length*100):0
    return(<section key={m.id} className="clay p-5">
     <div className="flex items-center gap-2">
      <button aria-label={m.open?'Collapse':'Expand'} aria-expanded={m.open} onClick={()=>updM(m.id,x=>({...x,open:!x.open}))} className="text-mute">{m.open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}</button>
      <span className="font-head text-lg">{mi+1}.</span>
      <input aria-label={`Milestone ${mi+1} title`} value={m.title} onChange={e=>updM(m.id,x=>({...x,title:e.target.value}))} className="min-w-0 flex-1 bg-transparent font-head text-lg outline-none focus:underline"/>
      <button aria-label={`Delete ${m.title}`} onClick={()=>setS(x=>({...x,ms:x.ms.filter(y=>y.id!==m.id)}))} className="text-mute"><Trash2 size={16}/></button></div>
     <div className="mt-2 flex items-center gap-3 text-xs text-mute"><div className="flex-1"><Progress value={p}/></div><span>{d}/{m.tasks.length}</span>
      <label className="flex items-center gap-1">~<input aria-label="Weeks" type="number" min={0.5} max={52} step={0.5} value={m.weeks} onChange={e=>updM(m.id,x=>({...x,weeks:Number(e.target.value)||0}))} className="w-12 rounded-lg bg-bg px-1 py-0.5 text-center"/>wk</label></div>
     {m.open&&<>
      {m.description&&<p className="mt-3 text-sm text-mute">{m.description}</p>}
      <ul className="mt-3 space-y-2">{m.tasks.map(t=><li key={t.id} className="flex items-center gap-3 rounded-2xl bg-bg p-3 text-sm"><input type="checkbox" checked={t.done} aria-label={t.title} onChange={()=>updM(m.id,x=>({...x,tasks:x.tasks.map(z=>z.id===t.id?{...z,done:!z.done}:z)}))}/><span className={`flex-1 ${t.done?'text-mute line-through':''}`}>{t.title}</span>
       <button aria-label="Delete task" onClick={()=>updM(m.id,x=>({...x,tasks:x.tasks.filter(z=>z.id!==t.id)}))} className="text-mute"><Trash2 size={14}/></button></li>)}</ul>
      {m.resources.length>0&&<div className="mt-3 rounded-2xl bg-mint/40 p-3 text-xs"><p className="mb-1 flex items-center gap-1 font-semibold"><BookOpen size={13}/>Suggested resources</p><ul className="list-disc space-y-0.5 pl-4">{m.resources.map((r,i)=><li key={i}>{r}</li>)}</ul></div>}
      <form className="mt-3 flex gap-2" onSubmit={e=>{e.preventDefault();const v=(drafts[m.id]||'').trim();if(!v)return;updM(m.id,x=>({...x,tasks:[...x.tasks,{id:nid(),title:v,done:false}]}));setDrafts(x=>({...x,[m.id]:''}))}}>
       <input aria-label={`New task for ${m.title}`} maxLength={300} value={drafts[m.id]||''} onChange={e=>setDrafts(x=>({...x,[m.id]:e.target.value}))} className="clay-input !py-2" placeholder="Add a task"/><button className="clay-btn !px-3" aria-label="Add task"><Plus size={16}/></button></form></>}
    </section>)})}
    <button onClick={()=>setS(x=>({...x,ms:[...x.ms,{id:nid(),title:'New milestone',weeks:1,description:'',resources:[],open:true,tasks:[]}]}))} className="clay-btn-soft flex items-center justify-center gap-2 p-5"><Plus size={16}/>Add milestone</button></div></>}</div>)}
