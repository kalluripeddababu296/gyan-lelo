import { useState } from 'react'
import { Plus, X, GraduationCap, BookOpenCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth, type Profile, type Skill } from '../auth/AuthContext'
import { Badge } from '../components/ui'

type Kind = 'teach' | 'learn'
const LEVELS: Skill['level'][] = ['beginner', 'intermediate', 'advanced']
const SUGGEST = ['Python', 'Java', 'JavaScript', 'C++', 'DSA', 'SQL', 'React', 'Machine Learning', 'Data Analysis', 'UI/UX Design', 'Public Speaking', 'English Speaking', 'Excel', 'Digital Marketing']

function Panel({ kind, items, busy, onAdd, onRemove }: { kind: Kind; items: Skill[]; busy: boolean; onAdd: (s: Skill) => void; onRemove: (n: string) => void }) {
  const [name, setName] = useState('')
  const [level, setLevel] = useState<Skill['level']>('beginner')
  const teach = kind === 'teach'
  const Icon = teach ? GraduationCap : BookOpenCheck
  const add = (n = name) => {
    const v = n.trim()
    if (!v || items.some(x => x.name.toLowerCase() === v.toLowerCase())) return
    onAdd({ name: v, level }); setName('')
  }
  const hints = SUGGEST.filter(s => !items.some(x => x.name.toLowerCase() === s.toLowerCase())).slice(0, 8)
  return (
    <section className="clay p-6">
      <h2 className="flex items-center gap-2 text-xl"><Icon size={20} />{teach ? 'Skills I can teach' : 'Skills I want to learn'}</h2>
      <p className="mt-1 text-sm text-mute">{teach ? 'Others find you through these.' : 'Used to match you with people who can teach you.'}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input aria-label="Skill name" value={name} maxLength={50} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} className="clay-input min-w-[140px] flex-1" placeholder="e.g. Python" />
        <select aria-label="Level" value={level} onChange={e => setLevel(e.target.value as Skill['level'])} className="clay-input !w-auto">
          {LEVELS.map(l => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}</select>
        <button type="button" disabled={busy || !name.trim()} onClick={() => add()} className="clay-btn"><Plus size={16} />Add</button>
      </div>
      {!!hints.length && <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mute">Quick add:
        {hints.map(h => <button key={h} type="button" disabled={busy} onClick={() => add(h)} className="clay-btn-soft !px-3 !py-1 !text-xs">{h}</button>)}</p>}
      {!items.length ? <p className="mt-5 text-sm text-mute">Nothing added yet.</p> :
        <ul className="mt-5 flex flex-wrap gap-2">{items.map(s => (
          <li key={s.name}><Badge bg={teach ? 'bg-sky' : 'bg-peach'}>{s.name} · {s.level}
            <button type="button" disabled={busy} aria-label={`Remove ${s.name}`} onClick={() => onRemove(s.name)}><X size={12} /></button></Badge></li>))}</ul>}
    </section>
  )
}

export default function MySkills() {
  const { profile, refresh } = useAuth()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!profile) return null

  const save = async (patch: Partial<Pick<Profile, 'teach' | 'learn'>>) => {
    setBusy(true); setErr('')
    try {
      await api('PUT', '/api/profiles/me', {
        full_name: profile.full_name, college: profile.college ?? '', course: profile.course ?? '', bio: profile.bio ?? '',
        learning_goals: profile.learning_goals ?? '', preferred_language: profile.preferred_language,
        teach: profile.teach, learn: profile.learn, availability: profile.availability, ...patch
      })
      await refresh()
    } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  const change = (k: Kind, fn: (a: Skill[]) => Skill[]) => save({ [k]: fn(profile[k]) })

  return (
    <div>
      <h1 className="text-3xl">My Skills</h1>
      <p className="mt-1 text-mute">Add what you can teach and what you want to learn. Changes save instantly.</p>
      {err && <p role="alert" className="mt-4 text-sm font-medium text-bad">{err}</p>}
      <div className="mt-6 grid max-w-5xl gap-5 lg:grid-cols-2">
        <Panel kind="teach" items={profile.teach} busy={busy} onAdd={s => change('teach', a => [...a, s])} onRemove={n => change('teach', a => a.filter(x => x.name !== n))} />
        <Panel kind="learn" items={profile.learn} busy={busy} onAdd={s => change('learn', a => [...a, s])} onRemove={n => change('learn', a => a.filter(x => x.name !== n))} />
      </div>
      <p className="mt-6 text-sm text-mute">Ready to find partners? <Link to="/app/discover" className="font-semibold text-deep underline">Discover skills</Link></p>
    </div>
  )
}
