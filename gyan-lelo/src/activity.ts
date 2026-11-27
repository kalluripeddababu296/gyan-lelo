// Quiz scores are kept in this browser only (per user), so Progress can show them without a database change.
export type QuizResult={label:string;score:number;total:number;difficulty:string;at:number}
const key=(uid:string)=>`gl_quiz_${uid}`
export const loadQuizzes=(uid:string):QuizResult[]=>{try{const v=JSON.parse(localStorage.getItem(key(uid))||'[]');return Array.isArray(v)?v:[]}catch{return[]}}
export const saveQuiz=(uid:string,r:QuizResult)=>{try{localStorage.setItem(key(uid),JSON.stringify([...loadQuizzes(uid),r].slice(-100)))}catch{/* storage unavailable */}}
