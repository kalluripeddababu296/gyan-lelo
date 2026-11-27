import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from './llm.js'
export const profiles=Router()
const SLOTS={morning:['06:00','12:00'],afternoon:['12:00','17:00'],evening:['17:00','22:00']} as const
const level=z.enum(['beginner','intermediate','advanced'])
const skill=z.object({name:z.string().trim().min(1).max(50),level})
const opt=(n:number)=>z.string().trim().max(n).optional().transform(v=>v||null)
const body=z.object({
 full_name:z.string().trim().min(1,'Name is required').max(80),college:opt(120),course:opt(120),bio:opt(500),learning_goals:opt(500),
 preferred_language:z.enum(['English','Hindi','Tamil','Telugu','Kannada','Malayalam','Marathi','Bengali']).default('English'),
 teach:z.array(skill).max(20).default([]),learn:z.array(skill).max(20).default([]),
 availability:z.array(z.object({day:z.number().int().min(0).max(6),slot:z.enum(['morning','afternoon','evening'])})).max(21).default([])})
const fail=(m:string,e:any)=>{console.error(m,e?.message);return new HttpError(500,'Database error. Please try again.')}
async function load(sb:any,id:string){
 const p=await sb.from('profiles').select('*').eq('id',id).maybeSingle();if(p.error)throw fail('profile read',p.error)
 if(!p.data)throw new HttpError(404,'Profile not found. Has the database migration been run?')
 const s=await sb.from('user_skills').select('kind,level,skills(name)').eq('user_id',id);if(s.error)throw fail('skills read',s.error)
 const a=await sb.from('availability').select('day_of_week,start_time').eq('user_id',id);if(a.error)throw fail('availability read',a.error)
 const pick=(k:string)=>(s.data??[]).filter((x:any)=>x.kind===k).map((x:any)=>({name:x.skills?.name,level:x.level}))
 const slotOf=(t:string)=>(Object.keys(SLOTS) as (keyof typeof SLOTS)[]).find(k=>t.startsWith(SLOTS[k][0]))
 return{...p.data,teach:pick('teach'),learn:pick('learn'),availability:(a.data??[]).map((x:any)=>({day:x.day_of_week,slot:slotOf(x.start_time)})).filter((x:any)=>x.slot)}}
profiles.get('/me',async(req,res,next)=>{try{res.json(await load(req.sb,req.user!.id))}catch(e){next(e)}})
profiles.put('/me',async(req,res,next)=>{
 const p=body.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid profile.',details:p.error.issues.map(i=>i.message)})
 const d=p.data,sb=req.sb!,uid=req.user!.id
 try{
  const{teach,learn,availability,...fields}=d
  const u=await sb.from('profiles').update({...fields,onboarding_completed:true}).eq('id',uid).select('id');if(u.error)throw fail('profile update',u.error)
  if(!u.data?.length)throw new HttpError(404,'Profile not found. Has the database migration been run?')
  const uniq=(a:{name:string;level:string}[])=>[...new Map(a.map(x=>[x.name.toLowerCase(),x])).values()]
  const rows=[...uniq(teach).map(x=>({...x,kind:'teach'})),...uniq(learn).map(x=>({...x,kind:'learn'}))]
  const names=[...new Set(rows.map(r=>r.name))]
  const ids=new Map<string,string>()
  if(names.length){
   const up=await sb.from('skills').upsert(names.map(name=>({name})),{onConflict:'name',ignoreDuplicates:true});if(up.error)throw fail('skills upsert',up.error)
   const sk=await sb.from('skills').select('id,name').in('name',names);if(sk.error)throw fail('skills lookup',sk.error)
   for(const s of sk.data??[])ids.set(String(s.name).toLowerCase(),s.id)}
  const del1=await sb.from('user_skills').delete().eq('user_id',uid);if(del1.error)throw fail('skills delete',del1.error)
  if(rows.length){const ins=await sb.from('user_skills').insert(rows.map(r=>({user_id:uid,skill_id:ids.get(r.name.toLowerCase()),kind:r.kind,level:r.level})));if(ins.error)throw fail('skills insert',ins.error)}
  const del2=await sb.from('availability').delete().eq('user_id',uid);if(del2.error)throw fail('availability delete',del2.error)
  if(availability.length){const ins=await sb.from('availability').insert(availability.map(a=>({user_id:uid,day_of_week:a.day,start_time:SLOTS[a.slot][0],end_time:SLOTS[a.slot][1]})));if(ins.error)throw fail('availability insert',ins.error)}
  res.json(await load(sb,uid))
 }catch(e){next(e)}})
export const skillsRouter=Router()
skillsRouter.get('/',async(req,res,next)=>{const r=await req.sb!.from('skills').select('name,category').order('name').limit(500);if(r.error)return next(fail('skills list',r.error));res.json(r.data)})
