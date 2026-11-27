import { useState,type FormEvent } from 'react'
import { Link,useNavigate,useLocation } from 'react-router-dom'
import { Eye,EyeOff } from 'lucide-react'
import { supabase } from '../supabase'
import { Shell } from '../auth/Guards'
const emailOk=(e:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
export default function Auth({mode}:{mode:'login'|'register'}){
 const nav=useNavigate();const loc=useLocation() as any;const reg=mode==='register'
 const [show,setShow]=useState(false);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const [unconfirmed,setUn]=useState('');const [note,setNote]=useState('')
 const submit=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setErr('');setNote('');setUn('')
  const f=new FormData(e.currentTarget);const email=String(f.get('email')).trim(),password=String(f.get('password')),name=String(f.get('name')??'').trim()
  if(reg&&!name)return setErr('Please enter your full name.')
  if(!emailOk(email))return setErr('Enter a valid email address.')
  if(password.length<8)return setErr('Password must be at least 8 characters.')
  setBusy(true)
  try{
   if(reg){
    const{data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${window.location.origin}/app`}})
    if(error)return setErr(error.message)
    if(data.user&&data.user.identities?.length===0)return setErr('An account with this email already exists. Try logging in.')
    nav(data.session?'/onboarding':'/verify-email',{state:{email}})
   }else{
    const{error}=await supabase.auth.signInWithPassword({email,password})
    if(error){if(/not confirmed/i.test(error.message)){setUn(email);return setErr('Please verify your email first. Check your inbox.')}
     return setErr(/invalid login/i.test(error.message)?'Incorrect email or password.':error.message)}
    nav(loc.state?.from??'/app',{replace:true})}
  }finally{setBusy(false)}}
 const resend=async()=>{const{error}=await supabase.auth.resend({type:'signup',email:unconfirmed});setNote(error?error.message:'Verification email sent.')}
 return(<Shell><h1 className="mt-6 text-2xl">{reg?'Create your account':'Welcome back'}</h1>
  <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
   {reg&&<div><label htmlFor="name" className="mb-1 block text-sm font-medium">Full name</label><input id="name" name="name" autoComplete="name" maxLength={80} className="clay-input"/></div>}
   <div><label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label><input id="email" name="email" type="email" autoComplete="email" className="clay-input"/></div>
   <div><label htmlFor="pw" className="mb-1 block text-sm font-medium">Password</label><div className="relative"><input id="pw" name="password" type={show?'text':'password'} autoComplete={reg?'new-password':'current-password'} className="clay-input pr-12"/>
    <button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)} className="absolute right-3 top-3 text-mute">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
   {err&&<p role="alert" className="text-sm font-medium text-bad">{err}</p>}
   {unconfirmed&&<button type="button" onClick={resend} className="clay-btn-soft">Resend verification email</button>}
   {note&&<p role="status" className="text-sm font-medium text-ok">{note}</p>}
   <button disabled={busy} className="clay-btn w-full">{busy?'Please wait…':reg?'Create account':'Log in'}</button></form>
  {!reg&&<p className="mt-4 text-sm"><Link className="font-semibold text-deep" to="/forgot-password">Forgot password?</Link></p>}
  <p className="mt-4 text-sm text-mute">{reg?'Already have an account? ':'New here? '}<Link className="font-semibold text-deep" to={reg?'/login':'/register'}>{reg?'Log in':'Create an account'}</Link></p></Shell>)}
