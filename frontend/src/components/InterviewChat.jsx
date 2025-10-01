import React, { useEffect, useState, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { appendChatEntry, setCurrentQuestionIndex, finalizeCandidate, updateCandidateProfile, setTimerState } from '../store/sessionSlice'
import axios from 'axios'

const LEVEL_TIMERS = { easy: 20, medium: 60, hard: 120 }

export default function InterviewChat({ candidateId }) {
  const dispatch = useDispatch()
  const session = useSelector((s) => s.session)
  const [question, setQuestion] = useState(null)
  const [index, setIndex] = useState(0)
  const [answerText, setAnswerText] = useState('')
  const [timeLeft, setTimeLeft] = useState(0)
  const [missingModal, setMissingModal] = useState(false)
  const [missingFields, setMissingFields] = useState({ name: '', email: '', phone: '' })
  const timerRef = useRef(null)

  // load candidate
  useEffect(() => {
    if (!candidateId) return
    const cand = session.candidates[candidateId]
    if (!cand) return
    if (cand.finished) {
      setQuestion(null)
      clearInterval(timerRef.current)
      return
    }
    // if missing fields and no chat started, prompt the modal
    const missing = {}
    if (!cand.profile.name) missing.name = ''
    if (!cand.profile.email) missing.email = ''
    if (!cand.profile.phone) missing.phone = ''
    if (Object.keys(missing).length && cand.chat.length === 0) {
      setMissingFields({ ...cand.profile, ...missing })
      setMissingModal(true)
      return
    }

    const idx = cand.currentQuestionIndex || 0
    setIndex(idx)
    // resume timer if persisted
    if (cand.remainingTime != null) fetchQuestion(idx, cand.remainingTime)
    else fetchQuestion(idx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateId, session])

  const fetchQuestion = async (idx, resumeSeconds = null) => {
    try {
      // const res = await axios.get(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/question/${idx}`)
      const res = await axios.get(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/question/${idx}`, { params: { candidateId } } )  // 👈 send candidateId in query
      const q = res.data.question
      setQuestion(q)
      const full = LEVEL_TIMERS[q.level] || 30
      const start = resumeSeconds != null ? resumeSeconds : full
      setTimeLeft(start)
      startTimer(start)
    } catch (err) {
      console.error(err)
    }
  }

  const startTimer = (startSeconds) => {
  clearInterval(timerRef.current)
  setTimeLeft(startSeconds)
  dispatch(setTimerState({ id: candidateId, remainingTime: startSeconds, timerRunning: true }))
  timerRef.current = setInterval(() => {
    setTimeLeft((prev) => {
      if (prev <= 1) {
        clearInterval(timerRef.current)
        dispatch(setTimerState({ id: candidateId, remainingTime: 0, timerRunning: false }))
        // auto-submit empty and trigger next timer
        setTimeout(() => submitAnswer(''), 100)  // small delay to allow state reset
        return 0
      }

      const n = prev - 1
      dispatch(setTimerState({ id: candidateId, remainingTime: n, timerRunning: true }))
      return n
    })
    }, 1000)
  }


  const submitAnswer = async (override = undefined) => {
    clearInterval(timerRef.current)
    dispatch(setTimerState({ id: candidateId, remainingTime: null, timerRunning: false }))
    const answer = override !== undefined ? override : answerText
    const entryBase = {
      question: question?.text || '',
      level: question?.level || '',
      index,
      answer,
      timestamp: Date.now(),
      score: null,
      feedback: null
    }
    // save the raw answer entry
    dispatch(appendChatEntry({ id: candidateId, entry: entryBase }))
    setAnswerText('')

    // call backend scoring
    try {
      const resp = await axios.post(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/score`, {
        question,
        answer
      })
      const { score, feedback } = resp.data
      const scored = { ...entryBase, score: Number(score) || 0, feedback: String(feedback || '') }
      dispatch(appendChatEntry({ id: candidateId, entry: scored }))
    } catch (err) {
      console.error('scoring error', err)
      const scored = { ...entryBase, score: 0, feedback: 'Scoring failed (offline fallback).' }
      dispatch(appendChatEntry({ id: candidateId, entry: scored }))
    }

    // advance
    const next = index + 1
    dispatch(setCurrentQuestionIndex({ id: candidateId, index: next }))
    if (next >= 6) {
      finalizeInterview()
      return
    }
    fetchQuestion(next)
  }

  const finalizeInterview = () => {
    const cand = session.candidates[candidateId]
    const entries = (cand.chat || []).filter(e => e.score != null)
    const avg = entries.length ? Math.round(entries.reduce((s, e) => s + (Number(e.score) || 0), 0) / entries.length) : 0
    const summary = entries.map(e => `Q${e.index + 1}(${e.level}): ${e.feedback || ''}`).join('\n')
    dispatch(finalizeCandidate({ id: candidateId, score: avg, summary }))
  }

  const handleMissingSubmit = () => {
    // validate simple email
    if (!missingFields.name || !missingFields.email) {
      alert('Please enter at least name and email.')
      return
    }
    dispatch(updateCandidateProfile({ id: candidateId, profile: missingFields }))
    setMissingModal(false)
    // reload question 0
    const cand = session.candidates[candidateId]
    const idx = cand?.currentQuestionIndex || 0
    fetchQuestion(idx)
  }

  const cand = session.candidates[candidateId]
  if (!cand) return <div className="card">Loading candidate...</div>

  return (
    <div>
      <div className="card">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold">{cand.profile.name || 'Candidate'}</h3>
            <div className="small-muted">{cand.profile.email || '—'} • {cand.profile.phone || '—'}</div>
          </div>
          <div className="small-muted">Progress: {cand.currentQuestionIndex}/6</div>
        </div>

        {question ? (
          <div className="mt-4">
            <div className="chat-question"><strong>Q:</strong> {question.text}</div>
            <div className="mt-2 small-muted">Time left: <strong>{timeLeft}s</strong></div>

            <textarea
              className="w-full border p-3 rounded mt-3"
              rows="5"
              placeholder="Type your answer here..."
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
            />

            <div className="flex gap-3 mt-3">
              <button className="btn btn-primary" onClick={() => submitAnswer()}>Submit</button>
              <button className="btn btn-outline" onClick={() => submitAnswer('')}>Skip</button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            {cand.finished ? (
              <div>
                <h4 className="text-base font-medium">Interview Complete</h4>
                <div className="small-muted">Score: <strong>{cand.score}</strong></div>
                <pre className="mt-2 text-sm whitespace-pre-wrap">{cand.summary}</pre>
              </div>
            ) : (
              <div className="small-muted">Preparing interview…</div>
            )}
          </div>
        )}

        <div className="mt-6">
          <h4 className="font-medium mb-2">Q / A History</h4>
          <div className="space-y-3">
            {(cand.chat || []).map((c, i) => (
              <div key={i} className="bg-white p-3 rounded shadow-sm border">
                <div className="text-sm text-slate-700"><strong>Q{c.index + 1} ({c.level})</strong></div>
                <div className="text-sm mt-1"><strong>Question:</strong> {c.question}</div>
                <div className="text-sm mt-1"><strong>Answer:</strong> {c.answer}</div>
                <div className="text-sm mt-1 small-muted">Score: {c.score ?? '-'} — {c.feedback}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Missing fields modal (simple in-page modal) */}
      {missingModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMissingModal(false)} />
          <div className="card max-w-lg z-50">
            <h3 className="text-lg font-semibold mb-2">Complete your profile</h3>
            <p className="small-muted mb-4">We couldn't find some fields in the resume. Please fill them so we can start the interview.</p>
            <div className="space-y-2">
              <input className="w-full border px-3 py-2 rounded" placeholder="Full name" value={missingFields.name || ''} onChange={(e) => setMissingFields({ ...missingFields, name: e.target.value })} />
              <input className="w-full border px-3 py-2 rounded" placeholder="Email" value={missingFields.email || ''} onChange={(e) => setMissingFields({ ...missingFields, email: e.target.value })} />
              <input className="w-full border px-3 py-2 rounded" placeholder="Phone (optional)" value={missingFields.phone || ''} onChange={(e) => setMissingFields({ ...missingFields, phone: e.target.value })} />
              <div className="flex gap-3 justify-end">
                <button className="btn btn-outline" onClick={() => setMissingModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleMissingSubmit}>Save & Start</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
