import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createCandidate } from '../store/sessionSlice'
import parseResume from '../utils/parseResume'
import InterviewChat from '../components/InterviewChat'

export default function Interviewee() {
  const dispatch = useDispatch()
  const session = useSelector((s) => s.session)
  const [candidateId, setCandidateId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [showWelcome, setShowWelcome] = useState(false)

  useEffect(() => {
    const recent = session.order[0]
    if (recent) {
      const c = session.candidates[recent]
      if (c && !c.finished && c.chat.length > 0) {
        setShowWelcome(true)
        setCandidateId(recent)
      }
    }
  }, [session])

  // useEffect(() => {
  //   if (session && session.currentCandidateId && !session.candidates[session.currentCandidateId]?.finished) {
  //     setShowWelcome(true);
  //   }
  // }, [session]);

  const startNew = (profile = {}) => {
    const id = crypto.randomUUID()
    dispatch(createCandidate({ id, profile }))
    setCandidateId(id)
    setShowWelcome(false)
    return id
  }

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const text = await parseResume(file)
      const profile = {}
      const nameMatch = text.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2})/)
      if (nameMatch) profile.name = nameMatch[0]
      const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
      if (emailMatch) profile.email = emailMatch[0]
      const phoneMatch = text.match(/\+?\d[\d\s-]{6,}\d/)
      if (phoneMatch) profile.phone = phoneMatch[0].replace(/\s+/g, '')
      profile.filename = file.name
      const id = startNew(profile)
      // If missing fields, InterviewChat will prompt before starting questions
      console.log('Candidate created', id, profile)
    } catch (err) {
      console.error(err)
      alert('Failed to parse resume. Try a PDF or DOCX file.')
    } finally {
      setUploading(false)
      // clear file input (if you keep it visible)
      e.target.value = ''
    }
  }

  const curr = candidateId ? session.candidates[candidateId] : null
  const finished = curr?.finished

  return (
    <div className="min-h-[60vh] flex items-start justify-center">
      <div className="w-full max-w-2xl">
        {(!candidateId || finished) ? (
          <div className="card mx-auto max-w-xl">
            <h2 className="text-xl font-semibold mb-2">Upload Resume (PDF / DOCX)</h2>
            <p className="small-muted mb-4">We’ll extract name, email, and phone from your resume. If any field is missing we’ll ask for it before the interview starts.</p>

            <div className="flex flex-col sm:flex-row gap-3 items-start">
              <label className="btn btn-outline cursor-pointer">
                {uploading ? 'Uploading...' : 'Upload Resume'}
                <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleFile} />
              </label>
              <button className="btn btn-outline" onClick={() => startNew()}>Start without resume</button>
              {showWelcome && (
                <button className="btn btn-primary ml-auto" onClick={() => setCandidateId(session.order[0])}>Resume last interview</button>
              )}
            </div>

            <p className="small-muted mt-4">After resume upload, missing fields will be prompted. Timed interview: 2 Easy (20s), 2 Medium (60s), 2 Hard (120s).</p>
          </div>
        ) : (
          <InterviewChat candidateId={candidateId} />
        )}
      </div>
    </div>
  )
}
