import { GraduationCap, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
export const Logo=({to='/'}:{to?:string})=>(
 <Link to={to} className="flex items-center gap-2 font-head text-xl font-extrabold text-ink">
  <span className="icon-box h-10 w-10 bg-brand text-white"><GraduationCap size={22}/></span>Gyan Lelo</Link>)
export const IconBox=({icon:I,bg='bg-lav',size=48}:{icon:LucideIcon;bg?:string;size?:number})=>(
 <span className={`icon-box ${bg} text-deep`} style={{width:size,height:size}}><I size={size/2}/></span>)
export const Badge=({children,bg='bg-lav'}:{children:ReactNode;bg?:string})=><span className={`badge ${bg}`}>{children}</span>
export const Progress=({value}:{value:number})=>(
 <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-3 rounded-full bg-lav/70" style={{boxShadow:'inset 2px 2px 5px rgba(100,85,150,.18)'}}>
  <div className="h-full rounded-full bg-brand transition-all duration-700" style={{width:`${value}%`}}/></div>)
export const Avatar=({name,i=0}:{name:string;i?:number})=>{
 const bgs=['bg-pink','bg-sky','bg-mint','bg-peach'];
 return <span className={`icon-box h-12 w-12 shrink-0 rounded-full font-head font-bold text-deep ${bgs[i%4]}`} aria-hidden>{name[0]}</span>}
