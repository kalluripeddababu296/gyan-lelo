import { Router } from 'express'
import { z } from 'zod'

export const exchanges = Router()

async function names(sb: any, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {}
  const r = await sb.from('profiles').select('id, full_name').in('id', ids)
  if (r.error) return {}
  return Object.fromEntries((r.data ?? []).map((p: any) => [p.id, p.full_name || 'Student']))
}

// All requests I sent or received.
exchanges.get('/', async (req, res, next) => {
  try {
    const sb = req.sb!
    const me = req.user!.id
    const r = await sb.from('exchange_requests').select('*').or(`sender_id.eq.${me},receiver_id.eq.${me}`)
    if (r.error) throw r.error
    const rows: any[] = r.data ?? []
    const n = await names(sb, [...new Set(rows.map(x => (x.sender_id === me ? x.receiver_id : x.sender_id)))] as string[])
    const out = rows.map(x => {
      const received = x.receiver_id === me
      const other = received ? x.sender_id : x.receiver_id
      return {
        id: x.id,
        direction: received ? 'received' : 'sent',
        other_id: other,
        other_name: n[other] ?? 'Student',
        offered_skill: x.offered_skill,
        requested_skill: x.requested_skill,
        message: x.message ?? null,
        status: String(x.status ?? 'pending').toLowerCase(),
        created_at: x.created_at ?? null
      }
    })
    out.sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    res.json(out)
  } catch (e) { next(e) }
})

const respondBody = z.object({ action: z.enum(['accept', 'decline']) })

// Only the receiver can accept or decline, and only while the request is pending.
exchanges.post('/:id/respond', async (req, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id)
    const body = respondBody.safeParse(req.body)
    if (!id.success || !body.success) return res.status(400).json({ error: 'Invalid request.' })
    const status = body.data.action === 'accept' ? 'accepted' : 'declined'
    const r = await req.sb!.from('exchange_requests')
      .update({ status })
      .eq('id', id.data)
      .eq('receiver_id', req.user!.id)
      .or('status.eq.pending,status.is.null')
      .select('id')
    if (r.error) throw r.error
    if (!r.data?.length) return res.status(404).json({ error: 'Request not found or already answered.' })
    res.json({ ok: true, status })
  } catch (e) { next(e) }
})
