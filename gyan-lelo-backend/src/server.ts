import 'dotenv/config'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { ai } from './ai.js'
import { HttpError } from './llm.js'
import { requireAuth } from './auth.js'
import { profiles,skillsRouter } from './profiles.js'
import { discover } from './discover.js'
import { sessions,jaasStatus } from './sessions.js'
import { exchanges } from './exchanges.js'
const app=express()
app.set('trust proxy',1)
app.use(helmet())
app.use(cors({origin:(process.env.CLIENT_ORIGIN??'http://localhost:5173').split(',').map(o=>o.trim().replace(/\/+$/,'')).filter(Boolean)}))
// PDF routes carry a base64 file (20 MB max), so they get a bigger body limit, but only after login and a tight rate limit.
app.use('/api/ai/doc',requireAuth,rateLimit({keyGenerator:(req)=>req.user?.id??'anon',windowMs:60_000,limit:8,standardHeaders:true,legacyHeaders:false,message:{error:'Too many document requests. Please wait a minute.'}}),express.json({limit:'28mb'}))
app.use(express.json({limit:'100kb'}))
app.get('/api/health',(_q,r)=>r.json({ok:true,aiConfigured:Boolean(process.env.AI_API_KEY&&process.env.AI_MODEL),supabaseConfigured:Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY),jaasProblems:jaasStatus().problems}))
app.use('/api/profiles',requireAuth,profiles)
app.use('/api/discover',requireAuth,discover)
app.use('/api/sessions',requireAuth,sessions)
app.use('/api/exchanges',requireAuth,exchanges)
app.use('/api/ai',requireAuth,rateLimit({keyGenerator:(req)=>req.user?.id??'anon',windowMs:60_000,limit:30,standardHeaders:true,legacyHeaders:false,message:{error:'Too many requests. Please wait a minute.'}}),ai)
app.use((_q,r)=>r.status(404).json({error:'Not found.'}))
app.use((e:unknown,_q:Request,r:Response,_n:NextFunction)=>{
 if(e instanceof HttpError)return r.status(e.status).json({error:e.message})
 if((e as any)?.type==='entity.too.large')return r.status(413).json({error:'That file is too large (max 20 MB).'})
 if((e as any)?.type==='entity.parse.failed')return r.status(400).json({error:'Invalid JSON.'})
 console.error('Unhandled error:',(e as Error)?.message);r.status(500).json({error:'Server error.'})})
const port=Number(process.env.PORT??5000)
app.listen(port,()=>console.log(`Gyan Lelo API on http://localhost:${port}`))