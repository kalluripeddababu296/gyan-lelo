import { useEffect,useState } from 'react'
import { Badge,Progress } from '../components/ui'
import DocInput from '../components/DocInput'
import { useAuth } from '../auth/AuthContext'
import { saveQuiz } from '../activity'
import { askAI,docPayload,peekDoc,passDoc,MIN_TEXT,type Doc } from '../ai'
type Q={q:string;options:string[];answer:number;why:string;page?:string}
const demo:Q[]=[
 {q:'Which keyword defines a function in Python?',options:['func','def','function','lambda only'],answer:1,why:'Python functions start with def.'},
 {q:'What does len([1,2,3]) return?',options:['2','3','4','Error'],answer:1,why:'The list has three items.'},
 {q:'Which type is immutable?',options:['list','dict','tuple','set'],answer:2,why:'Tuples cannot be changed after creation.'},
 {q:'What does a for loop do?',options:['Repeats a block for each item','Defines a class','Imports a module','Stops the program'],answer:0,why:'It iterates over a sequence.'}]
const clamp=(n:number)=>Math.min(20,Math.max(3,Number.isFinite(n)?Math.round(n):5))
export default function Quiz(){
 const{session}=useAuth()
 const [qs,setQs]=useState<Q[]|null>(null); const [i,setI]=useState(0); const [a,setA]=useState<number[]>([]); const [done,setDone]=useState(false)
 const [src,setSrc]=useState<'topic'|'doc'>(()=>peekDoc()?'doc':'topic'); const [doc,setDoc]=useState<Doc|null>(()=>peekDoc())
 const [topic,setTopic]=useState(''); const [n,setN]=useState(5); const [diff,setDiff]=useState('Medium'); const [err,setErr]=useState(''); const [busy,setBusy]=useState(false); const [isDemo,setIsDemo]=useState(false)
 useEffect(()=>{passDoc(null)},[]) // the handed-over document is consumed once
 useEffect(()=>{if(!done||!qs||isDemo||!session)return;saveQuiz(session.user.id,{label:src==='topic'?(topic.trim()||'Quiz'):'PDF / notes',score:qs.filter((q,k)=>a[k]===q.answer).length,total:qs.length,difficulty:diff,at:Date.now()})},[done]) // record finished quizzes for the Progress page
 const start=(q:Q[],d:boolean)=>{setQs(q);setA([]);setI(0);setDone(false);setIsDemo(d)}
 const ready=src==='topic'?topic.trim().length>=2:Boolean(doc&&(doc.kind==='pdf'||doc.text.trim().length>=MIN_TEXT))
 const gen=async()=>{if(busy)return;setBusy(true);setErr('')
  try{const opts={count:clamp(n),difficulty:diff}
   const r=src==='topic'?await askAI<{questions:Q[]}>('/api/ai/quiz',{topic:topic.trim(),...opts}):await askAI<{questions:Q[]}>('/api/ai/doc/quiz',{...await docPayload(doc!),...opts})
   start(r.questions,false)}catch(e:any){setErr(e.message)}finally{setBusy(false)}}
 const tabCls=(t:string)=>`flex-1 rounded-2xl px-4 py-2 text-sm font-semibold ${src===t?'bg-lav text-deep':'text-mute'}`
 if(!qs) return(<div><h1 className="text-3xl">Quiz Generator</h1><p className="text-mute">Create practice quizzes from a topic, a PDF or your own notes.</p>
  <div className="clay mt-6 max-w-2xl space-y-4 p-6">
   <div role="tablist" aria-label="Quiz source" className="flex gap-2 rounded-2xl bg-bg p-1"><button role="tab" aria-selected={src==='topic'} className={tabCls('topic')} onClick={()=>{setSrc('topic');setErr('')}}>From a topic</button><button role="tab" aria-selected={src==='doc'} className={tabCls('doc')} onClick={()=>{setSrc('doc');setErr('')}}>From a PDF or notes</button></div>
   {src==='topic'
    ?<div><label htmlFor="t" className="mb-1 block text-sm font-medium">Topic</label><input id="t" value={topic} maxLength={300} onChange={e=>setTopic(e.target.value)} onKeyDown={e=>e.key==='Enter'&&ready&&gen()} className="clay-input" placeholder="e.g. Python loops"/></div>
    :<DocInput value={doc} onChange={d=>{setDoc(d);setErr('')}}/>}
   <div className="grid grid-cols-2 gap-4"><div><label htmlFor="n" className="mb-1 block text-sm font-medium">Questions (3 to 20)</label><input id="n" type="number" min={3} max={20} value={n} onChange={e=>setN(+e.target.value)} onBlur={()=>setN(clamp(n))} className="clay-input"/></div>
   <div><label htmlFor="d" className="mb-1 block text-sm font-medium">Difficulty</label><select id="d" value={diff} onChange={e=>setDiff(e.target.value)} className="clay-input"><option>Easy</option><option>Medium</option><option>Hard</option></select></div></div>
   {err&&<div role="alert" className="rounded-2xl bg-pink p-3 text-sm font-medium text-ink">{err}</div>}
   <div className="flex flex-wrap gap-3"><button disabled={!ready||busy} onClick={gen} className="clay-btn">{busy?(src==='doc'?'Generating… this can take up to a minute':'Generating…'):'Generate with AI'}</button>{src==='topic'&&<button onClick={()=>start(demo,true)} className="clay-btn-soft">Try the sample quiz</button>}</div></div></div>)
 if(done){const s=qs.filter((q,k)=>a[k]===q.answer).length
  return(<div className="max-w-2xl"><h1 className="text-3xl">Results</h1>{isDemo&&<Badge bg="bg-peach">Sample quiz</Badge>}
   <div className="clay mt-6 p-6 text-center"><p className="font-head text-5xl font-extrabold text-brand">{s}/{qs.length}</p><p className="text-mute">{Math.round(s/qs.length*100)}% correct</p></div>
   {qs.map((q,k)=><div key={k} className="clay mt-4 p-5"><p className="font-semibold">{k+1}. {q.q}</p><p className={`mt-1 text-sm font-medium ${a[k]===q.answer?'text-ok':'text-bad'}`}>{a[k]===q.answer?'Correct':`Your answer: ${q.options[a[k]]??'skipped'} · Correct: ${q.options[q.answer]}`}</p><p className="mt-1 text-sm text-mute">{q.why}{q.page&&<span className="ml-2 rounded-full bg-lav px-2 py-0.5 text-xs font-semibold text-deep">p. {q.page}</span>}</p></div>)}
   <div className="mt-6 flex flex-wrap gap-3"><button onClick={()=>start(qs,isDemo)} className="clay-btn-soft">Retake this quiz</button><button onClick={()=>setQs(null)} className="clay-btn">New quiz</button></div></div>)}
 const q=qs[i]
 const submit=()=>{const left=qs.length-qs.filter((_,k)=>a[k]!==undefined).length;if(window.confirm(left?`You have ${left} unanswered question${left>1?'s':''}. Submit anyway?`:'Submit your quiz?'))setDone(true)}
 return(<div className="max-w-2xl"><h1 className="text-3xl">Question {i+1} of {qs.length}</h1><div className="my-4"><Progress value={(i+1)/qs.length*100}/></div>
  <div className="clay p-6"><p className="text-lg font-semibold">{q.q}</p><div className="mt-4 space-y-3" role="radiogroup" aria-label="Answer options">{q.options.map((o,k)=><label key={`${i}-${k}`} className={`flex cursor-pointer items-center gap-3 rounded-2xl p-4 transition ${a[i]===k?'bg-lav':'bg-bg hover:bg-white'}`}><input type="radio" name={`q${i}`} checked={a[i]===k} onChange={()=>{const c=[...a];c[i]=k;setA(c)}}/>{o}</label>)}</div></div>
  <div className="mt-5 flex justify-between"><button disabled={i===0} onClick={()=>setI(i-1)} className="clay-btn-soft">Previous</button>
   {i<qs.length-1?<button onClick={()=>setI(i+1)} className="clay-btn">Next</button>:<button onClick={submit} className="clay-btn">Submit quiz</button>}</div></div>)}
