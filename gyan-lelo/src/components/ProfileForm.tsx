import { useState,type FormEvent } from 'react'
import { X } from 'lucide-react'
import { api } from '../api'
import { useAuth,type Profile,type Skill } from '../auth/AuthContext'
import { Badge } from './ui'
const LANGS=['English','Hindi','Tamil','Telugu','Kannada','Malayalam','Marathi','Bengali']
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const SLOTS=['morning','afternoon','evening'] as const
function Skills({label,items,onChange}:{label:string;items:Skill[];onChange:(s:Skill[])=>void}){
 const [n,setN]=useState('');const [lv,setLv]=useState<Skill['level']>('beginner')
 const add=()=>{const name=n.trim();if(!name||items.some(x=>x.name.toLowerCase()===name.toLowerCase()))return;onChange([...items,{name,level:lv}]);setN('')}
 return(<fieldset><legend className="mb-1 text-sm font-medium">{label}</legend>
  <div className="flex flex-wrap gap-2"><input aria-label={`${label}: skill name`} value={n} maxLength={50} onChange={e=>setN(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add()}}} className="clay-input min-w-[160px] flex-1" placeholder="e.g. Python"/>
   <select aria-label="Level" value={lv} onChange={e=>setLv(e.target.value as Skill['level'])} className="clay-input !w-auto"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select>
   <button type="button" onClick={add} className="clay-btn-soft">Add</button></div>
  <ul className="mt-2 flex flex-wrap gap-2">{items.map(s=><li key={s.name}><Badge bg="bg-lav">{s.name} · {s.level}<button type="button" aria-label={`Remove ${s.name}`} onClick={()=>onChange(items.filter(x=>x!==s))}><X size={12}/></button></Badge></li>)}</ul></fieldset>)}
export default function ProfileForm({initial,submitLabel,onSaved}:{initial:Profile;submitLabel:string;onSaved:()=>void}){
 const{refresh}=useAuth()
 const [f,setF]=useState({full_name:initial.full_name,college:initial.college??'',course:initial.course??'',bio:initial.bio??'',learning_goals:initial.learning_goals??'',preferred_language:initial.preferred_language})
 const [teach,setTeach]=useState(initial.teach);const [learn,setLearn]=useState(initial.learn);const [av,setAv]=useState(new Set(initial.availability.map(a=>`${a.day}-${a.slot}`)))
 const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const [ok,setOk]=useState(false)
 const set=(k:keyof typeof f)=>(e:{target:{value:string}})=>setF({...f,[k]:e.target.value})
 const toggle=(k:string)=>{const s=new Set(av);s.has(k)?s.delete(k):s.add(k);setAv(s)}
 const submit=async(e:FormEvent)=>{e.preventDefault();setErr('');setOk(false);if(!f.full_name.trim())return setErr('Please enter your name.')
  setBusy(true)
  try{await api('PUT','/api/profiles/me',{...f,teach,learn,availability:[...av].map(k=>{const[d,s]=k.split('-');return{day:+d,slot:s}})});await refresh();setOk(true);onSaved()}
  catch(e:any){setErr(e.message)}finally{setBusy(false)}}
 return(<form onSubmit={submit} className="space-y-5" noValidate>
  <div className="grid gap-4 md:grid-cols-2">
   <div><label htmlFor="fn" className="mb-1 block text-sm font-medium">Full name *</label><input id="fn" value={f.full_name} maxLength={80} onChange={set('full_name')} className="clay-input"/></div>
   <div><label htmlFor="pl" className="mb-1 block text-sm font-medium">Preferred language</label><select id="pl" value={f.preferred_language} onChange={set('preferred_language')} className="clay-input">{LANGS.map(l=><option key={l}>{l}</option>)}</select></div>
   <div><label htmlFor="co" className="mb-1 block text-sm font-medium">College (optional)</label><input id="co" value={f.college} maxLength={120} onChange={set('college')} className="clay-input"/></div>
   <div><label htmlFor="cr" className="mb-1 block text-sm font-medium">Course (optional)</label><input id="cr" value={f.course} maxLength={120} onChange={set('course')} className="clay-input"/></div></div>
  <div><label htmlFor="bio" className="mb-1 block text-sm font-medium">Bio</label><textarea id="bio" rows={3} value={f.bio} maxLength={500} onChange={set('bio')} className="clay-input"/></div>
  <Skills label="Skills I can teach" items={teach} onChange={setTeach}/><Skills label="Skills I want to learn" items={learn} onChange={setLearn}/>
  <div><label htmlFor="lg" className="mb-1 block text-sm font-medium">Learning goals</label><textarea id="lg" rows={2} value={f.learning_goals} maxLength={500} onChange={set('learning_goals')} className="clay-input"/></div>
  <fieldset><legend className="mb-2 text-sm font-medium">Availability</legend><div className="overflow-x-auto"><table className="text-sm"><thead><tr><th className="p-1"/>{DAYS.map(d=><th key={d} className="p-1 font-medium">{d}</th>)}</tr></thead>
   <tbody>{SLOTS.map(s=><tr key={s}><th className="p-1 pr-3 text-left font-medium capitalize">{s}</th>{DAYS.map((d,i)=>{const k=`${i}-${s}`;return <td key={k} className="p-1 text-center"><input type="checkbox" aria-label={`${d} ${s}`} checked={av.has(k)} onChange={()=>toggle(k)}/></td>})}</tr>)}</tbody></table></div></fieldset>
  {err&&<p role="alert" className="text-sm font-medium text-bad">{err}</p>}{ok&&<p role="status" className="text-sm font-medium text-ok">Profile saved.</p>}
  <button disabled={busy} className="clay-btn">{busy?'Saving…':submitLabel}</button></form>)}
