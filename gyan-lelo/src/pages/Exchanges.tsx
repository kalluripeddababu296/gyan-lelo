import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X, CalendarPlus } from 'lucide-react'
import { api } from '../api'
import { Badge } from '../components/ui'

type Ex = {
  id: string; direction: 'received' | 'sent'; other_id: string; other_name: string
  offered_skill: string; requested_skill: string; message: string | null; status: string; created_at: string | null
}

const badge = (s: string) =>
  s === 'accepted' ? <Badge bg="bg-mint">Accepted</Badge>
  : s === 'declined' ? <Badge bg="bg-peach">Declined</Badge>
  : <Badge bg="bg-sky">Pending</Badge>

export default function Exchanges() {
  const [list, setList] = useState<Ex[]>([])
  const [tab, setTab] = useState<'received' | 'sent'>('received')
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    try { setList(await api<Ex[]>('GET', '/api/exchanges')); setErr('') }
    catch (e: any) { setErr(e.message) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const respond = async (id: string, action: 'accept' | 'decline') => {
    setBusyId(id); setErr('')
    try { await api('POST', `/api/exchanges/${id}/respond`, { action }); await load() }
    catch (e: any) { setErr(e.message) } finally { setBusyId('') }
  }

  const shown = list.filter(x => x.direction === tab)
  const pendingCount = list.filter(x => x.direction === 'received' && x.status === 'pending').length

  return (
    <div>
      <h1 className="text-3xl">Exchange Requests</h1>
      <p className="mt-1 text-mute">Accept requests from other students, then schedule a video call with them.</p>
      {err && <p role="alert" className="mt-4 text-sm font-medium text-bad">{err}</p>}

      <div className="mt-6 flex gap-2">
        <button onClick={() => setTab('received')} className={tab === 'received' ? 'clay-btn' : 'clay-btn-soft'}>
          Received{pendingCount ? ` (${pendingCount} new)` : ''}
        </button>
        <button onClick={() => setTab('sent')} className={tab === 'sent' ? 'clay-btn' : 'clay-btn-soft'}>Sent</button>
      </div>

      {loading ? <p className="mt-6 text-mute">Loading…</p> : !shown.length ? (
        <div className="clay mt-6 max-w-xl p-8 text-center text-mute">
          {tab === 'received' ? 'No requests received yet.' : <>You have not sent any requests. Find someone in <Link to="/app/discover" className="font-medium underline">Discover Skills</Link>.</>}
        </div>
      ) : (
        <ul className="mt-6 max-w-3xl space-y-3">
          {shown.map(x => (
            <li key={x.id} className="clay flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {tab === 'received'
                    ? `${x.other_name} wants to teach you ${x.offered_skill}`
                    : `You offered ${x.offered_skill} to ${x.other_name}`}
                </p>
                <p className="text-sm text-mute">
                  {tab === 'received' ? `In return for: ${x.requested_skill}` : `You asked to learn: ${x.requested_skill}`}
                  {x.created_at ? ` · ${new Date(x.created_at).toLocaleDateString()}` : ''}
                </p>
                {x.message && <p className="mt-1 text-sm">“{x.message}”</p>}
              </div>
              {tab === 'received' && x.status === 'pending' ? (
                <div className="flex gap-2">
                  <button disabled={busyId === x.id} onClick={() => respond(x.id, 'accept')} className="clay-btn"><Check size={16} />Accept</button>
                  <button disabled={busyId === x.id} onClick={() => respond(x.id, 'decline')} className="clay-btn-soft"><X size={16} />Reject</button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {badge(x.status)}
                  {x.status === 'accepted' && <Link to="/app/sessions" className="clay-btn-soft"><CalendarPlus size={16} />Schedule</Link>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
