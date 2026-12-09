import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const themesPath = path.join(root, 'public', 'data', 'themes.json');
const questionsPath = fs.existsSync(path.join(root,'public','data','questions.json')) ? path.join(root,'public','data','questions.json') : path.join(root,'public','data','question-bank.json');

function readJson(file) { return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')); }
function getQuestions(payload){ if(Array.isArray(payload)) return payload; if(payload && Array.isArray(payload.questions)) return payload.questions; return null; }
function getOptions(q){ const o=q?.options; if(Array.isArray(o)) return o; if(o && typeof o==='object') return Object.entries(o).map(([id,text])=>({id,text})); return []; }
function getCorrect(q){ const c=q?.correctAnswers ?? q?.correctAnswer ?? q?.correctOptionId; return Array.isArray(c)?c:(typeof c==='string'?[c]:[]); }
function getStatus(q){ return q?.status ?? q?.validationStatus; }

try {
  const themes = readJson(themesPath);
  if(!fs.existsSync(questionsPath)) { console.log('Aucun fichier de questions trouvé (questions.json / question-bank.json).'); process.exit(0); }
  const questions = getQuestions(readJson(questionsPath));
  const issues = [];
  const themeIds = new Set((themes||[]).map(t=>t.id));
  const seen = new Set();
  (questions||[]).forEach((q,i)=>{
    const id=q?.id || `index ${i}`;
    if(!q?.id) issues.push(`${id}: id manquant`); else if(seen.has(q.id)) issues.push(`${id}: id en double`); else seen.add(q.id);
    if(!q?.question || !String(q.question).trim()) issues.push(`${id}: question manquante`);
    if(!Array.isArray(q?.themeIds) || q.themeIds.length===0) issues.push(`${id}: themeIds manquant`); else q.themeIds.forEach(t=>{ if(!themeIds.has(t)) issues.push(`${id}: thème invalide ${t}`); });
    const opts=getOptions(q); if(opts.length<2) issues.push(`${id}: options insuffisantes`);
    const corr=getCorrect(q); if(corr.length===0) issues.push(`${id}: réponse correcte manquante`);
    const optIds=new Set(opts.map(o=>String(o.id).toUpperCase())); corr.forEach(c=>{ if(!optIds.has(String(c).toUpperCase())) issues.push(`${id}: correctAnswer ${c} absent des options`); });
    if(!q?.explanation || !String(q.explanation).trim()) issues.push(`${id}: explication manquante`);
    const st=getStatus(q); if(!['draft','validated','rejected'].includes(st)) issues.push(`${id}: statut invalide`);
  });
  const validated=(questions||[]).filter(q=>getStatus(q)==='validated').length;
  console.log(`Thèmes: ${(themes||[]).length}`);
  console.log(`Questions: ${(questions||[]).length}`);
  console.log(`Questions validées: ${validated}`);
  console.log(`Problèmes: ${issues.length}`);
  if(issues.length){ console.log('\nDétails (20 premiers):'); issues.slice(0,20).forEach(i=>console.log('- '+i)); process.exit(1); }
  console.log('\nLa banque de questions est valide.');
} catch(e) { console.error('Erreur:', e.message); process.exit(1); }
