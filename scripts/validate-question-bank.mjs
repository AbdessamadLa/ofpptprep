import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const themesPath = path.join(root, 'public', 'data', 'themes.json');
const questionsPath = path.join(root, 'public', 'data', 'questions.json');
const bankPath = path.join(root, 'public', 'data', 'question-bank.json');

function readJson(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Fichier introuvable : ${file}`);
  }
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

function normalizeText(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getQuestions(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object' && Array.isArray(payload.questions)) return payload.questions;
  return null;
}

function getOptionMap(options) {
  if (Array.isArray(options)) {
    const map = {};
    for (const o of options) {
      if (o && typeof o === 'object') map[String(o.id || '').trim().toUpperCase()] = o.text;
    }
    return map;
  }
  if (options && typeof options === 'object') return options;
  return null;
}

function getCorrect(q) {
  return q?.correctAnswer ?? q?.correctOptionId;
}

function getStatus(q) {
  return q?.status ?? q?.validationStatus;
}

function getType(q) {
  return q?.type ?? q?.questionType;
}

function getSourceOk(q) {
  const s = q?.source;
  if (typeof s === 'string') return s.trim().length > 0;
  if (s && typeof s === 'object') return Boolean(String(s.document || '').trim() || String(s.reference || '').trim());
  return false;
}

function validate(themes, questions) {
  const issues = [];
  const themeIds = new Set(themes.map((t) => t.id));
  const seenIds = new Set();
  const seenTexts = new Set();

  if (!Array.isArray(questions)) {
    issues.push('Le fichier de questions doit contenir un tableau (ou un objet avec "questions").');
    return issues;
  }

  questions.forEach((q, i) => {
    const label = q?.id || `index ${i}`;
    if (!q?.id || typeof q.id !== 'string') issues.push(`${label}: id manquant.`);
    else if (seenIds.has(q.id)) issues.push(`${label}: id en double.`);
    else seenIds.add(q.id);

    if (!q?.question || typeof q.question !== 'string' || !q.question.trim()) {
      issues.push(`${label}: texte de question manquant.`);
    } else {
      const norm = normalizeText(q.question);
      if (seenTexts.has(norm)) issues.push(`${label}: texte potentiellement en double.`);
      seenTexts.add(norm);
    }

    if (!Array.isArray(q?.themeIds) || q.themeIds.length === 0) {
      issues.push(`${label}: themeIds manquant ou vide.`);
    } else {
      for (const tid of q.themeIds) {
        if (!themeIds.has(tid)) issues.push(`${label}: thème invalide (${tid}).`);
      }
    }

    if (!['easy', 'medium', 'hard'].includes(q?.difficulty)) issues.push(`${label}: difficulté invalide.`);
    const allowedTypes = ['knowledge', 'understanding', 'application', 'analysis', 'tricky', 'theory', 'recall', 'comprehension', 'case', 'scenario'];
    if (!allowedTypes.includes(getType(q))) issues.push(`${label}: type invalide (${getType(q)}).`);

    const optMap = getOptionMap(q?.options);
    const keys = optMap ? Object.keys(optMap).sort() : [];
    if (keys.join(',') !== 'A,B,C,D,E') {
      issues.push(`${label}: les options doivent être exactement A, B, C, D, E.`);
    } else {
      for (const k of ['A', 'B', 'C', 'D', 'E']) {
        const v = optMap[k];
        if (typeof v !== 'string' || !v.trim()) issues.push(`${label}: option ${k} manquante ou vide.`);
      }
    }

    if (!['A', 'B', 'C', 'D', 'E'].includes(getCorrect(q))) issues.push(`${label}: réponse correcte invalide.`);
    if (!q?.explanation || typeof q.explanation !== 'string' || !q.explanation.trim()) issues.push(`${label}: explication manquante.`);
    if (!getSourceOk(q)) issues.push(`${label}: source manquante.`);
    if (!['draft', 'validated', 'rejected'].includes(getStatus(q))) issues.push(`${label}: statut invalide (${getStatus(q)}).`);
  });

  return issues;
}

try {
  const themes = readJson(themesPath);
  const qFile = fs.existsSync(questionsPath) ? questionsPath : bankPath;
  const payload = readJson(qFile);
  const questions = getQuestions(payload);
  const issues = validate(Array.isArray(themes) ? themes : [], questions);
  const validated = Array.isArray(questions) ? questions.filter((q) => getStatus(q) === 'validated').length : 0;

  console.log(`Fichier questions : ${path.relative(root, qFile)}`);
  console.log(`Thèmes : ${Array.isArray(themes) ? themes.length : 0}`);
  console.log(`Questions : ${Array.isArray(questions) ? questions.length : 0}`);
  console.log(`Questions validées : ${validated}`);
  console.log(`Problèmes : ${issues.length}`);

  if (issues.length > 0) {
    console.log('\nDétails (20 premiers) :');
    for (const issue of issues.slice(0, 20)) console.log(`- ${issue}`);
    if (issues.length > 20) console.log(`... et ${issues.length - 20} autre(s).`);
    process.exit(1);
  }

  console.log('\nLa banque de questions est valide.');
} catch (err) {
  console.error('Erreur de validation :', err.message);
  process.exit(1);
}
