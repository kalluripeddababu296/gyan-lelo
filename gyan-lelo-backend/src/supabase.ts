import { createClient, type SupabaseClient } from '@supabase/supabase-js'
export const supabaseReady=()=>Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY)
// Anon key + the caller's JWT: Postgres Row Level Security applies to every query.
export const userClient=(token:string):SupabaseClient=>createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_ANON_KEY!,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false}})
