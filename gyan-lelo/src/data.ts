// Static list of AI tools shown on Landing and Dashboard.
import { FileText, ClipboardCheck, MessageCircleQuestion, Map, Users, Mic, Headphones } from 'lucide-react'
export const tools=[
 {path:'pdf',name:'PDF Summarizer',desc:'Turn your PDFs into clear, concise summaries.',icon:FileText,bg:'bg-lav'},
 {path:'quiz',name:'Quiz Generator',desc:'Create quizzes from your study materials.',icon:ClipboardCheck,bg:'bg-peach'},
 {path:'doubt',name:'Doubt Solver',desc:'Ask questions and get instant explanations.',icon:MessageCircleQuestion,bg:'bg-sky'},
 {path:'roadmap',name:'Learning Roadmap',desc:'Get a personalized learning path.',icon:Map,bg:'bg-mint'},
 {path:'/discover',name:'Smart Skill Matching',desc:'Find the right learning partners.',icon:Users,bg:'bg-pink'},
 {path:'interview',name:'Mock Interviewer',desc:'Practice with AI and get feedback.',icon:Mic,bg:'bg-lav'},
 {path:'voice',name:'Voice Tutor',desc:'Learn through natural conversation.',icon:Headphones,bg:'bg-sky'}]
