import { Navigate,Outlet,useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { configured } from '../supabase'
import { Logo } from '../components/ui'
export const Spinner=()=><div className="grid min-h-screen place-items-center" role="status"><div className="clay h-16 w-16 animate-pulse rounded-full"/><span className="sr-only">Loading…</span></div>
export const Shell=({children}:{children:ReactNode})=><main className="grid min-h-screen place-items-center p-5"><div className="clay w-full max-w-md p-8"><Logo/>{children}</div></main>
export function Setup(){return <Shell><h1 className="mt-6 text-2xl">Supabase setup needed</h1><p className="mt-2 text-sm text-mute">Create <code>.env</code> in the frontend folder with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example), then restart <code>npm run dev</code>.</p></Shell>}
export function PublicOnly(){const{session,loading}=useAuth();if(!configured)return <Setup/>;if(loading)return <Spinner/>;return session?<Navigate to="/app" replace/>:<Outlet/>}
// onboarded=true -> main app (needs a finished profile). onboarded=false -> profile setup page.
export function Guard({onboarded,children}:{onboarded:boolean;children:ReactNode}){
 const{session,profile,loading,profileError,refresh,signOut}=useAuth();const loc=useLocation()
 if(!configured)return <Setup/>
 if(loading)return <Spinner/>
 if(!session)return <Navigate to="/login" replace state={{from:loc.pathname}}/>
 if(profileError)return <Shell><h1 className="mt-6 text-2xl">Could not load your profile</h1><p role="alert" className="mt-2 text-sm text-bad">{profileError}</p><div className="mt-4 flex gap-3"><button onClick={refresh} className="clay-btn">Try again</button><button onClick={signOut} className="clay-btn-soft">Log out</button></div></Shell>
 if(!profile)return <Spinner/>
 if(onboarded&&!profile.onboarding_completed)return <Navigate to="/onboarding" replace/>
 return <>{children}</>}
