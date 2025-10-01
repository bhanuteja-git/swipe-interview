
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || null;

// Simple deterministic question bank for Full Stack (React/Node)
const QUESTION_BANK = [
  // 2 Easy
  {id:1, level:'easy', text: 'What is the difference between let, const and var in JavaScript?'},
  {id:2, level:'easy', text: 'Explain the purpose of package.json in a Node.js project.'},
  // 2 Medium
  {id:3, level:'medium', text: 'How would you optimize a React application for performance? Provide 3 strategies.'},
  {id:4, level:'medium', text: 'Describe how you would design a REST API for a simple todo app. Mention routes and data shapes.'},
  // 2 Hard
  {id:5, level:'hard', text: 'Explain how you would handle authentication and authorization for a microservices architecture.'},
  {id:6, level:'hard', text: 'Design a scalable file-upload pipeline for processing large volumes of user-uploaded images. Consider reliability and cost.'}
];

// Helper to pick question by index
app.get('/api/question/:index', async (req, res) => {
  const idx = parseInt(req.params.index,10);
  if (isNaN(idx) || idx<0 || idx>=QUESTION_BANK.length) {
    return res.status(400).json({error:'Invalid question index'});
  }
  const q = QUESTION_BANK[idx];
  return res.json({question: q});
});

// Endpoint to optionally call OpenAI for dynamic question or scoring.
// If OPENAI_API_KEY not set, uses simple fallback scoring.
app.post('/api/score', async (req, res) => {
  try {
    const {question, answer} = req.body;
    if (!question) return res.status(400).json({error:'question required'});
    // If OpenAI is configured, request a score and short feedback
    if (OPENAI_API_KEY) {
      const prompt = `You are an interviewer. Score the candidate answer from 0-10 and give a one-paragraph feedback. Question: "${question.text}". Answer: "${answer || ''}".
Respond JSON: {"score": <number between 0 and 10>, "feedback": "<short text>"} without extra commentary.`;
      const resp = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-mini',
        messages: [{role:'user', content: prompt}],
        temperature:0.2,
        max_tokens:200
      }, {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      const text = resp.data.choices?.[0]?.message?.content || '';
      // Try to parse JSON from the model
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      let parsed = {score: 5, feedback: 'No feedback'};
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]); } catch(e){ parsed = {score:5, feedback:text}; }
      } else {
        parsed = {score:5, feedback:text};
      }
      return res.json(parsed);
    } else {
      // Fallback scoring: simple heuristics by length & presence of keywords
      let score = 0;
      const ans = (answer||'').toLowerCase();
      const len = ans.split(/\s+/).filter(Boolean).length;
      if (len===0) score = 0;
      else if (len < 10) score = 3;
      else if (len < 30) score = 6;
      else score = 8;
      // small keyword bonuses
      const keywords = ['react','node','performance','api','auth','jwt','microservice','scalab','database','sql','nosql'];
      let bonus = 0;
      for (const k of keywords) if (ans.includes(k)) bonus += 1;
      score = Math.min(10, score + Math.min(2, bonus));
      const feedback = `Auto-score: ${score}/10. Answer length ${len} words. Keywords matched: ${bonus}.`;
      return res.json({score, feedback});
    }
  } catch (err) {
    console.error(err && err.response ? err.response.data : err.message);
    return res.status(500).json({error:'scoring failed'});
  }
});

// Health
app.get('/api/health', (req,res)=>res.json({ok:true, time: Date.now()}));

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=>console.log(`Server listening on ${PORT}`));
