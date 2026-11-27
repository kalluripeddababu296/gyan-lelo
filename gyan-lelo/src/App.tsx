import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import { Forgot,Reset,Verify } from './pages/AuthExtra'
import { Onboarding,ProfilePage } from './pages/ProfilePages'
import { Guard,PublicOnly } from './auth/Guards'
import Dashboard from './pages/Dashboard'
import Discover from './pages/Discover'
import PdfSummarizer from './pages/PdfSummarizer'
import Quiz from './pages/Quiz'
import Doubt from './pages/Doubt'
import Roadmap from './pages/Roadmap'
import Interview from './pages/Interview'
import Voice from './pages/Voice'
import Sessions from './pages/Sessions'
import Exchanges from './pages/Exchanges'
import SessionRoom from './pages/SessionRoom'
import MySkills from './pages/MySkills'
import Materials from './pages/Materials'
import Empty from './pages/Empty'
import Notifications from './pages/Notifications'
import ProgressPage from './pages/Progress'
export default function App(){
 return(<Routes>
  <Route path="/" element={<Landing/>}/>
  <Route element={<PublicOnly/>}>
   <Route path="/login" element={<Auth mode="login"/>}/>
   <Route path="/register" element={<Auth mode="register"/>}/>
   <Route path="/forgot-password" element={<Forgot/>}/>
  </Route>
  <Route path="/reset-password" element={<Reset/>}/>
  <Route path="/verify-email" element={<Verify/>}/>
  <Route path="/onboarding" element={<Guard onboarded={false}><Onboarding/></Guard>}/>
  <Route path="/app" element={<Guard onboarded><AppLayout/></Guard>}>
   <Route path="profile" element={<ProfilePage/>}/>
   <Route index element={<Dashboard/>}/>
   <Route path="discover" element={<Discover/>}/>
   <Route path="ai/pdf" element={<PdfSummarizer/>}/>
   <Route path="ai/quiz" element={<Quiz/>}/>
   <Route path="ai/doubt" element={<Doubt/>}/>
   <Route path="ai/roadmap" element={<Roadmap/>}/>
   <Route path="ai/interview" element={<Interview/>}/>
   <Route path="ai/voice" element={<Voice/>}/>
   <Route path="exchanges" element={<Exchanges/>}/>
   <Route path="sessions" element={<Sessions/>}/>
   <Route path="my-skills" element={<MySkills/>}/>
   <Route path="materials" element={<Materials/>}/>
   <Route path="sessions/:id/room" element={<SessionRoom/>}/>
   <Route path="progress" element={<ProgressPage/>}/>
   <Route path="notifications" element={<Notifications/>}/>
   <Route path="*" element={<Empty/>}/>
  </Route>
  <Route path="*" element={<Navigate to="/"/>}/>
 </Routes>)}
