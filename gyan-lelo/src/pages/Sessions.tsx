import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Video, CalendarPlus, X } from 'lucide-react'
import { api } from '../api'
import { Badge } from '../components/ui'

type Partner = { id: string; name: string; skills: string[] }
type Sess = { id: string; skill: string; topic: string | null; scheduled_at: string; duration_min: number; status: 'scheduled' | 'cancelled'; is_organizer: boolean; partner_id: string; partner_name: string }

const fmt = (iso: string) => new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Sessions() {
  const [list, setList] = useState<Sess[]>([])
  const [partners, setPartners] = useState<Partner[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [partnerId, setPartnerId] = useState('')
  const [now, setNow] = useState(Date.now())

  const load = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([api<Sess[]>('GET', '/api/sessions'), api<Partner[]>('GET', '/api/sessions/partners')])
      setList(s); setPartners(p); setErr('')
    } catch (e: any) { setErr(e.message) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t) }, [])

  const partner = partners.find(p => p.id === partnerId)
  const { upcoming, past } = useMemo(() => {
    const isPast = (s: Sess) => s.status === 'cancelled' || new Date(s.scheduled_at).getTime() + s.duration_min * 60_000 + 30 * 60_000 < now
    return { upcoming: list.filter(s => !isPast(s)), past: list.filter(isPast).reverse() }
  }, [list, now])

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('')
    const form = e.currentTarget
    const f = new FormData(form)
    const when = String(f.get('when'))
    if (!partnerId) return setErr('Choose who you want to meet.')
    if (!when) return setErr('Pick a date and time.')
    setBusy(true)
    try {
      await api('POST', '/api/sessions', {
        partner_id: partnerId, skill: String(f.get('skill')).trim(), topic: String(f.get('topic') ?? '').trim() || undefined,
        scheduled_at: new Date(when).toISOString(), duration_min: Number(f.get('duration'))
      })
      form.reset(); setPartnerId(''); await load()
    } catch (x: any) { setErr(x.message) } finally { setBusy(false) }
  }

  const cancel = async (id: string) => {
    if (!confirm('Cancel this session?')) return
    try { await api('POST', `/api/sessions/${id}/cancel`, {}); await load() } catch (x: any) { setErr(x.message) }
  }

  const canJoin = (s: Sess) => { const t = new Date(s.scheduled_at).getTime(); return now >= t - 10 * 60_000 && now <= t + s.duration_min * 60_000 + 30 * 60_000 }

  return (
    <div>
      <h1 className="text-3xl">Sessions</h1>
      <p className="mt-1 text-mute">Schedule a video call with a student whose exchange request was accepted.</p>
      {err && <p role="alert" className="mt-4 text-sm font-medium text-bad">{err}</p>}

      <form onSubmit={create} className="clay mt-6 max-w-2xl space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg"><CalendarPlus size={18} />New session</h2>
        {!loading && !partners.length && <p className="text-sm text-mute">No partners yet. A partner appears here once an exchange request between you is accepted (see Exchange Requests).</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="partner" className="mb-1 block text-sm font-medium">With</label>
            <select id="partner" className="clay-input" value={partnerId} onChange={e => setPartnerId(e.target.value)}>
              <option value="">Select a partner</option>{partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><label htmlFor="skill" className="mb-1 block text-sm font-medium">Skill</label>
            <input id="skill" name="skill" list="skills" maxLength={50} required className="clay-input" placeholder="e.g. Python" />
            <datalist id="skills">{partner?.skills.map(s => <option key={s} value={s} />)}</datalist></div>
          <div><label htmlFor="when" className="mb-1 block text-sm font-medium">Date and time</label>
            <input id="when" name="when" type="datetime-local" required className="clay-input" /></div>
          <div><label htmlFor="duration" className="mb-1 block text-sm font-medium">Length</label>
            <select id="duration" name="duration" defaultValue="30" className="clay-input">{[15, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutes</option>)}</select></div>
        </div>
        <div><label htmlFor="topic" className="mb-1 block text-sm font-medium">What will you cover? (optional)</label>
          <input id="topic" name="topic" maxLength={200} className="clay-input" /></div>
        <button disabled={busy || !partners.length} className="clay-btn">{busy ? 'Scheduling…' : 'Schedule session'}</button>
      </form>

      <h2 className="mt-8 text-xl">Upcoming</h2>
      {loading ? <p className="mt-3 text-mute">Loading…</p> : !upcoming.length ? <p className="mt-3 text-mute">No upcoming sessions.</p> :
        <ul className="mt-3 space-y-3">{upcoming.map(s => (
          <li key={s.id} className="clay flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.skill} with {s.partner_name}</p>
              <p className="text-sm text-mute">{fmt(s.scheduled_at)} · {s.duration_min} min{s.topic ? ` · ${s.topic}` : ''}</p>
            </div>
            {canJoin(s) ? <Link to={`/app/sessions/${s.id}/room`} className="clay-btn"><Video size={16} />Join call</Link> : <Badge>Opens 10 min before</Badge>}
            <button onClick={() => cancel(s.id)} className="clay-btn-soft !p-3" aria-label="Cancel session"><X size={16} /></button>
          </li>))}</ul>}

      {!!past.length && <><h2 className="mt-8 text-xl">Past and cancelled</h2>
        <ul className="mt-3 space-y-2">{past.map(s => (
          <li key={s.id} className="clay flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="flex-1">{s.skill} with {s.partner_name} · {fmt(s.scheduled_at)}</span>
            <Badge bg={s.status === 'cancelled' ? 'bg-peach' : 'bg-mint'}>{s.status === 'cancelled' ? 'Cancelled' : 'Completed'}</Badge></li>))}</ul></>}
    </div>
  )
}
