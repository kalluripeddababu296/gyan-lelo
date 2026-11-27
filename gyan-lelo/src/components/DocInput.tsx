import { useRef,useState } from 'react'
import { UploadCloud,X,FileText } from 'lucide-react'
import { type Doc,MAX_PDF_MB,MIN_TEXT,MAX_TEXT } from '../ai'
// Upload a PDF or paste text. Reports the chosen document (or null) through onChange.
export default function DocInput({value,onChange}:{value:Doc|null;onChange:(d:Doc|null)=>void}){
 const [tab,setTab]=useState<'pdf'|'text'>(value?.kind??'pdf'); const [err,setErr]=useState(''); const [drag,setDrag]=useState(false); const ref=useRef<HTMLInputElement>(null)
 const text=value?.kind==='text'?value.text:''
 const pick=(f?:File)=>{if(!f)return
  if(f.type!=='application/pdf'&&!f.name.toLowerCase().endsWith('.pdf'))return setErr('Only PDF files are supported.')
  if(f.size===0)return setErr('That file is empty.')
  if(f.size>MAX_PDF_MB*1024*1024)return setErr(`File is larger than ${MAX_PDF_MB} MB.`)
  setErr('');onChange({kind:'pdf',file:f})}
 const switchTab=(t:'pdf'|'text')=>{setTab(t);setErr('');onChange(null)}
 const tabCls=(t:string)=>`flex-1 rounded-2xl px-4 py-2 text-sm font-semibold ${tab===t?'bg-lav text-deep':'text-mute'}`
 return(<div>
  <div role="tablist" aria-label="Source" className="mb-4 flex gap-2 rounded-2xl bg-bg p-1">
   <button role="tab" aria-selected={tab==='pdf'} className={tabCls('pdf')} onClick={()=>switchTab('pdf')}>Upload PDF</button>
   <button role="tab" aria-selected={tab==='text'} className={tabCls('text')} onClick={()=>switchTab('text')}>Paste text</button></div>
  {tab==='pdf'?<>
   {value?.kind==='pdf'
    ?<div className="flex items-center justify-between gap-3 rounded-2xl bg-bg p-4 text-sm"><span className="flex min-w-0 items-center gap-2"><FileText size={18} className="shrink-0 text-brand"/><span className="truncate">{value.file.name} · {(value.file.size/1048576).toFixed(1)} MB</span></span><button aria-label="Remove file" onClick={()=>onChange(null)}><X size={16}/></button></div>
    :<div onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);pick(e.dataTransfer.files[0])}}
      className={`grid place-items-center rounded-2xl border-2 border-dashed p-8 text-center transition ${drag?'border-brand bg-lav/50':'border-brand/40'}`}>
      <UploadCloud className="text-brand" size={36}/><p className="mt-2 font-semibold">Drag and drop your PDF</p><p className="text-xs text-mute">Up to {MAX_PDF_MB} MB and 100 pages</p>
      <button onClick={()=>ref.current?.click()} className="clay-btn-soft mt-3">Browse files</button>
      <input ref={ref} type="file" accept="application/pdf,.pdf" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=''}}/></div>}
  </>:<div>
   <label htmlFor="doc-text" className="sr-only">Paste your notes or text</label>
   <textarea id="doc-text" value={text} onChange={e=>onChange(e.target.value.trim()?{kind:'text',text:e.target.value}:null)} maxLength={MAX_TEXT} rows={9} className="clay-input" placeholder="Paste your notes, a chapter or an article here…"/>
   <p className={`mt-1 text-xs ${text&&text.trim().length<MIN_TEXT?'text-bad':'text-mute'}`}>{text.trim().length.toLocaleString()} / {MAX_TEXT.toLocaleString()} characters{text&&text.trim().length<MIN_TEXT?` · add at least ${MIN_TEXT}`:''}</p></div>}
  {err&&<p role="alert" className="mt-3 text-sm font-medium text-bad">{err}</p>}</div>)}
