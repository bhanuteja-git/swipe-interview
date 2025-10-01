import React, { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

export default function Interviewer() {
  const session = useSelector(s => s.session)
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState(null)

  const list = useMemo(() => {
    const arr = Object.values(session.candidates || {})
    const filtered = arr.filter(c => {
      if (!search) return true
      const s = search.toLowerCase()
      return (c.profile?.name || '').toLowerCase().includes(s) || (c.profile?.email || '').toLowerCase().includes(s)
    })
    filtered.sort((a, b) => {
      const sa = a.score == null ? -1 : a.score
      const sb = b.score == null ? -1 : b.score
      if (sa !== sb) return sb - sa
      return b.createdAt - a.createdAt
    })
    return filtered
  }, [session, search])

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Interviewer Dashboard</h2>
        <input className="border rounded px-3 py-2" placeholder="Search by name or email" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-3">
        {list.length === 0 && <div className="small-muted">No candidates yet.</div>}
        {list.map(c => (
          <div key={c.id} className="p-4 border rounded flex items-center justify-between">
            <div>
              <div className="font-medium">{c.profile?.name || 'Unknown'}</div>
              <div className="small-muted">{c.profile?.email || '-'}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold">{c.score == null ? '-' : c.score}</div>
              <div className="small-muted">{c.finished ? 'Finished' : 'In Progress'}</div>
              <button className="btn btn-outline mt-2" onClick={() => setPicked(c)}>View</button>
            </div>
          </div>
        ))}
      </div>

      {/* Candidate detail modal */}
      {picked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPicked(null)} />
          <div className="card max-w-3xl z-50 overflow-auto" style={{ maxHeight: '80vh' }}>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-semibold">{picked.profile?.name || 'Unknown'}</h3>
                <div className="small-muted">{picked.profile?.email || '-'}</div>
                <div className="small-muted">{picked.profile?.phone || '-'}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-xl">{picked.score ?? '-'}</div>
                <div className="small-muted">{picked.finished ? 'Finished' : 'In Progress'}</div>
              </div>
            </div>

            <div className="mt-4">
              <h4 className="font-medium">Summary</h4>
              <pre className="bg-slate-50 p-3 rounded mt-2 whitespace-pre-wrap">{picked.summary || '-'}</pre>
            </div>

            <div className="mt-4">
              <h4 className="font-medium mb-2">Q/A History</h4>
              <div className="space-y-3">
                {(picked.chat || []).map((entry, idx) => (
                  <div key={idx} className="p-3 border rounded">
                    <div className="text-sm"><strong>Q{entry.index + 1} ({entry.level})</strong></div>
                    <div className="text-sm small-muted mt-1">{entry.question}</div>
                    <div className="mt-2"><strong>Answer:</strong> {entry.answer}</div>
                    <div className="small-muted mt-1">Score: {entry.score} — {entry.feedback}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button className="btn btn-outline" onClick={() => setPicked(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
