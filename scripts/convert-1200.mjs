import fs from 'node:fs';

const src = 'C:/Users/abdessamad/Desktop/sourceofppt/Examen_OFPPT_1200_QCM_corrige_commente.md';
const out = 'public/data/questions.json';
const text = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');

const themeMap = {
  '01': 'theme-01','02':'theme-02','03':'theme-03','04':'theme-04','05':'theme-05','06':'theme-06',
  '07':'theme-07','08':'theme-08','09':'theme-09','10':'theme-10','11':'theme-11','12':'theme-12'
};

function clean(s){
  return s
    .replace(/\*\*/g,'')
    .replace(/\u00A0/g,' ')
    .replace(/[ \t]+/g,' ')
    .replace(/ \n/g,'\n')
    .trim();
}

// Parse questions by subject
const subjectBlocks = [...text.matchAll(/## \*\*Sujet (\d{2})\*\*([\s\S]*?)(?=## \*\*Sujet \d{2}\*\*|## \*\*Corrig)/g)];
const questions = [];
for (const m of subjectBlocks) {
  const subj = m[1];
  const block = m[2];
  const qRegex = /\*\*(\d{3})\.\*\*\s+([\s\S]*?)(?=\n\*\*\d{3}\.\*\*|\n##### |\n## \*\*Corrig|$)/g;
  let qm;
  while ((qm = qRegex.exec(block)) !== null) {
    const num = qm[1];
    const body = qm[2].trim();
    const optRegex = /- \*\*([A-D])\.\*\*\s+([\s\S]*?)(?=\n- \*\*[A-D]\.\*\*|\n\*\*\d{3}\.\*\*|\n##### |\n## |\n\n\*\*|$)/g;
    const options = [];
    let om;
    while ((om = optRegex.exec(body)) !== null) {
      options.push({ id: om[1], text: clean(om[2]).replace(/\s+/g,' ').trim() });
    }
    const qText = clean(body.split(/\n- \*\*A\.\*\*/)[0]).replace(/\s+/g,' ').trim();
    if (options.length === 4 && qText) {
      questions.push({ subj, num, id: `T${subj}-Q${num}`, themeId: themeMap[subj], question: qText, options });
    }
  }
}

// Parse corrections
const corrMap = new Map();
const corrBlocks = [...text.matchAll(/## \*\*Corrig[^\n]*sujet (\d{2})\*\*([\s\S]*?)(?=## \*\*Corrig[^\n]*sujet \d{2}\*\*|$)/g)];
for (const m of corrBlocks) {
  const subj = m[1];
  const block = m[2];
  const cRegex = /\*\*(\d{3})\.\s+Réponse\s+([A-D])\s*[-–—]\s*([^*]+?)\*\*\s*([\s\S]*?)(?=\n\*\*\d{3}\.\s+Réponse|\n##### |\n## |Proposition d[’']entraînement|$)/g;
  let cm;
  while ((cm = cRegex.exec(block)) !== null) {
    const num = cm[1];
    const answer = cm[2];
    const notion = clean(cm[3]).replace(/\s+/g,' ').trim();
    const comment = clean(cm[4]).replace(/\s+/g,' ').replace(/Proposition d[’']entraînement.*$/,'').trim();
    corrMap.set(`T${subj}-Q${num}`, { answer, notion, comment });
  }
}

console.log('parsed questions', questions.length);
console.log('parsed corrections', corrMap.size);

const missing = [];
const final = [];
for (const q of questions) {
  const c = corrMap.get(q.id);
  if (!c) { missing.push(q.id); continue; }
  const optionExplanations = {};
  for (const opt of q.options) {
    if (opt.id === c.answer) {
      optionExplanations[opt.id] = `Correct. ${c.comment}`;
    } else {
      optionExplanations[opt.id] = `Incorrect. La réponse attendue est ${c.answer}. ${c.comment}`;
    }
  }
  final.push({
    id: q.id,
    themeIds: [q.themeId],
    difficulty: 'expert',
    type: 'single',
    question: q.question,
    options: q.options,
    correctAnswers: [c.answer],
    optionExplanations,
    explanation: c.comment,
    trap: undefined,
    source: `Examen OFPPT 1200 QCM — Sujet ${q.subj}, question ${q.num} (${c.notion})`,
    status: 'validated'
  });
}

console.log('final', final.length, 'missing', missing.length);
if (missing.length) console.log('missing sample', missing.slice(0,10));

const byTheme = new Map();
for (const q of final) {
  const t=q.themeIds[0]; if(!byTheme.has(t)) byTheme.set(t,[]); byTheme.get(t).push(q);
}
const targets = { 'theme-01':42,'theme-02':42,'theme-03':42,'theme-04':42,'theme-05':42,'theme-06':42,'theme-07':41,'theme-08':41,'theme-09':41,'theme-10':41,'theme-11':42,'theme-12':42 };
const selected = [];
for (const [theme, arr] of byTheme.entries()) {
  const n = targets[theme] || 41;
  const step = arr.length / n;
  const picked = [];
  for (let i=0; i<n && i<arr.length; i++) picked.push(arr[Math.min(Math.floor(i*step), arr.length-1)]);
  const seen = new Set();
  for (const p of picked) { if(!seen.has(p.id)) { seen.add(p.id); selected.push(p); } }
}
const selIds = new Set(selected.map(q=>q.id));
for (const q of final) { if(selected.length>=500) break; if(!selIds.has(q.id)) { selected.push(q); selIds.add(q.id); } }
const outArr = selected.slice(0, 500);
console.log('selected', outArr.length);
fs.writeFileSync(out, JSON.stringify(outArr, null, 2), 'utf8');
console.log('written', out);
