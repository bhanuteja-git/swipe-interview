
# Swipe Internship — AI-Powered Interview Assistant (Crisp)

This repository contains a full-stack application:
- Frontend: React + Vite + Redux + Ant Design
- Backend: Node.js + Express
- Persistence: redux-persist (localStorage)
- Resume parsing (client-side): pdfjs-dist for PDF, mammoth for DOCX
- AI hooks: optional OpenAI integration via `OPENAI_API_KEY` env var. If not provided, the server uses a deterministic fallback question bank and simple scoring rules.

## How to run locally

### 1) Install dependencies
From repo root:
```bash
# Install backend deps
cd backend
npm install

# Install frontend deps
cd ../frontend
npm install
```

### 2) Environment variables (backend)
Copy `.env.example` to `.env` in the backend folder and add your OpenAI API key if you want real AI:
```
OPENAI_API_KEY=
PORT=4000
```

### 3) Run in development
Open two terminals:

Backend:
```bash
cd backend
npm run dev
```

Frontend:
```bash
cd frontend
npm run dev
```

Frontend runs on `http://localhost:5173` and backend on `http://localhost:4000`.

### 4) Build & Serve (production)
You can build the frontend and serve static files from any static host; instructions are in README files inside frontend/backend.

## What is included
- Candidate interview chat flow with resume upload and field extraction.
- Timed questions (Easy 20s / Medium 60s / Hard 120s), auto-submit on timeout.
- Interviewer dashboard showing candidates, search/sort, and detailed view.
- Local persistence; unfinished sessions show a "Welcome Back" modal.
- Clean, responsive UI using Ant Design.

If you have issues downloading the ZIP from this interface, use the provided file link.

