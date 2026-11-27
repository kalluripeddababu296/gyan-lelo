import { useCallback,useEffect,useRef,useState } from 'react'
import { Mic,Square,Volume2,VolumeX,Trash2,Repeat,Send } from 'lucide-react'
import { askAI } from '../ai'
type M={role:'user'|'ai';text:string}
type St='idle'|'listening'|'thinking'|'speaking'
const LEVELS=['Beginner','Intermediate','Advanced']
const LANGS=['English','Hindi','Hinglish']
const LANG_CODE:Record<string,string>={English:'en-IN',Hindi:'hi-IN',Hinglish:'en-IN'}
const QUICK=['Explain that more simply','Give me an example','Quiz me on this']
const STARTERS=['What is recursion?','Explain Newton\'s second law','What is the difference between SQL and NoSQL?']
const SR:any=typeof window!=='undefined'?((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition):null
const canSpeak=typeof window!=='undefined'&&'speechSynthesis' in window
// Remove anything that sounds odd when read aloud, and split into short chunks (long utterances get cut off in Chrome).
const chunks=(t:string)=>t.replace(/```[\s\S]*?```/g,' ').replace(/[*_`#>]/g,'').replace(/\s+/g,' ').trim().match(/[^.!?।]+[.!?।]*\s*/g)?.map(s=>s.trim()).filter(Boolean)??[]

export default function Voice(){
 const [m,setM]=useState<M[]>([]); const [st,setSt]=useState<St>('idle'); const [interim,setInterim]=useState(''); const [err,setErr]=useState('')
 const [level,setLevel]=useState(LEVELS[0]); const [lang,setLang]=useState(LANGS[0]); const [rate,setRate]=useState(1)
 const [hands,setHands]=useState(false); const [mute,setMute]=useState(false); const [typed,setTyped]=useState('')
 const rec=useRef<any>(null); const gen=useRef(0); const box=useRef<HTMLDivElement>(null)
 const live=useRef({m,level,lang,rate,hands,mute}); live.current={m,level,lang,rate,hands,mute}
 const misses=useRef(0)

 useEffect(()=>{const el=box.current;if(el)el.scrollTop=el.scrollHeight},[m,interim,st])
 const halt=useCallback(()=>{gen.current++;try{rec.current?.abort?.()}catch{};rec.current=null;if(canSpeak)speechSynthesis.cancel();setInterim('')},[])
 useEffect(()=>halt,[halt])

 const listen=useCallback(()=>{
  if(!SR){setErr('Speech recognition is not supported in this browser. Use Chrome or Edge, or type below.');return}
  halt();const id=gen.current;setErr('')
  const r=new SR();rec.current=r;r.lang=LANG_CODE[live.current.lang];r.interimResults=true;r.continuous=false
  let final=''
  r.onresult=(e:any)=>{if(id!==gen.current)return;let f='',i2='';for(let i=0;i<e.results.length;i++){const t=e.results[i][0].transcript;e.results[i].isFinal?f+=t:i2+=t};final=f;setInterim((f+i2).trim())}
  r.onerror=(e:any)=>{if(id!==gen.current)return
   if(e.error==='not-allowed'||e.error==='service-not-allowed'){setErr('Microphone permission was denied. Allow it in your browser settings, or type below.');setHands(false);setSt('idle')}
   else if(e.error==='no-speech'||e.error==='aborted'){/* handled in onend */}
   else{setErr('Could not hear you. Try again.');setSt('idle')}}
  r.onend=()=>{if(id!==gen.current)return;rec.current=null;setInterim('')
   const t=final.trim()
   if(t){misses.current=0;void ask(t);return}
   // heard nothing: in hands-free mode try once more, then give up
   if(live.current.hands&&++misses.current<2){listen();return}
   misses.current=0;setHands(false);setSt('idle');setErr(prev=>prev||'I did not hear anything. Tap the mic and try again.')}
  try{r.start();setSt('listening')}catch{setSt('idle')}
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[halt])

 const speak=useCallback((text:string)=>{
  const id=gen.current,parts=chunks(text)
  const done=()=>{if(id!==gen.current)return;setSt('idle');if(live.current.hands)setTimeout(()=>{if(id===gen.current&&live.current.hands)listen()},300)}
  if(!canSpeak||live.current.mute||!parts.length){done();return}
  const code=LANG_CODE[live.current.lang],voice=speechSynthesis.getVoices().find(v=>v.lang===code)||speechSynthesis.getVoices().find(v=>v.lang.startsWith(code.slice(0,2)))
  setSt('speaking');speechSynthesis.cancel()
  parts.forEach((p,k)=>{const u=new SpeechSynthesisUtterance(p);u.lang=code;u.rate=live.current.rate;if(voice)u.voice=voice
   u.onend=()=>{if(k===parts.length-1)done()};u.onerror=()=>{if(k===parts.length-1)done()};speechSynthesis.speak(u)})
 },[listen])

 async function ask(q:string){
  const text=q.trim();if(!text)return
  halt();const id=gen.current;setErr('');setSt('thinking')
  const history=[...live.current.m,{role:'user' as const,text}]
  setM(history)
  try{const r=await askAI<{answer:string}>('/api/ai/voice',{question:text.slice(0,1000),level:live.current.level,language:live.current.lang,history:history.slice(-12).map(x=>({role:x.role,text:x.text.slice(0,2000)}))})
   if(id!==gen.current)return
   setM(c=>[...c,{role:'ai',text:r.answer}]);speak(r.answer)}
  catch(e:any){if(id!==gen.current)return;setErr(e.message);setHands(false);setSt('idle')}}

 const stop=()=>{halt();setHands(false);setSt('idle')}
 const lastAi=[...m].reverse().find(x=>x.role==='ai')?.text
 const lastUser=[...m].reverse().find(x=>x.role==='user')?.text
 const busy=st==='thinking'
 const label={idle:hands?'Hands-free is on':'Tap the mic to talk',listening:'Listening… your microphone is on',thinking:'Thinking…',speaking:'Speaking… tap the mic to interrupt'}[st]
 const orb=()=>{if(st==='listening'||st==='speaking')return stop();if(!busy)listen()}

 return(<div className="mx-auto flex max-w-2xl flex-col">
  <div className="text-center"><h1 className="text-3xl">Voice Tutor</h1><p className="text-mute">Talk to your tutor and keep the conversation going. Speech runs in your browser; the mic is only on while you see "Listening".</p></div>
  <div className="clay mt-5 grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
   <div><label htmlFor="vl" className="mb-1 block text-xs font-semibold text-mute">Level</label><select id="vl" value={level} onChange={e=>setLevel(e.target.value)} className="clay-input !py-2">{LEVELS.map(l=><option key={l}>{l}</option>)}</select></div>
   <div><label htmlFor="vg" className="mb-1 block text-xs font-semibold text-mute">Language</label><select id="vg" value={lang} onChange={e=>{stop();setLang(e.target.value)}} className="clay-input !py-2">{LANGS.map(l=><option key={l}>{l}</option>)}</select></div>
   <div><label htmlFor="vs" className="mb-1 block text-xs font-semibold text-mute">Speed {rate.toFixed(1)}x</label><input id="vs" type="range" min={0.6} max={1.4} step={0.1} value={rate} onChange={e=>setRate(+e.target.value)} className="mt-2 w-full"/></div>
   <div className="flex items-end gap-2"><button type="button" aria-pressed={hands} onClick={()=>{const on=!hands;setHands(on);misses.current=0;if(on&&st==='idle')setTimeout(listen,0)}} title="After each answer, the mic opens again automatically" className={`clay-btn-soft flex-1 !px-3 !py-2 text-xs ${hands?'!bg-lav':''}`}><Repeat size={14}/>Hands-free</button>
    <button type="button" aria-pressed={mute} aria-label={mute?'Unmute tutor voice':'Mute tutor voice'} onClick={()=>{if(!mute&&canSpeak)speechSynthesis.cancel();setMute(!mute)}} className="clay-btn-soft !px-3 !py-2">{mute?<VolumeX size={16}/>:<Volume2 size={16}/>}</button></div></div>

  <div className="mt-6 text-center">
   <button onClick={orb} disabled={busy} aria-label={st==='listening'?'Stop listening':st==='speaking'?'Stop speaking':'Start listening'} className={`clay-btn mx-auto !h-28 !w-28 !rounded-full ${st==='listening'?'!bg-bad animate-pulse':st==='speaking'?'!bg-ok':''}`}>{st==='listening'||st==='speaking'?<Square size={36}/>:<Mic size={40}/>}</button>
   <p role="status" className="mt-3 font-semibold">{label}</p>
   {!SR&&<p className="mt-1 text-xs text-mute">Your browser cannot listen. You can still type, and the tutor will speak back.</p>}
   {err&&<p role="alert" className="mt-2 text-sm font-medium text-bad">{err}</p>}</div>

  <div ref={box} aria-live="polite" className="clay mt-5 h-72 space-y-3 overflow-y-auto p-5 text-sm">
   {!m.length&&!interim&&<div className="mt-6 text-center text-mute"><p>Ask anything, or try:</p><div className="mt-3 flex flex-wrap justify-center gap-2">{STARTERS.map(s=><button key={s} disabled={busy} onClick={()=>void ask(s)} className="clay-btn-soft !px-3 !py-2 text-xs">{s}</button>)}</div></div>}
   {m.map((x,k)=><div key={k} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 ${x.role==='user'?'ml-auto bg-brand text-white':'bg-white'}`}><span className="sr-only">{x.role==='user'?'You: ':'Tutor: '}</span>{x.text}</div>)}
   {interim&&<div className="ml-auto max-w-[88%] rounded-2xl bg-lav p-3 italic text-deep">{interim}…</div>}
   {busy&&<p className="text-mute">Thinking…</p>}</div>

  <div className="mt-3 flex flex-wrap items-center gap-2">
   {QUICK.map(q=><button key={q} disabled={busy||!lastAi} onClick={()=>void ask(q)} className="clay-btn-soft !px-3 !py-1.5 text-xs">{q}</button>)}
   <span className="ml-auto flex gap-2"><button disabled={!lastAi||busy} onClick={()=>lastAi&&speak(lastAi)} className="clay-btn-soft !px-3 !py-1.5 text-xs"><Volume2 size={13}/>Repeat</button>
    <button disabled={!lastUser||busy} onClick={()=>lastUser&&void ask(lastUser)} className="clay-btn-soft !px-3 !py-1.5 text-xs">Ask again</button>
    <button disabled={!m.length} onClick={()=>{if(window.confirm('Clear this conversation?')){stop();setM([]);setErr('')}}} aria-label="Clear conversation" className="clay-btn-soft !px-3 !py-1.5"><Trash2 size={13}/></button></span></div>

  <form onSubmit={e=>{e.preventDefault();if(typed.trim()&&!busy){void ask(typed);setTyped('')}}} className="mt-3 flex gap-3">
   <input aria-label="Type instead" value={typed} maxLength={1000} onChange={e=>setTyped(e.target.value)} className="clay-input" placeholder="Or type your question"/>
   <button disabled={busy||!typed.trim()} className="clay-btn" aria-label="Send"><Send size={18}/></button></form>
  <p className="mt-3 text-center text-xs text-mute">Answers can contain mistakes, so double-check important facts.</p></div>)}
