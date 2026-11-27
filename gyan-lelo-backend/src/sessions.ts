import { Router } from 'express'
import { createSign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

export const sessions = Router()

const JOIN_EARLY_MS = 10 * 60_000 // can join 10 min before start
const JOIN_LATE_MS = 30 * 60_000 // and up to 30 min after the planned end

// ---- helpers ---------------------------------------------------------------
async function partnerIds(sb: any, me: string): Promise<Map<string, Set<string>>> {
  const r = await sb.from('exchange_requests').select('*').or(`sender_id.eq.${me},receiver_id.eq.${me}`)
  if (r.error) throw r.error
  const map = new Map<string, Set<string>>()
  for (const x of r.data ?? []) {
    if (String(x.status ?? '').toLowerCase() !== 'accepted') continue
    const other = x.sender_id === me ? x.receiver_id : x.sender_id
    if (!map.has(other)) map.set(other, new Set())
    for (const s of [x.offered_skill, x.requested_skill]) if (s) map.get(other)!.add(String(s))
  }
  return map
}

async function names(sb: any, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {}
  const r = await sb.from('profiles').select('id, full_name').in('id', ids)
  if (r.error) return {}
  return Object.fromEntries((r.data ?? []).map((p: any) => [p.id, p.full_name || 'Student']))
}

const clean = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '')

// Returns the JaaS settings, or a list of exactly what is missing.
export function jaasStatus(): { cfg: { appId: string; keyId: string; key: string } | null; problems: string[] } {
  const problems: string[] = []
  const appId = clean(process.env.JAAS_APP_ID)
  const keyId = clean(process.env.JAAS_KEY_ID)
  if (!appId) problems.push('JAAS_APP_ID is empty or missing in the backend .env')
  if (!keyId) problems.push('JAAS_KEY_ID is empty or missing in the backend .env')
  let key = clean(process.env.JAAS_PRIVATE_KEY).replace(/\\n/g, '\n')
  const file = clean(process.env.JAAS_PRIVATE_KEY_FILE)
  if (!key) {
    if (!file) problems.push('JAAS_PRIVATE_KEY_FILE is empty or missing in the backend .env')
    else {
      const here = dirname(fileURLToPath(import.meta.url))
      const tries = [resolve(process.cwd(), file), resolve(here, '..', file), resolve(here, '..', 'jaas.pk')]
      for (const t of tries) {
        try { key = readFileSync(t, 'utf8'); break } catch { /* try next */ }
      }
      if (!key) problems.push(`Key file not found. Looked for: ${tries.join(' | ')}`)
    }
  }
  if (key && !key.includes('PRIVATE KEY')) problems.push('The key file does not look like a private key (it should start with -----BEGIN PRIVATE KEY-----). Did you use the public key by mistake?')
  return { cfg: problems.length ? null : { appId, keyId, key }, problems }
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')

function jaasToken(c: { appId: string; keyId: string; key: string }, room: string, user: { id: string; name: string; email?: string }, expSec: number) {
  const now = Math.floor(Date.now() / 1000)
  const head = b64({ alg: 'RS256', kid: c.keyId, typ: 'JWT' })
  const body = b64({
    aud: 'jitsi', iss: 'chat', sub: c.appId, room,
    iat: now, nbf: now - 10, exp: expSec,
    context: { user: { id: user.id, name: user.name, email: user.email ?? '', moderator: 'true' }, features: {} }
  })
  const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(c.key).toString('base64url')
  return `${head}.${body}.${sig}`
}

// ---- routes ----------------------------------------------------------------
// People I can schedule with: anyone whose exchange request with me was accepted (either direction).
sessions.get('/partners', async (req, res, next) => {
  try {
    const sb = req.sb!
    const map = await partnerIds(sb, req.user!.id)
    const ids = [...map.keys()]
    const n = await names(sb, ids)
    res.json(ids.map(id => ({ id, name: n[id] ?? 'Student', skills: [...map.get(id)!] })))
  } catch (e) { next(e) }
})

sessions.get('/', async (req, res, next) => {
  try {
    const sb = req.sb!
    const me = req.user!.id
    const r = await sb.from('sessions').select('*').order('scheduled_at', { ascending: true })
    if (r.error) throw r.error
    const rows = r.data ?? []
    const n = await names(sb, [...new Set(rows.map((s: any) => (s.organizer_id === me ? s.partner_id : s.organizer_id)))] as string[])
    res.json(rows.map((s: any) => {
      const other = s.organizer_id === me ? s.partner_id : s.organizer_id
      return {
        id: s.id, skill: s.skill, topic: s.topic, scheduled_at: s.scheduled_at, duration_min: s.duration_min,
        status: s.status, is_organizer: s.organizer_id === me, partner_id: other, partner_name: n[other] ?? 'Your partner'
      }
    }))
  } catch (e) { next(e) }
})

const createBody = z.object({
  partner_id: z.string().uuid(),
  skill: z.string().trim().min(1).max(50),
  topic: z.string().trim().max(200).optional(),
  scheduled_at: z.string().datetime({ offset: true }),
  duration_min: z.number().int().min(15).max(180)
})

sessions.post('/', async (req, res, next) => {
  try {
    const p = createBody.safeParse(req.body)
    if (!p.success) return res.status(400).json({ error: 'Invalid session.', details: p.error.issues.map(i => i.message) })
    const sb = req.sb!
    const me = req.user!.id
    const { partner_id, skill, topic, scheduled_at, duration_min } = p.data
    if (partner_id === me) return res.status(400).json({ error: 'You cannot schedule a session with yourself.' })
    const when = new Date(scheduled_at).getTime()
    if (when < Date.now() + 5 * 60_000) return res.status(400).json({ error: 'Pick a time at least 5 minutes from now.' })
    if (when > Date.now() + 90 * 86_400_000) return res.status(400).json({ error: 'Sessions can be scheduled up to 90 days ahead.' })
    if (!(await partnerIds(sb, me)).has(partner_id)) return res.status(403).json({ error: 'You can only schedule sessions with students whose exchange request was accepted.' })
    const ins = await sb.from('sessions')
      .insert({ organizer_id: me, partner_id, skill, topic: topic || null, scheduled_at: new Date(when).toISOString(), duration_min })
      .select('id').single()
    if (ins.error) throw ins.error
    res.status(201).json({ id: ins.data.id })
  } catch (e) { next(e) }
})

sessions.post('/:id/cancel', async (req, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id)
    if (!id.success) return res.status(400).json({ error: 'Invalid session id.' })
    const r = await req.sb!.from('sessions').update({ status: 'cancelled' }).eq('id', id.data).eq('status', 'scheduled').select('id')
    if (r.error) throw r.error
    if (!r.data?.length) return res.status(404).json({ error: 'Session not found or already cancelled.' })
    res.json({ ok: true })
  } catch (e) { next(e) }
})

// Returns everything the browser needs to open the call. The signed token is only issued
// to the two people in the session, and only around the scheduled time.
sessions.post('/:id/join', async (req, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id)
    if (!id.success) return res.status(400).json({ error: 'Invalid session id.' })
    const { cfg, problems } = jaasStatus()
    if (!cfg) return res.status(503).json({ error: 'Video setup problem: ' + problems.join('. ') + '.' })
    const sb = req.sb!
    const me = req.user!
    const r = await sb.from('sessions').select('*').eq('id', id.data).maybeSingle()
    if (r.error) throw r.error
    const s: any = r.data
    if (!s) return res.status(404).json({ error: 'Session not found.' })
    if (s.status !== 'scheduled') return res.status(409).json({ error: 'This session was cancelled.' })
    const start = new Date(s.scheduled_at).getTime()
    const end = start + s.duration_min * 60_000
    const now = Date.now()
    if (now < start - JOIN_EARLY_MS) return res.status(425).json({ error: 'Too early. You can join 10 minutes before the start time.' })
    if (now > end + JOIN_LATE_MS) return res.status(410).json({ error: 'This session has ended.' })
    const me2 = await names(sb, [me.id])
    const name = me2[me.id] ?? me.email ?? 'Student'
    const token = jaasToken(cfg, s.room, { id: me.id, name, email: me.email }, Math.floor((end + JOIN_LATE_MS) / 1000))
    res.json({ appId: cfg.appId, room: s.room, jwt: token, displayName: name, skill: s.skill })
  } catch (e) { next(e) }
})