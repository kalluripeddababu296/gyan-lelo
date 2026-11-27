import { useNavigate } from 'react-router-dom'
import ProfileForm from '../components/ProfileForm'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/ui'
export function Onboarding(){const{profile,signOut}=useAuth();const nav=useNavigate()
 return(<main className="mx-auto max-w-3xl p-5"><div className="flex items-center justify-between"><Logo/><button onClick={signOut} className="clay-btn-soft">Log out</button></div>
  <div className="clay mt-6 p-6 md:p-8"><h1 className="text-3xl">Welcome to Gyan Lelo!</h1><p className="mb-6 text-mute">Tell us about yourself so we can find your learning partners.</p>
   <ProfileForm initial={profile!} submitLabel="Save and continue" onSaved={()=>nav('/app',{replace:true})}/></div></main>)}
export function ProfilePage(){const{profile}=useAuth()
 return(<div className="max-w-3xl"><h1 className="text-3xl">My profile</h1><p className="mb-6 text-mute">Keep your skills and availability up to date.</p><div className="clay p-6 md:p-8"><ProfileForm initial={profile!} submitLabel="Save changes" onSaved={()=>{}}/></div></div>)}
