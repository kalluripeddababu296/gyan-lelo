export class HttpError extends Error{constructor(public status:number,message:string){super(message)}}
export type Msg={role:'user'|'assistant';content:string}
// Merge consecutive same-role messages and make sure the list starts with a user turn.
const normalize=(m:Msg[])=>{const out:Msg[]=[];for(const x of m){const l=out[out.length-1];l&&l.role===x.role?l.content+='\n'+x.content:out.push({...x})}
 while(out.length&&out[0].role!=='user')out.shift();return out}
// Turn a failed provider response into a specific message, and log the provider's own explanation on the server.
const explain=async(r:Response,hasPdf:boolean):Promise<HttpError>=>{
 let detail='';try{const j:any=await r.json();detail=j?.error?.message??JSON.stringify(j)}catch{}
 console.error(`AI provider ${r.status}:`,detail)
 if(r.status===401||r.status===403)return new HttpError(502,'The AI key was rejected. Put a real key in AI_API_KEY in backend/.env and restart the server.')
 if(r.status===404)return new HttpError(502,'The AI model name was not found. Check AI_MODEL in backend/.env.')
 if(r.status===429)return new HttpError(429,'The AI provider is rate limiting this key or its quota is used up. Try again shortly or check billing.')
 if(r.status===400&&/credit balance/i.test(detail))return new HttpError(502,'The AI account has no credits left. Add credits in the provider console.')
 if(r.status===400&&hasPdf)return new HttpError(422,'The AI could not read this PDF. It may be password-protected, corrupted, or longer than 100 pages.')
 if(r.status===413)return new HttpError(413,'That file is too large for the AI provider.')
 if(r.status===529||r.status>=500)return new HttpError(503,'The AI provider is overloaded or down right now. Please retry in a moment.')
 return new HttpError(502,'The AI provider request failed. Check your key, model name and quota.')}
// Non-Anthropic providers cannot read PDFs, so we extract the text ourselves and keep [Page N] markers so answers can still cite pages.
const MAX_PDF_CHARS=40000
async function pdfToText(b64:string):Promise<string>{
 try{
  let lib:typeof import('unpdf')
  try{lib=await import('unpdf')}catch(e){console.error('unpdf import failed:',(e as Error).message);throw new HttpError(503,'The PDF reader is not installed on the server. In the gyan-lelo-backend folder run: npm install, then restart the backend.')}
  const{extractText,getDocumentProxy}=lib
  const pdf=await getDocumentProxy(new Uint8Array(Buffer.from(b64,'base64')))
  const{text}=await extractText(pdf,{mergePages:false})
  const pages=(Array.isArray(text)?text:[text]).map(t=>String(t).trim())
  if(pages.join('').length<50)throw new HttpError(422,'No readable text found in this PDF. It may be a scan or images only. Paste the text instead.')
  let out='';for(let i=0;i<pages.length;i++){const chunk=`[Page ${i+1}]\n${pages[i]}\n\n`;if(out.length+chunk.length>MAX_PDF_CHARS){out+='[Document truncated: only the first pages were read.]';break}out+=chunk}
  return out
 }catch(e){if(e instanceof HttpError)throw e;console.error('PDF extract error:',(e as Error).message);throw new HttpError(422,`Could not read this PDF (${(e as Error).message.slice(0,120)}). It may be password-protected or corrupted. Paste the text instead.`)}}
// opts.pdf = base64 PDF attached to the first user message (Anthropic provider only: it reads PDFs natively, including page numbers).
export async function chat(system:string,messages:Msg[],maxTokens=1800,opts:{pdf?:string}={}):Promise<string>{
 const{AI_PROVIDER='anthropic',AI_API_KEY,AI_MODEL,AI_BASE_URL}=process.env
 if(!AI_API_KEY||!AI_MODEL)throw new HttpError(503,'AI provider is not configured on the server. Set AI_API_KEY and AI_MODEL in backend/.env.')
 const msgs=normalize(messages); if(!msgs.length)throw new HttpError(400,'No user message.')
 if(opts.pdf&&AI_PROVIDER!=='anthropic'){msgs[0].content+='\n\nPDF text (page markers look like [Page 3]):\n<user_input>'+await pdfToText(opts.pdf)+'</user_input>';opts={}}
 try{
  if(AI_PROVIDER==='anthropic'){
   const body=opts.pdf?msgs.map((m,i)=>i===0?{role:m.role,content:[{type:'document',source:{type:'base64',media_type:'application/pdf',data:opts.pdf}},{type:'text',text:m.content}]}:m):msgs
   const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':AI_API_KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:AI_MODEL,max_tokens:maxTokens,system,messages:body}),signal:AbortSignal.timeout(opts.pdf?120000:60000)})
   if(!r.ok)throw await explain(r,Boolean(opts.pdf))
   const d:any=await r.json();return (d.content??[]).filter((b:any)=>b.type==='text').map((b:any)=>b.text).join('')}
  if(!AI_BASE_URL)throw new HttpError(503,'AI_BASE_URL is required when AI_PROVIDER=openai.')
  const r=await fetch(`${AI_BASE_URL.replace(/\/$/,'')}/chat/completions`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${AI_API_KEY}`},body:JSON.stringify({model:AI_MODEL,max_tokens:maxTokens,messages:[{role:'system',content:system},...msgs]}),signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw await explain(r,false)
  const d:any=await r.json();return d.choices?.[0]?.message?.content??''
 }catch(e){if(e instanceof HttpError)throw e;console.error('AI provider error:',(e as Error).message);throw new HttpError(502,'The AI provider request failed. Check your key, model name and quota.')}}
