import { useEffect, useMemo, useState } from 'react'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import { api } from '../api'
import { Avatar, Badge } from '../components/ui'

type Skill = {
  name: string
  level: string
}

type Availability = {
  day: number
  slot: string | null
}

type Student = {
  id: string
  name: string
  college: string | null
  course: string | null
  bio: string | null
  lang: string
  teaches: Skill[]
  wants: Skill[]
  availability: Availability[]
}

type MyProfile = {
  teach: Skill[]
  learn: Skill[]
}

type ExchangeResponse = {
  message: string
  request: {
    id: string
    status: string
  }
}

function matchScore(student: Student, me: MyProfile) {
  const theirTeaching = student.teaches.map(x => x.name.toLowerCase())
  const theirLearning = student.wants.map(x => x.name.toLowerCase())

  const myTeaching = me.teach.map(x => x.name.toLowerCase())
  const myLearning = me.learn.map(x => x.name.toLowerCase())

  const canTeachMe = theirTeaching.some(x => myLearning.includes(x))
  const canLearnFromMe = theirLearning.some(x => myTeaching.includes(x))

  const mutual = canTeachMe && canLearnFromMe

  const score = mutual ? 100 : canTeachMe ? 60 : canLearnFromMe ? 40 : 10

  return { pct: score, mutual }
}

function availabilityText(items: Availability[]) {
  if (!items.length) return 'Availability not added'

  const days = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ]

  return items
    .map(x => `${days[x.day] ?? 'Day'} (${x.slot ?? 'Available'})`)
    .join(', ')
}

export default function Discover() {
  const [q, setQ] = useState('')
  const [lang, setLang] = useState('All')
  const [teachSkill, setTeachSkill] = useState('All')
  const [wantSkill, setWantSkill] = useState('All')
  const [level, setLevel] = useState('All')
  const [matchType, setMatchType] = useState('All')
  const [day, setDay] = useState('All')
  const [slot, setSlot] = useState('All')
  const [course, setCourse] = useState('All')
  const [sort, setSort] = useState('match')
  const [students, setStudents] = useState<Student[]>([])
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [offeredSkill, setOfferedSkill] = useState('')
  const [requestedSkill, setRequestedSkill] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [requestSuccess, setRequestSuccess] = useState('')

  useEffect(() => {
    async function loadStudents() {
      try {
        setLoading(true)
        setError('')

        const [studentData, profileData] = await Promise.all([
          api<Student[]>('GET', '/api/discover'),
          api<MyProfile>('GET', '/api/profiles/me')
        ])

        setStudents(studentData)
        setMyProfile(profileData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load students.')
      } finally {
        setLoading(false)
      }
    }

    loadStudents()
  }, [])

  const uniq = (a: string[]) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y))
  const teachOptions = useMemo(() => uniq(students.flatMap(s => s.teaches.map(x => x.name))), [students])
  const wantOptions = useMemo(() => uniq(students.flatMap(s => s.wants.map(x => x.name))), [students])
  const courseOptions = useMemo(() => uniq(students.map(s => s.course ?? '')), [students])
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const activeFilters = [lang, teachSkill, wantSkill, level, matchType, day, slot, course].filter(v => v !== 'All').length + (q ? 1 : 0)
  const clearFilters = () => { setQ(''); setLang('All'); setTeachSkill('All'); setWantSkill('All'); setLevel('All'); setMatchType('All'); setDay('All'); setSlot('All'); setCourse('All') }

  const list = useMemo(() => {
    if (!myProfile) return []
    const myTeach = myProfile.teach.map(x => x.name.toLowerCase())
    const myLearn = myProfile.learn.map(x => x.name.toLowerCase())

    return students
      .map(s => ({ s, m: matchScore(s, myProfile) }))
      .filter(({ s, m }) => {
        if (lang !== 'All' && s.lang !== lang) return false
        if (course !== 'All' && s.course !== course) return false
        if (teachSkill !== 'All' && !s.teaches.some(x => x.name === teachSkill && (level === 'All' || x.level === level))) return false
        if (wantSkill !== 'All' && !s.wants.some(x => x.name === wantSkill)) return false
        if (teachSkill === 'All' && level !== 'All' && !s.teaches.some(x => x.level === level)) return false
        if (day !== 'All' && !s.availability.some(a => String(a.day) === day && (slot === 'All' || a.slot === slot))) return false
        if (day === 'All' && slot !== 'All' && !s.availability.some(a => a.slot === slot)) return false
        const canTeachMe = s.teaches.some(x => myLearn.includes(x.name.toLowerCase()))
        const wantsMine = s.wants.some(x => myTeach.includes(x.name.toLowerCase()))
        if (matchType === 'mutual' && !m.mutual) return false
        if (matchType === 'teachMe' && !canTeachMe) return false
        if (matchType === 'wantsMine' && !wantsMine) return false

        const text = [s.name, s.college ?? '', s.course ?? '', s.bio ?? '', ...s.teaches.map(x => x.name), ...s.wants.map(x => x.name)].join(' ').toLowerCase()
        return text.includes(q.toLowerCase())
      })
      .sort((a, b) => sort === 'name' ? a.s.name.localeCompare(b.s.name) : sort === 'skills' ? b.s.teaches.length - a.s.teaches.length : b.m.pct - a.m.pct)
  }, [students, myProfile, q, lang, teachSkill, wantSkill, level, matchType, day, slot, course, sort])

  function openRequest(student: Student) {
    setSelectedStudent(student)
    setOfferedSkill(myProfile?.teach[0]?.name ?? '')
    setRequestedSkill(student.wants[0]?.name ?? '')
    setMessage('')
    setRequestError('')
    setRequestSuccess('')
  }

  async function sendRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!selectedStudent) return

    if (!offeredSkill || !requestedSkill) {
      setRequestError('Please select both skills.')
      return
    }

    try {
      setSending(true)
      setRequestError('')
      setRequestSuccess('')

      const result = await api<ExchangeResponse>(
        'POST',
        '/api/discover/requests',
        {
          receiver_id: selectedStudent.id,
          offered_skill: offeredSkill,
          requested_skill: requestedSkill,
          message: message.trim() || undefined
        }
      )

      setRequestSuccess(result.message)
    } catch (err) {
      setRequestError(
        err instanceof Error ? err.message : 'Unable to send exchange request.'
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <h1 className="text-3xl">Discover Skills</h1>

      <p className="text-mute">
        Find real learning partners and start exchanging skills.
        Match scores are estimates based on skill compatibility.
      </p>

      <div className="my-6 flex flex-wrap gap-3">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">Search</span>

          <Search
            size={16}
            className="absolute left-4 top-3.5 text-mute"
          />

          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            className="clay-input pl-10"
            placeholder="Search skills or students..."
          />
        </label>

      </div>

      <div className="clay mb-6 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal size={16} />Filters{activeFilters > 0 && <Badge>{activeFilters} active</Badge>}</p>
          {activeFilters > 0 && <button type="button" onClick={clearFilters} className="text-sm font-semibold text-deep underline">Clear all</button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([
            ['Can teach', teachSkill, setTeachSkill, teachOptions.map(x => [x, x]), 'Any skill'],
            ['Wants to learn', wantSkill, setWantSkill, wantOptions.map(x => [x, x]), 'Any skill'],
            ['Level', level, setLevel, [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], 'Any level'],
            ['Match type', matchType, setMatchType, [['mutual', 'Mutual match'], ['teachMe', 'Can teach me'], ['wantsMine', 'Wants what I teach']], 'All students'],
            ['Language', lang, setLang, ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali'].map(x => [x, x]), 'Any language'],
            ['Available on', day, setDay, DAYS.map((d, i) => [String(i), d]), 'Any day'],
            ['Time of day', slot, setSlot, [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']], 'Any time'],
            ['Course', course, setCourse, courseOptions.map(x => [x, x]), 'Any course']
          ] as [string, string, (v: string) => void, string[][], string][]).map(([label, val, set, opts, all]) => (
            <div key={label}>
              <label className="mb-1 block text-xs font-medium text-mute">{label}</label>
              <select value={val} onChange={e => set(e.target.value)} className="clay-input">
                <option value="All">{all}</option>
                {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-mute">{loading ? '' : `${list.length} of ${students.length} students`}</span>
          <label className="flex items-center gap-2 text-mute">Sort by
            <select value={sort} onChange={e => setSort(e.target.value)} className="clay-input !w-auto !py-2">
              <option value="match">Best match</option><option value="name">Name (A–Z)</option><option value="skills">Most skills taught</option>
            </select></label>
        </div>
      </div>

      {loading && (
        <p className="clay p-8 text-center text-mute">
          Loading learning partners...
        </p>
      )}

      {error && (
        <div className="clay p-6 text-center">
          <p className="text-red-500">{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="clay-btn mt-4"
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && list.length === 0 && (
        <p className="clay p-8 text-center text-mute">
          No students match your filters. Try another skill or language.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {list.map(({ s, m }, i) => (
          <article
            key={s.id}
            className="clay clay-lift p-5"
          >
            <div className="flex items-center gap-3">
              <Avatar name={s.name} i={i} />

              <div className="flex-1">
                <h2 className="text-lg">{s.name}</h2>

                <p className="text-xs text-mute">
                  {[s.course, s.college].filter(Boolean).join(' • ') || 'Student'}
                </p>
              </div>

              <Badge bg="bg-mint">
                {m.pct}% match
              </Badge>
            </div>

            {m.mutual && (
              <div className="mt-3">
                <Badge bg="bg-pink">
                  Mutual Skill Match
                </Badge>
              </div>
            )}

            {s.bio && (
              <p className="mt-3 text-sm text-mute">
                {s.bio}
              </p>
            )}

            <div className="mt-4 text-sm">
              <p className="text-mute">Teaches</p>

              <div className="mt-1 flex flex-wrap gap-2">
                {s.teaches.length ? (
                  s.teaches.map(t => (
                    <Badge key={t.name} bg="bg-sky">
                      {t.name} · {t.level}
                    </Badge>
                  ))
                ) : (
                  <span className="text-mute">Not added</span>
                )}
              </div>
            </div>

            <div className="mt-3 text-sm">
              <p className="text-mute">Wants to learn</p>

              <div className="mt-1 flex flex-wrap gap-2">
                {s.wants.length ? (
                  s.wants.map(t => (
                    <Badge key={t.name} bg="bg-peach">
                      {t.name} · {t.level}
                    </Badge>
                  ))
                ) : (
                  <span className="text-mute">Not added</span>
                )}
              </div>
            </div>

            <p className="mt-3 text-xs text-mute">
              {s.lang} · {availabilityText(s.availability)}
            </p>

            <button
              className="clay-btn mt-4 w-full"
              disabled={!myProfile?.teach.length || !s.wants.length}
              onClick={() => openRequest(s)}
            >
              Request Exchange
            </button>
          </article>
        ))}
      </div>

      {/* Exchange Request Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="clay w-full max-w-lg p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl">Request Skill Exchange</h2>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="clay-btn p-2"
                disabled={sending}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-5 text-sm text-mute">
              Send a skill exchange request to {selectedStudent.name}.
            </p>

            {!requestSuccess ? (
              <form onSubmit={sendRequest} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm">
                    I can teach
                  </label>

                  <select
                    value={offeredSkill}
                    onChange={e => setOfferedSkill(e.target.value)}
                    className="clay-input"
                    required
                  >
                    <option value="">Select your teaching skill</option>

                    {myProfile?.teach.map(skill => (
                      <option key={skill.name} value={skill.name}>
                        {skill.name} · {skill.level}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm">
                    I want to learn from {selectedStudent.name}
                  </label>

                  <select
                    value={requestedSkill}
                    onChange={e => setRequestedSkill(e.target.value)}
                    className="clay-input"
                    required
                  >
                    <option value="">Select a skill</option>

                    {selectedStudent.wants.map(skill => (
                      <option key={skill.name} value={skill.name}>
                        {skill.name} · {skill.level}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm">
                    Message (optional)
                  </label>

                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    className="clay-input min-h-24 resize-y"
                    maxLength={500}
                    placeholder="Hi! I would like to exchange skills with you..."
                  />

                  <p className="mt-1 text-right text-xs text-mute">
                    {message.length}/500
                  </p>
                </div>

                {requestError && (
                  <p className="text-sm text-red-500">
                    {requestError}
                  </p>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    className="clay-btn flex-1"
                    onClick={() => setSelectedStudent(null)}
                    disabled={sending}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="clay-btn flex-1"
                    disabled={sending || !offeredSkill || !requestedSkill}
                  >
                    {sending ? 'Sending...' : 'Send Request'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-5 text-center">
                <div className="mb-3 text-4xl">✓</div>

                <h3 className="text-lg">
                  Request Sent Successfully!
                </h3>

                <p className="mt-2 text-sm text-mute">
                  {requestSuccess}
                </p>

                <button
                  className="clay-btn mt-5 w-full"
                  onClick={() => setSelectedStudent(null)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}