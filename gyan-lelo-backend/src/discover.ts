
import { Router } from 'express'
import { z } from 'zod'

export const discover = Router()

const SLOTS = {
  morning: '06:00',
  afternoon: '12:00',
  evening: '17:00'
} as const

// Fetch real student profiles
discover.get('/', async (req, res, next) => {
  try {
    const sb = req.sb!
    const currentUser = req.user!.id

    const p = await sb
      .from('profiles')
      .select('*')
      .eq('onboarding_completed', true)
      .neq('id', currentUser)

    if (p.error) throw p.error

    const students = p.data ?? []
    const ids = students.map((s: any) => s.id)

    if (!ids.length) return res.json([])

    const s = await sb
      .from('user_skills')
      .select('user_id, kind, level, skills(name)')
      .in('user_id', ids)

    if (s.error) throw s.error

    const a = await sb
      .from('availability')
      .select('user_id, day_of_week, start_time, end_time')
      .in('user_id', ids)

    if (a.error) throw a.error

    const result = students.map((student: any) => {
      const userSkills = (s.data ?? []).filter(
        (x: any) => x.user_id === student.id
      )

      const availability = (a.data ?? [])
        .filter((x: any) => x.user_id === student.id)
        .map((x: any) => {
          const slot = Object.entries(SLOTS).find(
            ([, time]) => String(x.start_time).startsWith(time)
          )?.[0]

          return {
            day: x.day_of_week,
            slot: slot ?? null,
            start_time: x.start_time,
            end_time: x.end_time
          }
        })

      return {
        id: student.id,
        name: student.full_name,
        college: student.college,
        course: student.course,
        bio: student.bio,
        learning_goals: student.learning_goals,
        lang: student.preferred_language,
        teaches: userSkills
          .filter((x: any) => x.kind === 'teach')
          .map((x: any) => ({
            name: x.skills?.name,
            level: x.level
          })),
        wants: userSkills
          .filter((x: any) => x.kind === 'learn')
          .map((x: any) => ({
            name: x.skills?.name,
            level: x.level
          })),
        availability
      }
    })

    res.json(result)
  } catch (error) {
    next(error)
  }
})

// Send an exchange request
const requestBody = z.object({
  receiver_id: z.string().uuid(),
  offered_skill: z.string().trim().min(1).max(50),
  requested_skill: z.string().trim().min(1).max(50),
  message: z.string().trim().max(500).optional()
})

discover.post('/requests', async (req, res, next) => {
  try {
    const parsed = requestBody.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid exchange request.',
        details: parsed.error.issues.map(issue => issue.message)
      })
    }

    const sb = req.sb!
    const sender_id = req.user!.id
    const { receiver_id, offered_skill, requested_skill, message } = parsed.data

    if (sender_id === receiver_id) {
      return res.status(400).json({
        error: 'You cannot send an exchange request to yourself.'
      })
    }

    // Verify receiver has completed their profile
    const receiver = await sb
      .from('profiles')
      .select('id')
      .eq('id', receiver_id)
      .eq('onboarding_completed', true)
      .maybeSingle()

    if (receiver.error) throw receiver.error

    if (!receiver.data) {
      return res.status(404).json({
        error: 'Student not found.'
      })
    }

    // Verify the sender can teach the offered skill
    const offered = await sb
      .from('user_skills')
      .select('id, skills!inner(name)')
      .eq('user_id', sender_id)
      .eq('kind', 'teach')
      .ilike('skills.name', offered_skill)
      .maybeSingle()

    if (offered.error) throw offered.error

    if (!offered.data) {
      return res.status(400).json({
        error: 'You have not added this skill to your teaching skills.'
      })
    }

    // Verify the receiver wants to learn the requested skill
    const requested = await sb
      .from('user_skills')
      .select('id, skills!inner(name)')
      .eq('user_id', receiver_id)
      .eq('kind', 'learn')
      .ilike('skills.name', requested_skill)
      .maybeSingle()

    if (requested.error) throw requested.error

    if (!requested.data) {
      return res.status(400).json({
        error: 'The student has not added this skill to their learning skills.'
      })
    }

    const { data, error } = await sb
      .from('exchange_requests')
      .insert({
        sender_id,
        receiver_id,
        offered_skill,
        requested_skill,
        message: message || null
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({
          error: 'You already have a pending request with this student.'
        })
      }

      throw error
    }

    res.status(201).json({
      message: 'Exchange request sent successfully!',
      request: data
    })
  } catch (error) {
    next(error)
  }
})
