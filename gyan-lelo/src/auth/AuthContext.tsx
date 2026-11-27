import { createContext,useContext,useEffect,useState,useCallback,type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { api } from '../api'
export type Skill={name:string;level:'beginner'|'intermediate'|'advanced'}
export type Profile={id:string;full_name:string;college:string|null;course:string|null;bio:string|null;learning_goals:string|null;preferred_language:string;role:string;onboarding_completed:boolean;teach:Skill[];learn:Skill[];availability:{day:number;slot:'morning'|'afternoon'|'evening'}[]}
type Ctx={session:Session|null;profile:Profile|null;loading:boolean;profileError:string;recovery:boolean;refresh:()=>Promise<void>;signOut:()=>Promise<void>}
const C=createContext<Ctx>(null as any)
export const useAuth=()=>useContext(C)
export function AuthProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null); const [ready,setReady]=useState(false); const [profile,setProfile]=useState<Profile|null>(null); const [profileError,setPE]=useState(''); const [recovery,setRecovery]=useState(false); const [pLoading,setPL]=useState(false)
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setSession(data.session);setReady(true)})
  const{data:{subscription}}=supabase.auth.onAuthStateChange((ev,s)=>{setSession(s);if(ev==='PASSWORD_RECOVERY')setRecovery(true)});return()=>subscription.unsubscribe()},[])
 const load=useCallback(async()=>{setPL(true);setPE('');try{setProfile(await api<Profile>('GET','/api/profiles/me'))}catch(e:any){setPE(e.message)}finally{setPL(false)}},[])
 const uid=session?.user.id
 useEffect(()=>{if(uid)load();else{setProfile(null);setPE('')}},[uid,load])
 const signOut=async()=>{await supabase.auth.signOut();setProfile(null)}
 return <C.Provider value={{session,profile,loading:!ready||(!!uid&&pLoading&&!profile),profileError,recovery,refresh:load,signOut}}>{children}</C.Provider>}
