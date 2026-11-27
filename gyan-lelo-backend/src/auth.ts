import type { NextFunction, Request, Response } from 'express'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabaseReady, userClient } from './supabase.js'
declare global{namespace Express{interface Request{user?:{id:string;email?:string};sb?:SupabaseClient}}}
export async function requireAuth(req:Request,res:Response,next:NextFunction){
 if(!supabaseReady())return res.status(503).json({error:'Supabase is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY.'})
 const h=req.headers.authorization??'';const token=h.startsWith('Bearer ')?h.slice(7).trim():''
 if(!token)return res.status(401).json({error:'Please log in to continue.'})
 try{
  const sb=userClient(token);const{data,error}=await sb.auth.getUser(token) // verified by Supabase Auth
  if(error||!data.user)return res.status(401).json({error:'Your session has expired. Please log in again.'})
  req.user={id:data.user.id,email:data.user.email};req.sb=sb;next()
 }catch{res.status(503).json({error:'Could not reach the authentication service.'})}}
