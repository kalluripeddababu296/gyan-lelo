import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy,Check,ClipboardCheck } from 'lucide-react'
import { Badge } from '../components/ui'
import DocInput from '../components/DocInput'
import { askAI,docPayload,passDoc,MIN_TEXT,type Doc } from '../ai'
const modes=['Quick Summary','Detailed Summary','Exam Notes','Key Points','Important Definitions']
type Pt={text:string;page?:string}
type Summary={title:string;overview:string;sections:{heading:string;points:Pt[]}[];terms:{term:string;meaning:string;page?:string}[]}
const pg=(p?:string)=>p?` (p. ${p})`:''
const toText=(s:Summary)=>[s.title,'',s.overview,...s.sections.flatMap(x=>['',x.heading,...x.points.map(p=>`- ${p.text}${pg(p.page)}`)]),...(s.terms.length?['','Definitions',...s.terms.map(t=>`- ${t.term}: ${t.meaning}${pg(t.page)}`)]:[])].join('\n')
const PageChip=({p}:{p?:string})=>p?<span className="ml-2 inline-block rounded-full bg-lav px-2 py-0.5 align-middle text-xs font-semibold text-deep">p. {p}</span>:null
export default function PdfSummarizer(){
 const nav=useNavigate()
 const [doc,setDoc]=useState<Doc|null>(null); const [mode,setMode]=useState(modes[0]); const [busy,setBusy]=useState(false); const [err,setErr]=useState('')
 const [res,setRes]=useState<{s:Summary;mode:string;source:string}|null>(null); const [copied,setCopied]=useState(false)
 const ready=doc&&(doc.kind==='pdf'||doc.text.trim().length>=MIN_TEXT)
 const run=async()=>{if(!doc||busy)return;setBusy(true);setErr('');setRes(null)
  try{const s=await askAI<Summary>('/api/ai/doc/summary',{...await docPayload(doc),mode});setRes({s,mode,source:doc.kind==='pdf'?doc.file.name:'Pasted text'})}
  catch(e:any){setErr(e.message)}finally{setBusy(false)}}
 const copy=async()=>{if(!res)return;try{await navigator.clipboard.writeText(toText(res.s));setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{setErr('Could not copy. Select the text and copy it manually.')}}
 const quiz=()=>{if(doc){passDoc(doc);nav('/app/ai/quiz')}}
 const s=res?.s
 return(<div><h1 className="text-3xl">PDF Summarizer</h1><p className="text-mute">Upload a PDF or paste text to get a summary you can revise from.</p>
  <div className="mt-6 grid gap-6 lg:grid-cols-2">
   <section className="clay p-6">
    <DocInput value={doc} onChange={d=>{setDoc(d);setErr('')}}/>
    <fieldset className="mt-5"><legend className="mb-2 font-semibold">Summary options</legend>{modes.map(m=><label key={m} className={`mb-2 flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-3 text-sm ${mode===m?'bg-lav':'bg-bg'}`}><input type="radio" name="mode" checked={mode===m} onChange={()=>setMode(m)}/>{m}</label>)}</fieldset>
    <button disabled={!ready||busy} onClick={run} title={ready?'':'Add a PDF or some text first'} className="clay-btn mt-2 w-full">{busy?'Summarising… this can take up to a minute':'Generate Summary'}</button></section>
   <section className="clay p-6" aria-live="polite">
    <div className="flex items-center justify-between gap-2"><h2 className="text-lg">Summary</h2>{res&&<Badge>{res.mode}</Badge>}</div>
    {busy&&<p className="mt-6 rounded-2xl bg-bg p-6 text-center text-mute">Reading your document…</p>}
    {err&&!busy&&<div role="alert" className="mt-4 rounded-2xl bg-pink p-4 text-sm font-medium text-ink">{err}{ready&&<button onClick={run} className="clay-btn-soft ml-3 !px-3 !py-1">Retry</button>}</div>}
    {!s&&!busy&&!err&&<p className="mt-6 rounded-2xl bg-bg p-6 text-center text-mute">Your summary will appear here. For PDFs, points include page numbers so you can check them against the original.</p>}
    {res&&s&&!busy&&<div className="mt-4">
     <p className="text-xs text-mute">{res.source}</p>
     <h3 className="font-head text-xl font-bold">{s.title}</h3>
     <p className="mt-2 text-sm">{s.overview}</p>
     {s.sections.map((x,i)=><div key={i} className="mt-5"><h4 className="font-semibold text-deep">{x.heading}</h4>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{x.points.map((p,k)=><li key={k}>{p.text}<PageChip p={p.page}/></li>)}</ul></div>)}
     {s.terms.length>0&&<div className="mt-5"><h4 className="font-semibold text-deep">Definitions</h4>
      <dl className="mt-2 space-y-3 text-sm">{s.terms.map((t,i)=><div key={i} className="rounded-2xl bg-bg p-3"><dt className="font-semibold">{t.term}<PageChip p={t.page}/></dt><dd className="text-mute">{t.meaning}</dd></div>)}</dl></div>}
     <div className="mt-6 flex flex-wrap gap-3"><button onClick={copy} className="clay-btn-soft">{copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Copied':'Copy summary'}</button><button onClick={quiz} className="clay-btn"><ClipboardCheck size={16}/>Make a quiz from this</button></div>
     <p className="mt-4 text-xs text-mute">AI summaries can miss or misstate details. Check important points against the original.</p></div>}
   </section>
  </div></div>)}
