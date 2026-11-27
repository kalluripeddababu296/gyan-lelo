import { useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { LayoutDashboard,Search,Sparkles,Repeat,CalendarDays,BookOpen,FileText,ClipboardCheck,MessageCircleQuestion,Map,Mic,Headphones,BarChart3,Bell,Menu,UserRound,LogOut } from 'lucide-react'
import { Logo,Avatar } from './ui'
import { useAuth } from '../auth/AuthContext'
import { NotificationsProvider,useNotifications } from '../notifications'
const groups=[
 {t:'Overview',l:[['/app','Dashboard',LayoutDashboard],['/app/discover','Discover Skills',Search],['/app/my-skills','My Skills',Sparkles],['/app/exchanges','Exchange Requests',Repeat],['/app/sessions','Sessions',CalendarDays],['/app/materials','Study Materials',BookOpen]]},
 {t:'AI Learning',l:[['/app/ai/pdf','PDF Summarizer',FileText],['/app/ai/quiz','Quiz Generator',ClipboardCheck],['/app/ai/doubt','Doubt Solver',MessageCircleQuestion],['/app/ai/roadmap','Learning Roadmap',Map],['/app/ai/interview','Mock Interview',Mic],['/app/ai/voice','Voice Tutor',Headphones]]},
 {t:'Other',l:[['/app/profile','Profile',UserRound],['/app/progress','Progress',BarChart3],['/app/notifications','Notifications',Bell]]}] as const
export default function AppLayout(){return <NotificationsProvider><Shell/></NotificationsProvider>}
function Shell(){
 const [open,setOpen]=useState(false);const{profile,signOut}=useAuth();const{unread}=useNotifications()
 const nav=(
  <nav aria-label="Main" className="flex flex-col gap-4 overflow-y-auto p-4">
   <Logo to="/app"/>
   {groups.map(g=><div key={g.t}><p className="mb-1 px-3 text-xs font-semibold text-mute">{g.t}</p>
    {g.l.map(([to,label,I])=><NavLink key={to} to={to} end={to==='/app'} onClick={()=>setOpen(false)}
     className={({isActive})=>`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${isActive?'bg-lav text-deep shadow-[inset_2px_2px_5px_rgba(100,85,150,.15)]':'text-mute hover:bg-white/70'}`}><I size={18}/>{label}{label==='Notifications'&&unread>0&&<span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{unread>9?'9+':unread}</span>}</NavLink>)}</div>)}
  </nav>)
 return(<div className="min-h-screen lg:flex">
  <aside className="clay sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto rounded-none rounded-r-[28px] lg:block">{nav}</aside>
  {open&&<div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close menu" className="absolute inset-0 bg-ink/30" onClick={()=>setOpen(false)}/><aside className="clay relative h-full w-72 overflow-y-auto rounded-none rounded-r-[28px]">{nav}</aside></div>}
  <div className="min-w-0 flex-1 p-4 md:p-6">
   <header className="mb-6 flex items-center gap-3">
    <button className="clay-btn-soft !p-3 lg:hidden" aria-label="Open menu" onClick={()=>setOpen(true)}><Menu size={18}/></button>
    <label className="relative max-w-md flex-1"><span className="sr-only">Search</span><Search size={16} className="absolute left-4 top-3.5 text-mute"/><input className="clay-input pl-10" placeholder="Search skills, people, or topics…"/></label>
    <div className="ml-auto flex items-center gap-3"><Link to="/app/notifications" aria-label={unread?`Notifications, ${unread} unread`:'Notifications'} className="clay-btn-soft relative !p-3"><Bell size={18}/>{unread>0&&<span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{unread>9?'9+':unread}</span>}</Link><Link to="/app/profile" aria-label="My profile"><Avatar name={profile?.full_name||'?'}/></Link><button onClick={signOut} className="clay-btn-soft !p-3" aria-label="Log out"><LogOut size={18}/></button></div>
   </header>
   <Outlet/></div></div>)}
