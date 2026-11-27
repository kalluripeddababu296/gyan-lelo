import { Link } from 'react-router-dom'
import { Bell,UserPlus,CheckCircle2,CalendarDays,XCircle,CheckCheck } from 'lucide-react'
import { IconBox } from '../components/ui'
import { useNotifications,type Notif } from '../notifications'
const meta:Record<Notif['kind'],{icon:typeof Bell;bg:string}>={request:{icon:UserPlus,bg:'bg-lav'},reply:{icon:CheckCircle2,bg:'bg-mint'},session:{icon:CalendarDays,bg:'bg-sky'},cancel:{icon:XCircle,bg:'bg-peach'}}
const ago=(t:number)=>{const s=Math.round((Date.now()-t)/1000);if(s<0)return'';if(s<60)return'just now';const m=Math.round(s/60);if(m<60)return`${m} min ago`;const h=Math.round(m/60);if(h<24)return`${h} h ago`;return`${Math.round(h/24)} d ago`}
export default function Notifications(){
 const{items,unread,isRead,markRead,markAllRead,loading,error,reload}=useNotifications()
 return(<div className="max-w-2xl">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><h1 className="text-3xl">Notifications</h1><p className="text-mute">{unread?`${unread} unread`:'You are all caught up.'}</p></div>
   {unread>0&&<button onClick={markAllRead} className="clay-btn-soft"><CheckCheck size={16}/>Mark all as read</button>}</div>
  {error&&<div role="alert" className="mt-4 rounded-2xl bg-pink p-4 text-sm font-medium text-ink">{error}<button onClick={reload} className="clay-btn-soft ml-3 !px-3 !py-1">Retry</button></div>}
  {loading&&!items.length&&!error&&<p className="clay mt-6 p-8 text-center text-mute">Loading…</p>}
  {!loading&&!error&&!items.length&&<div className="clay mt-6 p-10 text-center text-mute">No notifications yet. Exchange requests, replies and upcoming sessions will show up here.</div>}
  <ul className="mt-6 space-y-3">{items.map(n=>{const{icon,bg}=meta[n.kind];const r=isRead(n.id);const t=ago(n.at)
   return(<li key={n.id}><Link to={n.to} onClick={()=>markRead(n.id)} className={`clay clay-lift flex items-start gap-4 p-4 ${r?'':'ring-2 ring-lav'}`}>
    <IconBox icon={icon} bg={bg} size={44}/>
    <div className="min-w-0 flex-1"><p className={`text-sm ${r?'font-medium':'font-bold'}`}>{n.title}</p><p className="text-sm text-mute">{n.body}</p>{t&&<p className="mt-1 text-xs text-mute">{t}</p>}</div>
    {!r&&<span aria-label="Unread" className="mt-2 h-3 w-3 shrink-0 rounded-full bg-brand"/>}
   </Link></li>)})}</ul></div>)}
