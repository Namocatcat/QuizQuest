// Turns the text lines pulled out of a PDF into questions.
// Supports:
//  1) "1. Question ... / A. option / Answer: B"   (answer right after each question)
//  2) Questions first, then an "ANSWER KEY" section, written either as
//       "1. Creativity" (one per line)   or   "Module 4: 1-B, 2-A, 3-B ..." (compact)
//  3) True / False quizzes: no options in the PDF, answers like True, False, T, F
//       (an explanation after the answer is fine: "False. Because ...").
//       They become two-choice questions: A. True  B. False

const Q_RE = /^(\d+)\s*[.)]\s+(.*)$/;
const OPT_RE = /^\(?([A-Da-d])[.)]\s+(.*)$/;
const ANS_RE = /^(?:correct\s+)?answer\s*[:\-]\s*(.*)$/i;
const NOISE_RE = /^(page\s*\d+(\s*of\s*\d+)?|.*camscanner.*|module\s+\d+.*|(part|test|section)\s+([ivx]+|\d+)\b.*|(multiple choice|identification|true or false|true\/false|enumeration)\s+quiz.*)$/i;

const TF_OPTIONS = ['True', 'False'];

// does the document say it is a true/false quiz?
const isTrueFalseDoc = (lines) => lines.some((l) => /true\s*(or|\/|-|,)\s*false/i.test(l));

// "True"/"False" (or T/F) -> 'A' / 'B', otherwise null.
// In a true/false document the answer may continue with an explanation.
function tfLetter(ans, tfMode) {
  const a = String(ans || '').trim().toLowerCase();
  const m = a.match(/^(true|false|t|f)(?![a-z])/);
  if (!m) return null;
  const word = m[1];
  const exact = a.replace(/[.\s]+$/, '') === word;
  if (!tfMode && (!exact || word.length === 1)) return null;
  return word[0] === 't' ? 'A' : 'B';
}

// one finished question that has no A-D options
function noOptionQuestion(text, ans, tfMode) {
  const letter = tfLetter(ans, tfMode);
  if (letter) return { type: 'mcq', text, options: TF_OPTIONS, correct: letter };
  return { type: 'identification', text, options: [], correct: ans };
}

function parseWithKey(lines, keyIndex, tfMode) {
  const qLines = lines.slice(0, keyIndex);
  const kLines = lines.slice(keyIndex + 1);

  // answer key: number -> answer
  const key = {};

  // compact style: "1-B, 2-A, 17- B"
  const joined = kLines.join(' ');
  const re = /(\d+)\s*[-–]\s*\(?([A-Da-d])\)?(?![A-Za-z])/g;
  let m;
  while ((m = re.exec(joined))) key[Number(m[1])] = m[2].toUpperCase();

  // compact true/false style: "1-T, 2-F, 3-True"
  if (tfMode) {
    const re2 = /(\d+)\s*[-–]\s*(true|false|t|f)(?![A-Za-z])/gi;
    while ((m = re2.exec(joined))) if (key[Number(m[1])] == null) key[Number(m[1])] = m[2];
  }

  // one-per-line style: "1. Creativity" / "1. True"
  for (const l of kLines) {
    const line = l.trim();
    if (!line || NOISE_RE.test(line)) continue;
    const mm = line.match(Q_RE);
    if (mm && key[Number(mm[1])] == null) key[Number(mm[1])] = mm[2].trim();
  }

  // questions
  const raw = [];
  let cur = null;
  for (const l of qLines) {
    const line = l.trim().replace(/^_+\s*/, '');
    if (!line || NOISE_RE.test(line)) continue;
    const q = line.match(Q_RE);
    if (q) {
      cur = { num: Number(q[1]), text: q[2].trim(), options: [] };
      raw.push(cur);
      continue;
    }
    if (!cur) continue; // title, name/score lines, directions
    const o = line.match(OPT_RE);
    if (o) cur.options.push({ letter: o[1].toUpperCase(), text: o[2].trim() });
    else if (cur.options.length) cur.options[cur.options.length - 1].text += ' ' + line;
    else cur.text += ' ' + line;
  }

  const out = [];
  for (const r of raw) {
    const ans = key[r.num];
    if (!ans) continue;
    if (r.options.length >= 2) {
      const mm = String(ans).match(/^\(?([A-Da-d])\b/);
      const letter = mm ? mm[1].toUpperCase() : null;
      if (!letter) continue;
      out.push({ type: 'mcq', text: r.text, options: r.options.slice(0, 4).map((x) => x.text), correct: letter });
    } else {
      out.push(noOptionQuestion(r.text, ans, tfMode));
    }
  }
  return out;
}

function parseInline(lines, tfMode) {
  const raw = [];
  let cur = null;

  for (const l of lines) {
    const line = l.trim();
    if (!line || NOISE_RE.test(line)) continue;

    const a = line.match(ANS_RE);
    if (a && cur) { cur.answer = a[1].trim(); cur.answerDone = true; continue; }

    const q = line.match(Q_RE);
    if (q) {
      cur = { text: q[2].trim(), options: [], answer: null, answerDone: false };
      raw.push(cur);
      continue;
    }

    const o = line.match(OPT_RE);
    if (o && cur && !cur.answerDone) { cur.options.push({ letter: o[1].toUpperCase(), text: o[2].trim() }); continue; }

    if (!cur) continue;
    if (cur.answerDone) { cur.answer += ' ' + line; continue; }
    if (cur.options.length) cur.options[cur.options.length - 1].text += ' ' + line;
    else cur.text += ' ' + line;
  }

  const out = [];
  for (const r of raw) {
    if (!r.answer) continue;
    if (r.options.length >= 2) {
      const m = r.answer.match(/^\(?([A-Da-d])\b/);
      let letter = m ? m[1].toUpperCase() : null;
      if (!letter) {
        const hit = r.options.find((x) => x.text.toLowerCase() === r.answer.toLowerCase());
        letter = hit ? hit.letter : null;
      }
      if (!letter) continue;
      out.push({ type: 'mcq', text: r.text, options: r.options.slice(0, 4).map((x) => x.text), correct: letter });
    } else {
      out.push(noOptionQuestion(r.text, r.answer, tfMode));
    }
  }
  return out;
}

export function parseQuestions(lines) {
  const tfMode = isTrueFalseDoc(lines);
  // a line that is the answer key heading, e.g. "ANSWER KEY" or "QUIZ - ANSWER KEY"
  const keyIndex = lines.findIndex((l) => /answer\s*key/i.test(l) && !ANS_RE.test(l.trim()));
  if (keyIndex > 0) {
    const withKey = parseWithKey(lines, keyIndex, tfMode);
    if (withKey.length) return withKey;
  }
  return parseInline(lines, tfMode);
}

export const normalize = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}