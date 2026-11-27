import { useEffect,useState,type FormEvent } from 'react'
import { Link,useLocation,useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../auth/AuthContext'
import { Shell,Spinner } from '../auth/Guards'
export function Forgot(){
 const [sent,setSent]=useState(false);const [err,setErr]=useState('');const [busy,setBusy]=useState(false)
 const go=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setErr('');const email=String(new FormData(e.currentTarget).get('email')).trim()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return setErr('Enter a valid email address.')
  setBusy(true);const{error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});setBusy(false)
  if(error&&/rate|seconds/i.test(error.message))return setErr('Please wait a minute before trying again.')
  setSent(true)} // same message whether or not the account exists
 return(<Shell><h1 className="mt-6 text-2xl">Forgot password</h1>
  {sent?<p role="status" className="mt-4 text-sm text-ok">If an account exists for that email, a reset link is on its way. Check your inbox.</p>:
  <form onSubmit={go} className="mt-6 space-y-4" noValidate><div><label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label><input id="email" name="email" type="email" className="clay-input"/></div>
   {err&&<p role="alert" className="text-sm font-medium text-bad">{err}</p>}<button disabled={busy} className="clay-btn w-full">{busy?'Sending…':'Send reset link'}</button></form>}
  <p className="mt-5 text-sm"><Link className="font-semibold text-deep" to="/login">Back to log in</Link></p></Shell>)}
export function Reset(){
 const{session,loading}=useAuth();const nav=useNavigate();const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const [wait,setWait]=useState(true)
 useEffect(()=>{const t=setTimeout(()=>setWait(false),2500);return()=>clearTimeout(t)},[])
 if(loading||(!session&&wait))return <Spinner/>
 if(!session)return <Shell><h1 className="mt-6 text-2xl">Link expired</h1><p className="mt-2 text-sm text-mute">This reset link is invalid or has expired.</p><Link to="/forgot-password" className="clay-btn mt-4">Request a new link</Link></Shell>
 const go=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setErr('');const f=new FormData(e.currentTarget);const p=String(f.get('p')),c=String(f.get('c'))
  if(p.length<8)return setErr('Password must be at least 8 characters.');if(p!==c)return setErr('Passwords do not match.')
  setBusy(true);const{error}=await supabase.auth.updateUser({password:p});setBusy(false);if(error)return setErr(error.message);nav('/app',{replace:true})}
 return(<Shell><h1 className="mt-6 text-2xl">Set a new password</h1><form onSubmit={go} className="mt-6 space-y-4" noValidate>
  <div><label htmlFor="p" className="mb-1 block text-sm font-medium">New password</label><input id="p" name="p" type="password" autoComplete="new-password" className="clay-input"/></div>
  <div><label htmlFor="c" className="mb-1 block text-sm font-medium">Confirm password</label><input id="c" name="c" type="password" autoComplete="new-password" className="clay-input"/></div>
  {err&&<p role="alert" className="text-sm font-medium text-bad">{err}</p>}<button disabled={busy} className="clay-btn w-full">{busy?'Saving…':'Update password'}</button></form></Shell>)}
export function Verify(){
 const email=(useLocation().state as any)?.email as string|undefined;const [note,setNote]=useState('');const [cool,setCool]=useState(0)
 useEffect(()=>{if(cool<=0)return;const t=setTimeout(()=>setCool(cool-1),1000);return()=>clearTimeout(t)},[cool])
 const resend=async()=>{if(!email)return;const{error}=await supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:`${window.location.origin}/app`}});setNote(error?error.message:'Verification email sent again.');setCool(60)}
 return(<Shell><h1 className="mt-6 text-2xl">Check your email</h1><p className="mt-2 text-sm text-mute">{email?<>We sent a verification link to <b>{email}</b>. </>:'We sent you a verification link. '}Click it to activate your account, then log in.</p>
  {email&&<button disabled={cool>0} onClick={resend} className="clay-btn-soft mt-4">{cool>0?`Resend in ${cool}s`:'Resend email'}</button>}
  {note&&<p role="status" className="mt-3 text-sm text-ok">{note}</p>}<p className="mt-5 text-sm"><Link className="font-semibold text-deep" to="/login">Go to log in</Link></p></Shell>)}
