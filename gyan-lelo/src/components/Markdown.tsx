import { useState, type ReactNode } from 'react'
import { Copy, Check } from 'lucide-react'
// Tiny, safe markdown renderer (no HTML injection): fenced code, headings, bullet/numbered lists, **bold**, `code`.
const inline=(t:string):ReactNode[]=>t.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p,i)=>
 p.startsWith('**')&&p.endsWith('**')&&p.length>4?<strong key={i}>{p.slice(2,-2)}</strong>
 :p.startsWith('`')&&p.endsWith('`')&&p.length>2?<code key={i} className="rounded bg-bg px-1 py-0.5 text-[0.85em] text-deep">{p.slice(1,-1)}</code>:p)
function CodeBlock({code,lang}:{code:string;lang:string}){
 const [ok,setOk]=useState(false)
 return(<div className="my-2 overflow-hidden rounded-2xl bg-ink text-white">
  <div className="flex items-center justify-between px-3 py-1.5 text-xs text-white/70"><span>{lang||'code'}</span>
   <button aria-label="Copy code" onClick={()=>{navigator.clipboard?.writeText(code);setOk(true);setTimeout(()=>setOk(false),1500)}} className="flex items-center gap-1">{ok?<><Check size={12}/>Copied</>:<><Copy size={12}/>Copy</>}</button></div>
  <pre className="overflow-x-auto px-3 pb-3 text-xs leading-relaxed"><code>{code}</code></pre></div>)}
export default function Markdown({text}:{text:string}){
 const out:ReactNode[]=[]; const lines=text.replace(/\r\n/g,'\n').split('\n'); let i=0,k=0
 while(i<lines.length){
  const l=lines[i]
  const f=l.match(/^```\s*([\w+#-]*)/)
  if(f){const buf:string[]=[];i++;while(i<lines.length&&!lines[i].startsWith('```')){buf.push(lines[i]);i++};i++;out.push(<CodeBlock key={k++} code={buf.join('\n')} lang={f[1]}/>);continue}
  if(/^\s*[-*•]\s+/.test(l)){const items:string[]=[];while(i<lines.length&&/^\s*[-*•]\s+/.test(lines[i])){items.push(lines[i].replace(/^\s*[-*•]\s+/,''));i++};out.push(<ul key={k++} className="my-1 list-disc space-y-1 pl-5">{items.map((x,j)=><li key={j}>{inline(x)}</li>)}</ul>);continue}
  if(/^\s*\d+[.)]\s+/.test(l)){const items:string[]=[];while(i<lines.length&&/^\s*\d+[.)]\s+/.test(lines[i])){items.push(lines[i].replace(/^\s*\d+[.)]\s+/,''));i++};out.push(<ol key={k++} className="my-1 list-decimal space-y-1 pl-5">{items.map((x,j)=><li key={j}>{inline(x)}</li>)}</ol>);continue}
  const h=l.match(/^#{1,4}\s+(.*)/)
  if(h){out.push(<p key={k++} className="mt-2 font-semibold">{inline(h[1])}</p>);i++;continue}
  if(!l.trim()){i++;continue}
  out.push(<p key={k++} className="my-1">{inline(l)}</p>);i++}
 return <div className="space-y-0.5 text-sm leading-relaxed">{out}</div>}
