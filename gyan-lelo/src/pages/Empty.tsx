import { useLocation } from 'react-router-dom'
const msg:Record<string,string>={'my-skills':'Add the skills you can teach and want to learn. Skill management arrives with the backend.','exchanges':'Requests you send or receive will be listed here.','sessions':'Scheduled sessions with your partners will appear here.','materials':'PDFs and notes you upload will be listed here.'}
export default function Empty(){
 const k=useLocation().pathname.split('/').filter(Boolean).pop()??''
 return(<div><h1 className="text-3xl capitalize">{k.replace(/-/g,' ')}</h1><div className="clay mt-6 max-w-xl p-10 text-center"><p className="text-mute">{msg[k]??'Nothing here yet.'}</p></div></div>)}
