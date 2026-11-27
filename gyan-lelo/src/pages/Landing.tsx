import { Link } from 'react-router-dom'
import { Share2,Handshake,Sparkles,Star,Code2,Globe,Database,Palette,Video,MessageSquare,Languages,Briefcase } from 'lucide-react'
import { Logo,IconBox,Badge,Progress,Avatar } from '../components/ui'
import { tools } from '../data'
const cats=[[Code2,'Programming'],[Globe,'Web Development'],[Database,'Data Science'],[Palette,'UI/UX Design'],[Video,'Video Editing'],[MessageSquare,'Communication'],[Languages,'Languages'],[Briefcase,'Business']] as const
const steps=[[Share2,'Share Your Skills','List what you can teach and what you want to learn.','bg-lav'],[Handshake,'Find Your Learning Partner','We suggest students whose skills complement yours.','bg-sky'],[Sparkles,'Learn and Grow with AI','Summaries, quizzes and interview practice between sessions.','bg-mint']] as const
export default function Landing(){
 return(<div>
  <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-5">
   <Logo/>
   <nav aria-label="Primary" className="hidden gap-6 text-sm font-medium text-mute md:flex">{[['How It Works','#how'],['Explore Skills','#skills'],['AI Learning','#ai'],['About','#faq']].map(([l,h])=><a key={l} href={h} className="hover:text-deep">{l}</a>)}</nav>
   <div className="flex gap-3"><Link to="/login" className="clay-btn-soft">Log In</Link><Link to="/register" className="clay-btn">Get Started</Link></div>
  </header>
  <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-2">
   <div><Badge>Peer learning, powered by AI</Badge>
    <h1 className="mt-5 text-5xl leading-tight md:text-6xl">Learn From People.<br/><span className="text-brand">Grow With AI.</span></h1>
    <p className="mt-5 max-w-md text-lg text-mute">Exchange skills with fellow students, master difficult concepts with AI, and turn your learning goals into real progress.</p>
    <div className="mt-8 flex flex-wrap gap-4"><Link to="/register" className="clay-btn !px-7 !py-4">Start Learning</Link><Link to="/app/discover" className="clay-btn-soft !px-7 !py-4">Explore Skills</Link></div></div>
   <div className="relative grid gap-5 sm:grid-cols-2" aria-label="Product preview (sample content)">
    <div className="clay p-5"><div className="flex items-center gap-3"><Avatar name="Rahul"/><div><p className="font-bold">Rahul</p><p className="text-xs text-mute">Python • Web Dev</p></div></div><span className="clay-btn mt-4 w-full">Connect</span></div>
    <div className="clay bg-mint p-5 sm:translate-y-6"><Badge bg="bg-white">AI Summary</Badge><ul className="mt-3 space-y-1 text-sm text-mute"><li>Key points</li><li>Flashcards</li><li>Quiz</li></ul></div>
    <div className="clay p-5"><p className="text-xs text-mute">Mutual Skill Match</p><div className="mt-2 flex items-center gap-2"><Avatar name="Priya" i={1}/><p className="font-bold">Priya · 95% est.</p></div><div className="mt-3 flex gap-1 text-warn">{[0,1,2,3,4].map(i=><Star key={i} size={14} fill="currentColor"/>)}</div></div>
    <div className="clay p-5 sm:translate-y-6"><p className="font-bold">Learning Progress</p><p className="mb-3 text-xs text-mute">Next: JavaScript</p><Progress value={75}/></div>
   </div>
  </section>
  <section id="how" className="mx-auto max-w-6xl px-5 py-14"><h2 className="mb-8 text-3xl">How it works</h2>
   <div className="grid gap-6 md:grid-cols-3">{steps.map(([I,t,d,bg])=><article key={t} className="clay clay-lift p-7"><IconBox icon={I} bg={bg} size={56}/><h3 className="mt-5 text-xl">{t}</h3><p className="mt-2 text-mute">{d}</p></article>)}</div></section>
  <section id="ai" className="mx-auto max-w-6xl px-5 py-14"><h2 className="mb-8 text-3xl">AI tools for every study session</h2>
   <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{tools.map(t=><article key={t.name} className={`clay clay-lift p-6 ${t.bg}`}><IconBox icon={t.icon} bg="bg-white" size={52}/><h3 className="mt-4 text-lg">{t.name}</h3><p className="mt-1 text-sm text-mute">{t.desc}</p>
    <Link to={t.path.startsWith('/')?'/app/discover':`/app/ai/${t.path}`} className="clay-btn mt-4 !py-2">Open tool</Link></article>)}</div></section>
  <section id="skills" className="mx-auto max-w-6xl px-5 py-14"><h2 className="mb-8 text-3xl">Skill categories</h2>
   <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{cats.map(([I,l])=><Link key={l} to="/app/discover" className="clay clay-lift flex items-center gap-3 p-4 font-semibold"><IconBox icon={I} size={40}/>{l}</Link>)}</div></section>
  <section id="faq" className="mx-auto max-w-3xl px-5 py-14"><h2 className="mb-6 text-3xl">FAQ</h2>
   {[['Is it free?','Pricing is not decided yet.'],['How are matches calculated?','A transparent, rule-based estimate using skills, availability, level and language.'],['Do sessions happen on Gyan Lelo?','Sessions use your own Zoom or Google Meet links.']].map(([q,a])=><details key={q} className="clay mb-3 p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-mute">{a}</p></details>)}</section>
  <section className="mx-auto max-w-4xl px-5 pb-16"><div className="clay bg-lav p-10 text-center"><h2 className="text-3xl">Ready to swap skills?</h2><Link to="/register" className="clay-btn mt-6 !px-8 !py-4">Create your profile</Link></div></section>
  <footer className="border-t border-line p-6 text-center text-sm text-mute">Gyan Lelo · Share Your Skills. Learn from Peers. Grow with AI.</footer>
 </div>)}
