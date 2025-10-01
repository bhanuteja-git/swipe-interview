import { createSlice } from '@reduxjs/toolkit'
import { v4 as uuidv4 } from 'uuid'

const initialState = {
  candidates: {}, // id -> candidate
  order: [] // newest first
}

const slice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    createCandidate: (state, action) => {
      const id = action.payload?.id || uuidv4()
      state.candidates[id] = {
        id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        profile: action.payload?.profile || {},
        chat: [],
        currentQuestionIndex: 0,
        finished: false,
        score: null,
        summary: null,
        remainingTime: null,
        timerRunning: false
      }
      state.order = state.order.filter(x => x !== id)
      state.order.unshift(id)
    },
    updateCandidateProfile: (state, action) => {
      const { id, profile } = action.payload
      if (!state.candidates[id]) return
      state.candidates[id].profile = { ...state.candidates[id].profile, ...profile }
      state.candidates[id].updatedAt = Date.now()
    },
    appendChatEntry: (state, action) => {
      const { id, entry } = action.payload
      if (!state.candidates[id]) return
      state.candidates[id].chat.push(entry)
      state.candidates[id].updatedAt = Date.now()
    },
    setCurrentQuestionIndex: (state, action) => {
      const { id, index } = action.payload
      if (!state.candidates[id]) return
      state.candidates[id].currentQuestionIndex = index
      state.candidates[id].remainingTime = null
      state.candidates[id].timerRunning = false
      state.candidates[id].updatedAt = Date.now()
    },
    finalizeCandidate: (state, action) => {
      const { id, score, summary } = action.payload
      if (!state.candidates[id]) return
      state.candidates[id].finished = true
      state.candidates[id].score = score
      state.candidates[id].summary = summary
      state.candidates[id].remainingTime = null
      state.candidates[id].timerRunning = false
      state.candidates[id].updatedAt = Date.now()
    },
    setTimerState: (state, action) => {
      const { id, remainingTime, timerRunning } = action.payload
      if (!state.candidates[id]) return
      state.candidates[id].remainingTime = remainingTime
      state.candidates[id].timerRunning = timerRunning
    }
    // resetSession: (state) => {
    //   state.candidates = {};
    //   state.order = [];
    //   state.currentCandidateId = null;
    //   state.timer = {};
    // }
  }
})

export const {
  createCandidate,
  updateCandidateProfile,
  appendChatEntry,
  setCurrentQuestionIndex,
  finalizeCandidate,
  setTimerState
} = slice.actions



export default slice.reducer
