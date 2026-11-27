import { api } from './api'
// AI calls go through the authenticated backend (login token is attached automatically).
export const askAI=<T=any>(path:string,body:unknown):Promise<T>=>api<T>('POST',path,body)

// A document the user gives the AI: an uploaded PDF or pasted text.
export type Doc={kind:'pdf';file:File}|{kind:'text';text:string}
export const MAX_PDF_MB=20
export const MIN_TEXT=50, MAX_TEXT=60000

export const fileToBase64=(f:File):Promise<string>=>new Promise((res,rej)=>{
 const r=new FileReader()
 r.onload=()=>res(String(r.result).split(',')[1]??'')
 r.onerror=()=>rej(new Error('Could not read that file.'))
 r.readAsDataURL(f)})

// Turns a Doc into the request fields the backend expects ({pdf} or {text}).
export async function docPayload(d:Doc):Promise<{pdf:string}|{text:string}>{
 return d.kind==='pdf'?{pdf:await fileToBase64(d.file)}:{text:d.text.trim()}}

// Hand a document from one AI page to another (e.g. Summarizer -> Quiz) without re-uploading.
let pending:Doc|null=null
export const passDoc=(d:Doc|null)=>{pending=d}
export const peekDoc=():Doc|null=>pending  // read without clearing (safe under React StrictMode); clear with passDoc(null)
