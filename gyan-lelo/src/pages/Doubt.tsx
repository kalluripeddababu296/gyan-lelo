import { useState,useRef,useEffect } from 'react'
import { Send,Copy,Check,Trash2,RotateCcw } from 'lucide-react'
import { askAI } from '../ai'
import Markdown from '../components/Markdown'
type M={role:'user'|'ai'|'err';text:string}
const subjects=['General','Programming','Maths','Physics','Chemistry','Electronics','DBMS & SQL','Data Structures']
const levels=['Beginner','Intermediate','Advanced']
const langs=['English','Hindi','Hinglish']
const starters=['What is the difference between a list and a tuple in Python?','Explain recursion with a simple example','How do I find the derivative of x² · sin x?','What is normalization in DBMS?']
const KEY='gl_doubt_chat'
const load=():M[]=>{try{const v=JSON.parse(sessionStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter((x:any)=>x&&x.role!=='err'&&typeof x.text==='string'):[]}catch{return[]}}
export default function Doubt(){
 const [m,setM]=useState<M[]>(load); const [t,setT]=useState(''); const [busy,setBusy]=useState(false)
 const [subject,setSubject]=useState(subjects[0]); const [level,setLevel]=useState(levels[0]); const [lang,setLang]=useState(langs[0]); const [copied,setCopied]=useState(-1)
 const box=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=box.current;if(el)el.scrollTop=el.scrollHeight},[m,busy])
 useEffect(()=>{try{sessionStorage.setItem(KEY,JSON.stringify(m.filter(x=>x.role!=='err').slice(-40)))}catch{}},[m])
 // keep=true -> retry the last question without adding it again
 const send=async(text:string,keep=false)=>{
  if(!text.trim()||busy)return
  const base=keep?m.filter(x=>x.role!=='err'):[...m,{role:'user' as const,text:text.trim()}]
  setM(base);setT('');setBusy(true)
  try{const r=await askAI<{answer:string}>('/api/ai/doubt',{question:text.trim(),subject:subject==='General'?undefined:subject,level,language:lang,history:base})
   setM([...base,{role:'ai',text:r.answer}])}
  catch(e:any){setM([...base,{role:'err',text:e.message}])}
  finally{setBusy(false)}}
 const lastQ=[...m].reverse().find(x=>x.role==='user')?.text
 const chip=(on:boolean)=>`rounded-full px-3 py-1.5 text-xs font-semibold ${on?'bg-brand text-white':'bg-bg text-deep'}`
 return(<div className="flex h-[calc(100vh-130px)] min-h-[480px] flex-col">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl">Doubt Solver</h1><p className="text-mute">Ask about programming, maths, science or any subject. Answers may contain mistakes, so double-check important ones.</p></div>
   {m.length>0&&<button onClick={()=>{if(confirm('Clear this conversation?'))setM([])}} className="clay-btn-soft flex items-center gap-2 !px-4 !py-2 text-sm"><Trash2 size={15}/>New chat</button>}</div>
  <div className="clay mt-4 grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr]">
   <div><span className="mb-1 block text-xs font-semibold text-mute">Subject</span><div className="flex flex-wrap gap-1.5" role="group" aria-label="Subject">{subjects.map(s=><button key={s} type="button" aria-pressed={subject===s} onClick={()=>setSubject(s)} className={chip(subject===s)}>{s}</button>)}</div></div>
   <div><label htmlFor="dl" className="mb-1 block text-xs font-semibold text-mute">Level</label><select id="dl" value={level} onChange={e=>setLevel(e.target.value)} className="clay-input !py-2">{levels.map(l=><option key={l}>{l}</option>)}</select></div>
   <div><label htmlFor="dg" className="mb-1 block text-xs font-semibold text-mute">Reply language</label><select id="dg" value={lang} onChange={e=>setLang(e.target.value)} className="clay-input !py-2">{langs.map(l=><option key={l}>{l}</option>)}</select></div></div>
  <div ref={box} className="clay my-4 flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
   {m.length===0&&<div className="mt-6 text-center"><p className="text-mute">Ask your first question, or try one of these:</p>
    <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">{starters.map(s=><button key={s} onClick={()=>send(s)} className="clay-btn-soft !px-4 !py-2 text-left text-sm">{s}</button>)}</div></div>}
   {m.map((x,k)=><div key={k} className={`max-w-[88%] rounded-2xl p-4 ${x.role==='user'?'ml-auto whitespace-pre-wrap bg-brand text-sm text-white':x.role==='err'?'bg-pink text-sm text-ink':'bg-white'}`}>
    {x.role==='ai'?<Markdown text={x.text}/>:x.text}
    {x.role==='ai'&&<button aria-label="Copy response" onClick={()=>{navigator.clipboard?.writeText(x.text);setCopied(k);setTimeout(()=>setCopied(-1),1500)}} className="mt-2 flex items-center gap-1 text-xs text-mute">{copied===k?<><Check size={13}/>Copied</>:<><Copy size={13}/>Copy answer</>}</button>}
    {x.role==='err'&&lastQ&&<button onClick={()=>send(lastQ,true)} className="clay-btn-soft ml-3 inline-flex items-center gap-1 !px-3 !py-1"><RotateCcw size={13}/>Retry</button>}</div>)}
   {busy&&<p className="text-sm text-mute">Thinking…</p>}</div>
  <form onSubmit={e=>{e.preventDefault();send(t)}} className="flex items-end gap-3">
   <label className="flex-1"><span className="sr-only">Your question</span>
    <textarea rows={2} maxLength={4000} value={t} onChange={e=>setT(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(t)}}} className="clay-input resize-none" placeholder="Type your doubt… (Enter to send, Shift+Enter for a new line)"/></label>
   <button disabled={busy||!t.trim()} className="clay-btn" aria-label="Send"><Send size={18}/></button></form></div>)}
