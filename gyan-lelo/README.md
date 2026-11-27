# Gyan Lelo – Frontend
Windows (Command Prompt):
    npm install
    copy .env.example .env      (then fill in the three values)
    npm run dev                 (http://localhost:5173)

Needs the backend running (see backend README) and a Supabase project.
Pages: / , /login , /register , /forgot-password , /reset-password , /verify-email , /onboarding (profile setup) , /app (dashboard), /app/profile, AI tools under /app/ai/*.
Dashboard stats, recommended partners and the Discover page still use DEMO data (src/data.ts) until Phase 2.

Mock Interview (/app/ai/interview): choose type, role, level, number of questions and focus topics. The AI interviewer asks adaptive questions, scores each answer, and ends with a report (overall score, four dimensions, strengths, improvements, revision topics, model answers). Answers can be spoken (browser speech recognition, Chrome/Edge) and questions read aloud. Backend routes: POST /api/ai/interview/next and /api/ai/interview/report.

Voice Tutor (/app/ai/voice): a back-and-forth spoken conversation with memory of the last few turns. Choose level and language (English, Hindi, Hinglish), tutor speed, mute, and a hands-free mode that reopens the mic after each answer. Tap the orb to interrupt the tutor. Quick buttons: simpler explanation, example, quiz me. Needs Chrome or Edge for speech recognition; typing always works. POST /api/ai/voice now accepts level, language and history.
