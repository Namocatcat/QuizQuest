import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, BackHandler } from 'react-native';
import { Btn, s, C } from '../theme';
import ConfirmDialog from '../ConfirmDialog';
import { shuffle, normalize } from '../parser';
import { recordAttempt } from '../db';

const L = ['A', 'B', 'C', 'D'];
const lastOrder = {}; // remembers the previous order so a replay is never the same

const sameOrder = (list, ids) => !!ids && list.length === ids.length && list.every((q, i) => q.id === ids[i]);

// Always randomize (2+ questions) and never repeat the previous order
function makeOrder(questions, key) {
  if (questions.length < 2) return questions;
  const prev = lastOrder[key];
  let next = shuffle(questions);
  for (let t = 0; t < 10 && sameOrder(next, prev); t++) next = shuffle(questions);
  if (sameOrder(next, prev)) next = [...next].reverse();
  lastOrder[key] = next.map((q) => q.id);
  return next;
}
const mmss = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

function Pill({ children }) {
  return <View style={{ backgroundColor: C.glass, borderRadius: 16, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' }}><Text style={s.wbold}>{children}</Text></View>;
}

const QUIT_TITLE = 'Quit this round?';
const QUIT_MSG = 'Your progress in this round won’t be saved.';

// kind: 'play' (from Home) | 'practice' (from Quizzes) | 'mistakes' (from Profile)
export default function Play({ quizId, questions, kind = 'play', onExit }) {
  const isPractice = kind !== 'play';
  const order = useMemo(() => makeOrder(questions, kind + ':' + (quizId ?? questions[0]?.quizId ?? 'x')), []);
  const [i, setI] = useState(0);
  const [sel, setSel] = useState(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [result, setResult] = useState(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBest] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [secs, setSecs] = useState(0);
  const [done, setDone] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const start = useRef(Date.now());
  const stopped = useRef(false);

  useEffect(() => {
    const t = setInterval(() => { if (!stopped.current) setSecs(Math.floor((Date.now() - start.current) / 1000)); }, 500);
    return () => clearInterval(t);
  }, []);

  // Android back button: ask before quitting
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (done) { onExit(); return true; }
      setConfirmQuit((v) => !v);
      return true;
    });
    return () => h.remove();
  }, [done, onExit]);

  const q = order[i];

  const submit = async () => {
    const mcq = q.type === 'mcq';
    if ((mcq && sel == null) || (!mcq && !text.trim())) { setMsg('Choose an answer first'); return; }
    setMsg('');
    const user = mcq ? L[sel] : text;
    const ok = mcq ? L[sel] === q.correct : normalize(text) === normalize(q.correct);
    const correctText = mcq ? `${q.correct}. ${q.options[L.indexOf(q.correct)]}` : q.correct;
    const ns = ok ? streak + 1 : 0;
    const all = [...answers, { question: q, userAnswer: user, isCorrect: ok }];
    setResult({ ok, correctText });
    setStreak(ns);
    setBest(Math.max(bestStreak, ns));
    setAnswers(all);

    if (i === order.length - 1) {
      stopped.current = true;
      const time = Math.floor((Date.now() - start.current) / 1000);
      setSecs(time);
      const byQuiz = {};
      all.forEach((a) => { (byQuiz[a.question.quizId] = byQuiz[a.question.quizId] || []).push(a); });
      try {
        for (const qid of Object.keys(byQuiz)) {
          await recordAttempt({
            quizId: Number(qid), answers: byQuiz[qid], timeSeconds: time,
            bestStreak: Math.max(bestStreak, ns), isPractice,
            savePractice: kind === 'practice',
          });
        }
      } catch (e) {}
    }
  };

  const next = () => {
    if (i === order.length - 1) return setDone(true);
    setI(i + 1); setSel(null); setText(''); setResult(null); setMsg('');
  };

  if (done) {
    const score = answers.filter((a) => a.isCorrect).length;
    const pct = order.length ? Math.round((score / order.length) * 100) : 0;
    return (
      <View style={[s.screen, { justifyContent: 'center', padding: 20 }]}>
        <View style={[s.card, { alignItems: 'center', padding: 24 }]}>
          <Text style={{ fontSize: 56 }}>🏆</Text>
          <Text style={[s.title, { color: C.ink }]}>{isPractice ? 'Practice finished' : 'Round finished'}</Text>
          <Text style={{ fontSize: 52, fontWeight: '900', color: C.bg, marginVertical: 8 }}>{score}/{order.length}</Text>
          <Text style={s.text}>Accuracy: {pct}%</Text>
          <Text style={s.text}>Time: {mmss(secs)}   Best streak: {bestStreak}</Text>
        </View>
        <Btn dark label="Done" onPress={onExit} style={{ marginTop: 8 }} />
      </View>
    );
  }

  // Selected option: solid purple + white text + thick border + "✓ Selected" label
  const optStyle = (k) => {
    let bg = '#fff', bd = C.line, fg = C.ink, mark = '', markColor = C.ink, bw = 2.5;
    if (result) {
      if (k === L.indexOf(q.correct)) { bg = C.greenSoft; bd = C.green; mark = '✓ Correct'; markColor = '#1b7f3b'; }
      else if (k === sel) { bg = C.redSoft; bd = C.red; mark = '✗ Wrong'; markColor = '#c62828'; }
    } else if (sel === k) {
      bg = C.bg; bd = C.yellow; fg = '#fff'; mark = '✓ Selected'; markColor = C.yellow; bw = 4;
    }
    return { bg, bd, fg, mark, markColor, bw };
  };

  return (
    <View style={s.screen}>
      <View style={s.bar}>
        <Btn label="Quit" onPress={() => setConfirmQuit(true)} />
        <Pill>⏱ {mmss(secs)}</Pill>
        <Pill>🔥 {streak}</Pill>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14 }} keyboardShouldPersistTaps="handled">
        <View style={[s.card, { padding: 16 }]}>
          <Text style={[s.mute, { marginBottom: 6 }]}>Question {i + 1} of {order.length}</Text>
          <Text style={[s.bold, { fontSize: 18 }]}>{q.text}</Text>
        </View>

        {q.type === 'mcq' ? (
          q.options.map((o, k) => {
            const st = optStyle(k);
            return (
              <TouchableOpacity key={k} accessibilityRole="button"
                accessibilityLabel={`${L[k]}. ${o}${sel === k && !result ? ', selected' : ''}`}
                accessibilityState={{ selected: sel === k }} disabled={!!result}
                onPress={() => { setSel(k); setMsg(''); }}
                style={{ minHeight: 52, backgroundColor: st.bg, borderColor: st.bd, borderWidth: st.bw, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[s.bold, { flex: 1, color: st.fg }]}>{L[k]}. {o}</Text>
                {!!st.mark && <Text style={[s.bold, { marginLeft: 8, color: st.markColor }]}>{st.mark}</Text>}
              </TouchableOpacity>
            );
          })
        ) : (
          <TextInput style={[s.input, { marginBottom: 10 }]} placeholder="Type your answer" placeholderTextColor="#777"
            value={text} onChangeText={(t) => { setText(t); setMsg(''); }} editable={!result} autoCapitalize="none" />
        )}

        {!!msg && <Text style={[s.wbold, { backgroundColor: C.red, borderRadius: 10, padding: 10, marginBottom: 10 }]}>{msg}</Text>}
        {!result && <Btn dark label="Submit" onPress={submit} />}

        {result && (
          <>
            <View style={{ backgroundColor: result.ok ? C.greenSoft : C.redSoft, borderColor: result.ok ? C.green : C.red, borderWidth: 2.5, borderRadius: 14, padding: 14, marginVertical: 10 }}>
              <Text style={[s.bold, { fontSize: 20, color: result.ok ? '#1b7f3b' : '#c62828' }]}>{result.ok ? '✓ Correct' : '✗ Incorrect'}</Text>
              <Text style={s.text}>Correct answer: {result.correctText}</Text>
            </View>
            <Btn dark label={i === order.length - 1 ? 'Finish' : 'Next'} onPress={next} />
          </>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={confirmQuit}
        icon="🚪"
        title={QUIT_TITLE}
        message={QUIT_MSG}
        cancelLabel="Keep playing"
        confirmLabel="Quit round"
        danger
        onCancel={() => setConfirmQuit(false)}
        onConfirm={() => { setConfirmQuit(false); onExit(); }}
      />
    </View>
  );
}