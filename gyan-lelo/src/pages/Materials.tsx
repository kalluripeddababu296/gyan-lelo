import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { FileText, Image as ImageIcon, Upload, Download, Trash2, File as FileIcon } from 'lucide-react'
import { supabase } from '../supabase'
import { useAuth } from '../auth/AuthContext'
import { Badge } from '../components/ui'

type Mat = { id: string; title: string; skill: string | null; file_name: string; mime_type: string; size_bytes: number; path: string; created_at: string }

const MAX = 20 * 1024 * 1024
const OK = ['application/pdf', 'text/plain', 'text/markdown', 'image/png', 'image/jpeg', 'image/webp', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation']
const ACCEPT = '.pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx'
const size = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`
const Icon = ({ m }: { m: string }) => m.startsWith('image/') ? <ImageIcon size={20} /> : m === 'application/pdf' || m.startsWith('text/') ? <FileText size={20} /> : <FileIcon size={20} />

export default function Materials() {
  const { session } = useAuth()
  const uid = session?.user.id
  const [list, setList] = useState<Mat[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const r = await supabase.from('materials').select('*').order('created_at', { ascending: false })
    if (r.error) setErr(r.error.message.includes('materials') ? 'Study materials are not set up yet. Run supabase/migrations/0004_study_materials.sql in the Supabase SQL Editor.' : r.error.message)
    else { setList(r.data as Mat[]); setErr('') }
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const pick = (f: File | null) => {
    setErr('')
    if (!f) { setFile(null); return }
    if (f.size > MAX) { setErr('That file is over 20 MB.'); return }
    if (!OK.includes(f.type)) { setErr('Unsupported type. Use PDF, Word, PowerPoint, text, or an image.'); return }
    setFile(f); if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, 120))
  }

  const upload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    if (!file || !uid) return setErr('Choose a file first.')
    setBusy(true); setErr('')
    const ext = (file.name.match(/\.[A-Za-z0-9]{1,8}$/)?.[0] ?? '').toLowerCase()
    const path = `${uid}/${crypto.randomUUID()}${ext}`
    try {
      const up = await supabase.storage.from('materials').upload(path, file, { contentType: file.type, upsert: false })
      if (up.error) throw up.error
      const skill = String(new FormData(form).get('skill') ?? '').trim()
      const ins = await supabase.from('materials').insert({ title: title.trim(), skill: skill || null, file_name: file.name.slice(0, 200), mime_type: file.type, size_bytes: file.size, path })
      if (ins.error) { await supabase.storage.from('materials').remove([path]); throw ins.error }
      form.reset(); setFile(null); setTitle(''); if (input.current) input.current.value = ''
      await load()
    } catch (x: any) { setErr(x.message || 'Upload failed.') } finally { setBusy(false) }
  }

  const open = async (m: Mat) => {
    const r = await supabase.storage.from('materials').createSignedUrl(m.path, 60, { download: m.file_name })
    if (r.error) return setErr(r.error.message)
    window.location.href = r.data.signedUrl
  }

  const remove = async (m: Mat) => {
    if (!confirm(`Delete "${m.title}"?`)) return
    const s = await supabase.storage.from('materials').remove([m.path])
    if (s.error) return setErr(s.error.message)
    const d = await supabase.from('materials').delete().eq('id', m.id)
    if (d.error) return setErr(d.error.message)
    await load()
  }

  return (
    <div>
      <h1 className="text-3xl">Study Materials</h1>
      <p className="mt-1 text-mute">Upload notes, PDFs and slides. Only you can see them.</p>
      {err && <p role="alert" className="mt-4 text-sm font-medium text-bad">{err}</p>}

      <form onSubmit={upload} className="clay mt-6 max-w-2xl space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg"><Upload size={18} />Upload a file</h2>
        <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0] ?? null) }}
          className="rounded-2xl border-2 border-dashed border-line p-6 text-center">
          <input ref={input} id="file" type="file" accept={ACCEPT} className="sr-only" onChange={e => pick(e.target.files?.[0] ?? null)} />
          <label htmlFor="file" className="clay-btn-soft cursor-pointer">Choose file</label>
          <p className="mt-3 text-sm text-mute">{file ? `${file.name} · ${size(file.size)}` : 'or drop it here · PDF, Word, PowerPoint, text, images · up to 20 MB'}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="title" className="mb-1 block text-sm font-medium">Title</label>
            <input id="title" required maxLength={120} className="clay-input" value={title} onChange={e => setTitle(e.target.value)} /></div>
          <div><label htmlFor="skill" className="mb-1 block text-sm font-medium">Skill / subject (optional)</label>
            <input id="skill" name="skill" maxLength={50} className="clay-input" placeholder="e.g. Python" /></div>
        </div>
        <button disabled={busy || !file} className="clay-btn">{busy ? 'Uploading…' : 'Upload'}</button>
      </form>

      <h2 className="mt-8 text-xl">Your files</h2>
      {loading ? <p className="mt-3 text-mute">Loading…</p> : !list.length ? <p className="mt-3 text-mute">Nothing uploaded yet.</p> :
        <ul className="mt-3 space-y-3">{list.map(m => (
          <li key={m.id} className="clay flex flex-wrap items-center gap-3 p-4">
            <span className="icon-box h-11 w-11 bg-lav text-deep"><Icon m={m.mime_type} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{m.title}</p>
              <p className="truncate text-sm text-mute">{m.file_name} · {size(m.size_bytes)} · {new Date(m.created_at).toLocaleDateString()}</p>
            </div>
            {m.skill && <Badge>{m.skill}</Badge>}
            <button onClick={() => open(m)} className="clay-btn-soft !p-3" aria-label={`Download ${m.title}`}><Download size={16} /></button>
            <button onClick={() => remove(m)} className="clay-btn-soft !p-3" aria-label={`Delete ${m.title}`}><Trash2 size={16} /></button>
          </li>))}</ul>}
    </div>
  )
}
