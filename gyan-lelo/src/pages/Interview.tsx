import { useEffect,useRef,useState } from 'react'
import { Mic,MicOff,Volume2,SkipForward,Clock,Copy,Check } from 'lucide-react'
import { Badge,Progress } from '../components/ui'
import { askAI } from '../ai'

const MODES=['Technical Interview','HR Interview','Project Interview','Behavioural Interview']
const LEVELS=['Fresher','Intermediate','Experienced']
// Offline question sets, used only if the AI is unavailable.
const bank:Record<string,string[]>={
 'Technical Interview':['Explain the difference between a list and a tuple in Python.','What is the time complexity of binary search, and why?','How would you debug a function that returns the wrong result?','What is an API, and how does a REST API work?','What is the difference between a process and a thread?','Explain what a database index is and when you would use one.','What does Big-O notation tell us?','How does HTTP differ from HTTPS?','What is recursion? Give an example.','What is version control and why is it useful?'],
 'HR Interview':['Tell me about yourself.','Why do you want this role?','What are your greatest strengths?','Tell me about a weakness and how you are working on it.','Describe a time you worked in a team and faced a disagreement.','Where do you see yourself in three years?','Why should we hire you?','How do you handle pressure or tight deadlines?','What motivates you?','Do you have any questions for us?'],
 'Project Interview':['Describe a project you are proud of.','What was the hardest technical problem in it?','What would you improve if you rebuilt it?','What was your specific contribution?','Which technologies did you choose, and why?','How did you test it?','How did you split work in your team?','What did you learn from it?','How would it scale to 100x more users?','What went wrong, and how did you fix it?'],
 'Behavioural Interview':['Tell me about a time you had to learn something quickly.','Describe a time you failed and what you learned.','Tell me about a time you led others.','Describe a conflict with a teammate and how you resolved it.','Tell me about a time you missed a deadline.','Describe a time you received difficult feedback.','Tell me about a time you went beyond what was asked.','Describe a decision you made with incomplete information.','Tell me about a time you helped someone else learn.','Describe a time you disagreed with a decision.']}

type Review={score:number;good:string;improve:string}
type Turn={q:string;a:string;skipped:boolean;review?:Review|null}
type Report={overall:number;summary:string;dimensions:Record<'relevance'|'accuracy'|'clarity'|'completeness',number>;strengths:string[];improvements:string[];revision:string[];perQuestion:{score:number;feedback:string;ideal:string}[]}
type Cfg={mode:string;role:string;level:string;focus:string;total:number}

const clamp=(n:number)=>Math.min(10,Math.max(3,Number.isFinite(n)?Math.round(n):5))
const fmt=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`
const scoreCol=(s:number,max=10)=>{const p=s/max;return p>=.7?'text-ok':p>=.4?'text-warn':'text-bad'}
const SR:any=typeof window!=='undefined'?((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition):null
const canSpeak=typeof window!=='undefined'&&'speechSynthesis' in window

export default function Interview(){
 const [cfg,setCfg]=useState<Cfg>({mode:MODES[0],role:'',level:LEVELS[0],focus:'',total:5})
 const [stage,setStage]=useState<'setup'|'run'|'report'>('setup')
 const [turns,setTurns]=useState<Turn[]>([]) // answered questions
 const [q,setQ]=useState('')                 // current question
 const [cur,setCur]=useState('')
 const [busy,setBusy]=useState(false); const [err,setErr]=useState('')
 const [offline,setOffline]=useState(false)
 const [pending,setPending]=useState<Turn|null>(null) // last answer awaiting "Next"
 const [nextQ,setNextQ]=useState<string|null>(null)
 const [report,setReport]=useState<Report|null>(null); const [repErr,setRepErr]=useState('')
 const [sec,setSec]=useState(0); const [listening,setListening]=useState(false); const [copied,setCopied]=useState(false)
 const rec=useRef<any>(null); const baseTxt=useRef('')
 const total=cfg.total, idx=turns.length+(pending?0:1) // 1-based number of current question

 // per-question timer (advisory only)
 useEffect(()=>{if(stage!=='run'||pending||!q)return;setSec(0);const t=setInterval(()=>setSec(s=>s+1),1000);return()=>clearInterval(t)},[stage,pending,q])
 useEffect(()=>()=>{rec.current?.abort?.();window.speechSynthesis?.cancel()},[])

 const stopListen=()=>{rec.current?.stop?.();setListening(false)}
 const toggleListen=()=>{
  if(listening)return stopListen()
  const r=new SR();r.lang='en-IN';r.continuous=true;r.interimResults=true;baseTxt.current=cur?cur.trimEnd()+' ':''
  r.onresult=(e:any)=>{let t='';for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;setCur(baseTxt.current+t)}
  r.onerror=()=>setListening(false);r.onend=()=>setListening(false)
  rec.current=r;try{r.start();setListening(true)}catch{setListening(false)}}
 const speak=(t:string)=>{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-IN';window.speechSynthesis.speak(u)}

 const offlineQ=(n:number)=>bank[cfg.mode][n%bank[cfg.mode].length]
 const history=(t:Turn[])=>t.map(x=>({q:x.q,a:x.a.slice(0,4000),skipped:x.skipped}))
 const body=(t:Turn[])=>({mode:cfg.mode,role:cfg.role.trim(),level:cfg.level,focus:cfg.focus.trim(),total,history:history(t)})

 const start=async()=>{if(busy)return;setBusy(true);setErr('');setOffline(false)
  try{const r=await askAI<{question:string|null}>('/api/ai/interview/next',body([]))
   if(!r.question)throw new Error('The AI did not return a question. Please try again.')
   reset();setQ(r.question);setStage('run')}
  catch(e:any){setErr(e.message)}finally{setBusy(false)}}
 const startOffline=()=>{reset();setOffline(true);setQ(offlineQ(0));setStage('run')}
 function reset(){setTurns([]);setPending(null);setNextQ(null);setCur('');setReport(null);setRepErr('');setErr('')}

 // Submit (or skip) the current answer, then ask the AI for feedback + the next question.
 const submit=async(skip=false)=>{if(busy)return;stopListen();window.speechSynthesis?.cancel()
  const turn:Turn={q,a:skip?'':cur.trim(),skipped:skip||!cur.trim()}
  const all=[...turns,turn];setBusy(true);setErr('')
  if(offline){setTurns(all);setCur('');setPending({...turn,review:null});setNextQ(all.length<total?offlineQ(all.length):null);setBusy(false);return}
  try{const r=await askAI<{review:Review|null;question:string|null}>('/api/ai/interview/next',body(all))
   if(all.length<total&&!r.question)throw new Error('The AI did not return the next question. Please try again.')
   turn.review=r.review;setTurns(all);setCur('');setPending(turn);setNextQ(r.question)}
  catch(e:any){setErr(e.message)}finally{setBusy(false)}}

 const next=()=>{if(nextQ){setQ(nextQ);setNextQ(null);setPending(null);setErr('');return}
  setPending(null);setStage('report');void makeReport(turns)}
 const makeReport=async(t:Turn[])=>{setRepErr('');setReport(null)
  if(offline){setRepErr('AI feedback is unavailable in offline practice mode. Review your answers below.');return}
  try{setReport(await askAI<Report>('/api/ai/interview/report',{mode:cfg.mode,role:cfg.role.trim(),level:cfg.level,focus:cfg.focus.trim(),turns:history(t)}))}
  catch(e:any){setRepErr(e.message)}}
 const endEarly=()=>{if(!window.confirm(turns.length?'End the interview now and get your report?':'End the interview? Nothing has been answered yet.'))return
  stopListen();window.speechSynthesis?.cancel()
  if(!turns.length){setStage('setup');return}
  setPending(null);setNextQ(null);setStage('report');void makeReport(turns)}
 const again=()=>{reset();setStage('setup')}
 const copy=async()=>{if(!report)return
  const txt=[`Mock interview: ${cfg.mode}${cfg.role?` (${cfg.role})`:''} · ${cfg.level}`,`Overall: ${Math.round(report.overall)}/100`,report.summary,'',`Strengths:\n${report.strengths.map(s=>'- '+s).join('\n')}`,`To improve:\n${report.improvements.map(s=>'- '+s).join('\n')}`,`Revise: ${report.revision.join(', ')}`].join('\n')
  try{await navigator.clipboard.writeText(txt);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{}}

 // ---------- SETUP ----------
 if(stage==='setup') return(<div><h1 className="text-3xl">Mock Interview</h1><p className="text-mute">An AI interviewer asks questions that adapt to your answers and scores each one. Practice only, not a hiring verdict.</p>
  <div className="clay mt-6 max-w-xl space-y-4 p-6">
   <div><label htmlFor="m" className="mb-1 block text-sm font-medium">Interview type</label><select id="m" value={cfg.mode} onChange={e=>setCfg({...cfg,mode:e.target.value})} className="clay-input">{MODES.map(k=><option key={k}>{k}</option>)}</select></div>
   <div><label htmlFor="r" className="mb-1 block text-sm font-medium">Target role</label><input id="r" value={cfg.role} maxLength={100} onChange={e=>setCfg({...cfg,role:e.target.value})} className="clay-input" placeholder="Junior Web Developer"/></div>
   <div className="grid grid-cols-2 gap-4">
    <div><label htmlFor="l" className="mb-1 block text-sm font-medium">Your level</label><select id="l" value={cfg.level} onChange={e=>setCfg({...cfg,level:e.target.value})} className="clay-input">{LEVELS.map(k=><option key={k}>{k}</option>)}</select></div>
    <div><label htmlFor="n" className="mb-1 block text-sm font-medium">Questions (3 to 10)</label><input id="n" type="number" min={3} max={10} value={cfg.total} onChange={e=>setCfg({...cfg,total:+e.target.value})} onBlur={()=>setCfg(c=>({...c,total:clamp(c.total)}))} className="clay-input"/></div></div>
   <div><label htmlFor="f" className="mb-1 block text-sm font-medium">Focus topics <span className="font-normal text-mute">(optional)</span></label><input id="f" value={cfg.focus} maxLength={300} onChange={e=>setCfg({...cfg,focus:e.target.value})} className="clay-input" placeholder="e.g. React, SQL, data structures"/></div>
   {err&&<div role="alert" className="rounded-2xl bg-pink p-3 text-sm font-medium text-ink">{err}</div>}
   <div className="flex flex-wrap gap-3"><button disabled={busy} onClick={()=>{setCfg(c=>({...c,total:clamp(c.total)}));void start()}} className="clay-btn flex-1">{busy?'Preparing your interviewer…':'Start interview'}</button>
    {err&&<button onClick={()=>{setCfg(c=>({...c,total:clamp(c.total)}));startOffline()}} className="clay-btn-soft">Use sample questions</button>}</div>
   <p className="text-xs text-mute">Tip: answer out loud using the mic button, or type. Aim for 1 to 2 minutes per answer.</p></div></div>)

 // ---------- REPORT ----------
 if(stage==='report'){
  const dims:[string,number][]=report?Object.entries(report.dimensions):[]
  return(<div className="max-w-2xl"><h1 className="text-3xl">Interview report</h1>
   <p className="text-mute">{cfg.mode}{cfg.role&&` · ${cfg.role}`} · {cfg.level} · {turns.length} of {total} answered</p>
   {offline&&<div className="mt-3"><Badge bg="bg-peach">Sample questions</Badge></div>}
   {!report&&!repErr&&<div className="clay mt-5 p-6 text-center text-mute" role="status">Reviewing your answers… this can take a few seconds.</div>}
   {repErr&&<div role="alert" className="mt-5 rounded-2xl bg-pink p-4 text-sm font-medium">{repErr}{!offline&&<button onClick={()=>void makeReport(turns)} className="clay-btn-soft ml-3">Retry</button>}</div>}
   {report&&<>
    <div className="clay mt-5 p-6"><div className="flex items-center gap-5"><div className="text-center"><p className={`font-head text-5xl font-extrabold ${scoreCol(report.overall,100)}`}>{Math.round(report.overall)}</p><p className="text-xs text-mute">out of 100</p></div><p className="text-sm">{report.summary}</p></div>
     <div className="mt-5 grid gap-3 sm:grid-cols-2">{dims.map(([k,v])=><div key={k}><div className="mb-1 flex justify-between text-sm"><span className="capitalize">{k}</span><span className={`font-semibold ${scoreCol(v)}`}>{v}/10</span></div><Progress value={v*10}/></div>)}</div></div>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
     <div className="clay bg-mint p-5"><h2 className="text-base">Strengths</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{report.strengths.length?report.strengths.map((s,k)=><li key={k}>{s}</li>):<li>Keep practising to build strengths.</li>}</ul></div>
     <div className="clay bg-peach p-5"><h2 className="text-base">To improve</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{report.improvements.map((s,k)=><li key={k}>{s}</li>)}</ul></div></div>
    {report.revision.length>0&&<div className="clay mt-4 bg-lav p-5"><h2 className="text-base">Topics to revise</h2><div className="mt-2 flex flex-wrap gap-2">{report.revision.map((s,k)=><Badge key={k} bg="bg-white">{s}</Badge>)}</div></div>}</>}
   <h2 className="mt-8 text-xl">Question by question</h2>
   {turns.map((t,k)=>{const pq=report?.perQuestion[k]; const sc=pq?.score??t.review?.score
    return(<div key={k} className="clay mt-4 p-5"><div className="flex items-start justify-between gap-3"><p className="font-semibold">{k+1}. {t.q}</p>{sc!==undefined&&<span className={`shrink-0 font-head text-lg font-extrabold ${scoreCol(sc)}`}>{sc}/10</span>}</div>
     <p className="mt-2 whitespace-pre-wrap text-sm text-mute"><span className="font-semibold text-ink">Your answer: </span>{t.skipped?'(skipped)':t.a}</p>
     {(pq?.feedback||t.review?.improve)&&<p className="mt-2 text-sm"><span className="font-semibold">Feedback: </span>{pq?.feedback||t.review?.improve}</p>}
     {pq?.ideal&&<details className="mt-2 text-sm"><summary className="cursor-pointer font-semibold text-deep">See a model answer</summary><p className="mt-1 text-mute">{pq.ideal}</p></details>}</div>)})}
   <div className="mt-6 flex flex-wrap gap-3"><button onClick={again} className="clay-btn">Practise again</button>{report&&<button onClick={copy} className="clay-btn-soft">{copied?<><Check size={16}/>Copied</>:<><Copy size={16}/>Copy summary</>}</button>}</div></div>)}

 // ---------- RUNNING ----------
 const last=pending, isLast=!nextQ&&Boolean(pending)
 return(<div className="max-w-2xl">
  <div className="flex items-center justify-between gap-3"><h1 className="text-3xl">{cfg.mode}</h1>{!pending&&<span className="flex items-center gap-1 text-sm text-mute" aria-label="Time on this question"><Clock size={16}/>{fmt(sec)}</span>}</div>
  <div className="my-4"><Progress value={(pending?turns.length:turns.length+0.5)/total*100}/></div>
  {!last?<div className="clay p-6">
    <div className="flex items-center justify-between"><p className="text-sm text-mute">Question {idx} of {total}{offline&&' · sample set'}</p>{canSpeak&&<button onClick={()=>speak(q)} aria-label="Read question aloud" className="rounded-xl p-2 text-deep hover:bg-lav"><Volume2 size={18}/></button>}</div>
    <p className="mt-1 text-lg font-semibold">{q}</p>
    <label htmlFor="a" className="sr-only">Your answer</label>
    <textarea id="a" rows={7} value={cur} maxLength={4000} onChange={e=>setCur(e.target.value)} className="clay-input mt-4" placeholder={listening?'Listening… speak your answer':'Type your answer…'}/>
    <div className="mt-1 flex justify-between text-xs text-mute"><span>{cur.trim()?cur.trim().split(/\s+/).length:0} words</span><span>{cur.length}/4000</span></div>
    {err&&<div role="alert" className="mt-3 rounded-2xl bg-pink p-3 text-sm font-medium">{err}</div>}
    <div className="mt-4 flex flex-wrap items-center gap-3">
     <button disabled={!cur.trim()||busy} onClick={()=>void submit()} className="clay-btn">{busy?'Reviewing your answer…':'Submit answer'}</button>
     {SR&&<button type="button" disabled={busy} onClick={toggleListen} aria-pressed={listening} className={`clay-btn-soft ${listening?'!bg-pink':''}`}>{listening?<><MicOff size={16}/>Stop</>:<><Mic size={16}/>Speak</>}</button>}
     <button disabled={busy} onClick={()=>void submit(true)} className="clay-btn-soft"><SkipForward size={16}/>Skip</button>
     <button disabled={busy} onClick={endEarly} className="ml-auto text-sm font-medium text-mute underline">End interview</button></div></div>
  :<div className="clay p-6">
    <p className="text-sm text-mute">Question {turns.length} of {total}</p><p className="mt-1 font-semibold">{last!.q}</p>
    {last!.skipped?<p className="mt-3 text-sm text-mute">You skipped this question.</p>
     :last!.review?<div className="mt-4 rounded-2xl bg-lav p-4 text-sm"><p className={`font-head text-2xl font-extrabold ${scoreCol(last!.review.score)}`}>{last!.review.score}/10</p>
       <p className="mt-2"><span className="font-semibold">Went well: </span>{last!.review.good}</p><p className="mt-1"><span className="font-semibold">Improve: </span>{last!.review.improve}</p></div>
      :<p className="mt-3 text-sm text-mute">Answer saved. Feedback is shown in your final report.</p>}
    <div className="mt-5 flex flex-wrap gap-3"><button onClick={next} className="clay-btn">{isLast?'Finish & see report':'Next question'}</button>
     <button onClick={endEarly} className="ml-auto text-sm font-medium text-mute underline">End interview</button></div></div>}
 </div>)}
