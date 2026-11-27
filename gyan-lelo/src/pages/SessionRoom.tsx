import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api } from '../api'

declare global { interface Window { JitsiMeetExternalAPI?: any } }
type Join = { appId: string; room: string; jwt: string; displayName: string; skill: string }

const loadScript = (src: string) => new Promise<void>((ok, fail) => {
  const old = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
  if (old && window.JitsiMeetExternalAPI) return ok()
  const s = old ?? document.createElement('script')
  s.src = src; s.async = true
  s.onload = () => ok(); s.onerror = () => fail(new Error('Could not load the video service. Check your internet connection.'))
  if (!old) document.body.appendChild(s)
})

export default function SessionRoom() {
  const { id } = useParams()
  const nav = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const [err, setErr] = useState('')
  const [title, setTitle] = useState('')

  useEffect(() => {
    let api_: any = null
    let dead = false
    ;(async () => {
      try {
        const j = await api<Join>('POST', `/api/sessions/${id}/join`, {})
        await loadScript(`https://8x8.vc/${j.appId}/external_api.js`)
        if (dead || !box.current) return
        setTitle(j.skill)
        api_ = new window.JitsiMeetExternalAPI('8x8.vc', {
          roomName: `${j.appId}/${j.room}`, jwt: j.jwt, parentNode: box.current, width: '100%', height: '100%',
          userInfo: { displayName: j.displayName },
          configOverwrite: { prejoinPageEnabled: true, disableDeepLinking: true },
          interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false }
        })
        api_.addListener('readyToClose', () => nav('/app/sessions'))
      } catch (e: any) { if (!dead) setErr(e.message) }
    })()
    return () => { dead = true; try { api_?.dispose() } catch { /* already closed */ } }
  }, [id, nav])

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Link to="/app/sessions" className="clay-btn-soft !p-3" aria-label="Back to sessions"><ArrowLeft size={18} /></Link>
        <h1 className="text-2xl">{title ? `${title} session` : 'Video session'}</h1>
      </div>
      {err ? <div className="clay max-w-xl p-8"><p role="alert" className="font-medium text-bad">{err}</p><Link to="/app/sessions" className="clay-btn mt-4">Back to sessions</Link></div>
        : <div ref={box} className="clay h-[calc(100vh-11rem)] min-h-[420px] overflow-hidden" />}
    </div>
  )
}
