import React, { useState } from 'react'
import Interviewee from './pages/Interviewee'
import Interviewer from './pages/Interviewer'

export default function App() {
  const [tab, setTab] = useState('interviewee')
  return (
    <div className="min-h-screen">
      <header className="app-header">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">Swipe Interview — AI Assistant</h1>
            <span className="small-muted">| Full-stack timed interviews</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setTab('interviewee')}
                    className={`btn ${tab === 'interviewee' ? 'btn-primary' : 'btn-outline'}`}>Interviewee</button>
            <button onClick={() => setTab('interviewer')}
                    className={`btn ${tab === 'interviewer' ? 'btn-primary' : 'btn-outline'}`}>Interviewer</button>
          </div>
        </div>
      </header>

      <main className="container py-10">
        {tab === 'interviewee' ? <Interviewee /> : <Interviewer />}
      </main>
    </div>
  )
}
