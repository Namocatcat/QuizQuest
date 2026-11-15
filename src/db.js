import * as SQLite from 'expo-sqlite';

let dbPromise;
export function getDb() {
  if (!dbPromise) dbPromise = init();
  return dbPromise;
}

async function init() {
  const db = await SQLite.openDatabaseAsync('quizquest.db');
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS quiz (
      quiz_id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      best_score INTEGER,
      date_created TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS question (
      question_id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL REFERENCES quiz(quiz_id) ON DELETE CASCADE,
      question_number INTEGER NOT NULL,
      question_type TEXT NOT NULL,
      question_text TEXT NOT NULL,
      options TEXT,
      correct_answer TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempt (
      attempt_id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL REFERENCES quiz(quiz_id) ON DELETE CASCADE,
      score INTEGER NOT NULL,
      time_seconds INTEGER NOT NULL,
      best_streak INTEGER NOT NULL,
      is_practice INTEGER NOT NULL DEFAULT 0,
      date_played TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempt_answer (
      answer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id INTEGER NOT NULL REFERENCES attempt(attempt_id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES question(question_id) ON DELETE CASCADE,
      user_answer TEXT,
      is_correct INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profile (
      profile_id INTEGER PRIMARY KEY,
      nickname TEXT,
      photo_path TEXT
    );
  `);
  return db;
}

// ---- profile -------------------------------------------------------------
export async function getProfile() {
  const db = await getDb();
  return (await db.getFirstAsync('SELECT * FROM profile WHERE profile_id = 1')) || null;
}
export async function saveProfile(nickname, photo) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO profile (profile_id, nickname, photo_path) VALUES (1, ?, ?)', [nickname || null, photo || null]);
}

// ---- quizzes -------------------------------------------------------------
// best_score / best_time           = Play rounds (shown on Home)
// practice_score / practice_time   = Practice rounds from the Quizzes tab (shown on Quizzes)
export async function listQuizzes() {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT qz.*,
       (SELECT MIN(a.time_seconds) FROM attempt a
         WHERE a.quiz_id = qz.quiz_id AND a.is_practice = 0 AND a.score = qz.best_score) AS best_time,
       (SELECT MAX(a.score) FROM attempt a
         WHERE a.quiz_id = qz.quiz_id AND a.is_practice = 1) AS practice_score,
       (SELECT MIN(a.time_seconds) FROM attempt a
         WHERE a.quiz_id = qz.quiz_id AND a.is_practice = 1
           AND a.score = (SELECT MAX(b.score) FROM attempt b WHERE b.quiz_id = qz.quiz_id AND b.is_practice = 1)) AS practice_time
     FROM quiz qz ORDER BY qz.quiz_id DESC`
  );
}
export async function saveQuiz(title, questions) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync('INSERT INTO quiz (title, question_count, date_created) VALUES (?, ?, ?)', [title, questions.length, new Date().toISOString()]);
    let n = 1;
    for (const q of questions) {
      await db.runAsync(
        'INSERT INTO question (quiz_id, question_number, question_type, question_text, options, correct_answer) VALUES (?,?,?,?,?,?)',
        [r.lastInsertRowId, n++, q.type, q.text, JSON.stringify(q.options || []), q.correct]
      );
    }
  });
}
export async function deleteQuiz(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM quiz WHERE quiz_id = ?', [id]);
}
export async function getQuestions(quizId) {
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT * FROM question WHERE quiz_id = ? ORDER BY question_number', [quizId]);
  return rows.map(toQuestion);
}
const toQuestion = (r) => ({
  id: r.question_id, quizId: r.quiz_id, type: r.question_type, text: r.question_text,
  options: JSON.parse(r.options || '[]'), correct: r.correct_answer,
});

// edit a saved quiz: update text/answers, drop removed questions, renumber
export async function updateQuiz(quizId, questions) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const keep = questions.map((q) => q.id);
    const existing = await db.getAllAsync('SELECT question_id FROM question WHERE quiz_id = ?', [quizId]);
    for (const e of existing) {
      if (!keep.includes(e.question_id)) await db.runAsync('DELETE FROM question WHERE question_id = ?', [e.question_id]);
    }
    let n = 1;
    for (const q of questions) {
      await db.runAsync('UPDATE question SET question_number = ?, question_text = ?, correct_answer = ? WHERE question_id = ?', [n++, q.text, q.correct, q.id]);
    }
    await db.runAsync(
      'UPDATE quiz SET question_count = ?, best_score = CASE WHEN best_score > ? THEN ? ELSE best_score END WHERE quiz_id = ?',
      [questions.length, questions.length, questions.length, quizId]
    );
  });
}

// ---- attempts ------------------------------------------------------------
// Play round            -> saved fully (accuracy, streak, rounds, best score, time, missed list).
// Practice (Quizzes)    -> only score + time are saved, flagged is_practice = 1.
//                          Stats and the missed list ignore these rows.
// Practice mistakes     -> nothing is saved.
// answers: [{question, userAnswer, isCorrect}]
export async function recordAttempt({ quizId, answers, timeSeconds, bestStreak, isPractice, savePractice }) {
  const db = await getDb();
  const score = answers.filter((a) => a.isCorrect).length;

  if (isPractice) {
    if (!savePractice) return;
    await db.runAsync(
      'INSERT INTO attempt (quiz_id, score, time_seconds, best_streak, is_practice, date_played) VALUES (?,?,?,?,?,?)',
      [quizId, score, timeSeconds, 0, 1, new Date().toISOString()]
    );
    return;
  }

  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      'INSERT INTO attempt (quiz_id, score, time_seconds, best_streak, is_practice, date_played) VALUES (?,?,?,?,?,?)',
      [quizId, score, timeSeconds, bestStreak, 0, new Date().toISOString()]
    );
    for (const a of answers) {
      await db.runAsync('INSERT INTO attempt_answer (attempt_id, question_id, user_answer, is_correct) VALUES (?,?,?,?)', [r.lastInsertRowId, a.question.id, a.userAnswer, a.isCorrect ? 1 : 0]);
    }
    await db.runAsync('UPDATE quiz SET best_score = MAX(COALESCE(best_score, 0), ?) WHERE quiz_id = ?', [score, quizId]);
  });
}

// questions answered wrong in the most recent PLAY round of each quiz (or of one quiz)
export async function getMissedQuestions(quizId) {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT q.* FROM question q
     JOIN attempt_answer aa ON aa.question_id = q.question_id
     WHERE aa.is_correct = 0
       AND aa.attempt_id IN (SELECT MAX(attempt_id) FROM attempt WHERE is_practice = 0 GROUP BY quiz_id)
       ${quizId ? 'AND q.quiz_id = ?' : ''}
     ORDER BY q.quiz_id, q.question_number`,
    quizId ? [quizId] : []
  );
  return rows.map(toQuestion);
}

export async function hasAttempts(quizId) {
  const db = await getDb();
  const r = await db.getFirstAsync('SELECT COUNT(*) AS n FROM attempt WHERE quiz_id = ? AND is_practice = 0', [quizId]);
  return r.n > 0;
}

// accuracy, best streak and rounds only count Play rounds
export async function getStats() {
  const db = await getDb();
  const a = await db.getFirstAsync(
    `SELECT COUNT(*) AS total, COALESCE(SUM(aa.is_correct),0) AS correct
     FROM attempt_answer aa JOIN attempt t ON t.attempt_id = aa.attempt_id
     WHERE t.is_practice = 0`
  );
  const b = await db.getFirstAsync('SELECT COALESCE(MAX(best_streak),0) AS best FROM attempt WHERE is_practice = 0');
  const r = await db.getFirstAsync('SELECT COUNT(*) AS n FROM attempt WHERE is_practice = 0');
  const q = await db.getFirstAsync('SELECT COUNT(*) AS n FROM quiz');
  return {
    accuracy: a.total ? Math.round((a.correct / a.total) * 100) : 0,
    bestStreak: b.best,
    rounds: r.n,
    quizzes: q.n,
  };
}

export async function resetProgress() {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM attempt_answer');
    await db.runAsync('DELETE FROM attempt');
    await db.runAsync('UPDATE quiz SET best_score = NULL');
  });
}