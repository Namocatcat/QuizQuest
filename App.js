import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Platform, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';

import PdfExtractor from './src/PdfExtractor';
import ConfirmDialog from './src/ConfirmDialog';
import SplashScreen from './src/SplashScreen';
import { parseQuestions } from './src/parser';
import { getProfile, saveProfile, listQuizzes, saveQuiz, getQuestions } from './src/db';
import { setupNotifications, syncReminders } from './src/reminders';
import { NavBar, s, C } from './src/theme';
import Onboarding from './src/screens/Onboarding';
import QuizList from './src/screens/QuizList';
import Preview from './src/screens/Preview';
import Play from './src/screens/Play';
import Profile from './src/screens/Profile';
import Reminders from './src/screens/Reminders';

// An import failure with its own popup icon + title
class ImportError extends Error {
  constructor(message, title, icon) {
    super(message);
    this.title = title;
    this.icon = icon;
  }
}

async function readBase64(uri) {
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('read failed'));
    r.readAsDataURL(blob);
  });
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [profile, setProfile] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [tab, setTab] = useState('Home');
  const [screen, setScreen] = useState(null); // {name:'preview'|'play', returnTab, kind, ...}
  const [importing, setImporting] = useState(null);
  const [job, setJob] = useState(null);
  const [notice, setNotice] = useState(null); // {icon, title, message} import problem popup

  const refresh = useCallback(async () => {
    setProfile(await getProfile());
    setQuizzes(await listQuizzes());
  }, []);

  useEffect(() => { refresh().then(() => setReady(true)); }, [refresh]);

  // reminders: create the notification channel and clean up notifications of deleted quizzes
  useEffect(() => { setupNotifications().then(syncReminders).catch(() => {}); }, []);

  // after a quiz is deleted: refresh the lists and cancel its reminder notifications
  const onQuizzesChanged = useCallback(async () => {
    await refresh();
    await syncReminders();
  }, [refresh]);

  // keep the loading screen for at least ~3 seconds
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 3000);
    return () => clearTimeout(t);
  }, []);

  // Android back button.
  // While a round is on screen, the Play screen handles it itself (with the quit confirmation).
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showSplash) return true;
      if (screen?.name === 'play') return false; // let Play show "Quit?" confirmation
      if (screen) {
        const t = screen.returnTab;
        setScreen(null);
        if (t) setTab(t);
        refresh();
        return true;
      }
      if (tab !== 'Home') { setTab('Home'); return true; }
      return false;
    });
    return () => h.remove();
  }, [screen, tab, refresh, showSplash]);

  const extract = (b64) =>
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 60000);
      setJob({ b64, resolve: (v) => { clearTimeout(t); resolve(v); }, reject: (e) => { clearTimeout(t); reject(e); } });
    }).finally(() => setJob(null));

  // FR1-FR3, NFR5
  const importPdf = async () => {
    let file;
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
      if (r.canceled) return;
      file = r.assets[0];
    } catch (e) { return; }

    setImporting(file.name);
    try {
      const isPdf = /\.pdf$/i.test(file.name || '') || file.mimeType === 'application/pdf';
      if (!isPdf) throw new ImportError('That file is not a PDF. Please choose a .pdf file.', 'Not a PDF file', '📄');
      let lines;
      try { lines = await extract(await readBase64(file.uri)); }
      catch (e) {
        throw new ImportError('This file could not be read. It may be damaged or scanned (image-only). Details: ' + (e && e.message ? e.message : String(e)), "Couldn't read this PDF", '🔍');
      }
      if (!lines.length) throw new ImportError('This PDF has no readable text, so there is nothing to import.', 'This PDF is empty', '📭');
      const qs = parseQuestions(lines);
      if (!qs.length) throw new ImportError('Check that each question is numbered and that the answers are included (for example "Answer: B" or an answer key at the end).', 'No questions found', '❓');
      setScreen({ name: 'preview', title: file.name.replace(/\.pdf$/i, '').replace(/_/g, ' '), questions: qs });
    } catch (e) {
      setNotice(
        e instanceof ImportError
          ? { icon: e.icon, title: e.title, message: e.message }
          : { icon: '⚠️', title: 'Import problem', message: 'Something went wrong while importing. Please try again.' }
      );
    } finally {
      setImporting(null);
    }
  };

  // Play (from Home) -> quit returns to Home
  const playQuiz = async (q) => {
    const questions = await getQuestions(q.quiz_id);
    if (!questions.length) return Alert.alert('Empty quiz', 'This quiz has no questions.', [{ text: 'OK' }]);
    setScreen({ name: 'play', quizId: q.quiz_id, questions, kind: 'play', returnTab: 'Home' });
  };
  // kind: 'practice' (from Quizzes) or 'mistakes' (from Profile); returnTab = where it started
  const practice = (questions, returnTab, kind) =>
    setScreen({ name: 'play', quizId: questions[0]?.quizId ?? null, questions, kind, returnTab });
  const leave = () => {
    const t = screen?.returnTab || 'Home';
    setScreen(null);
    setTab(t);
    refresh();
  };

  let body = null;
  if (ready) {
    if (!profile) {
      body = <Onboarding onDone={async (n, p) => { await saveProfile(n, p); refresh(); }} />;
    } else if (screen?.name === 'preview') {
      body = (
        <Preview title={screen.title} initial={screen.questions}
          onBack={() => setScreen(null)}
          onSave={async (qs, quizTitle) => { await saveQuiz(quizTitle, qs); setScreen(null); setTab('Home'); refresh(); }} />
      );
    } else if (screen?.name === 'play') {
      body = <Play key={screen.kind + String(screen.quizId) + screen.returnTab} quizId={screen.quizId} questions={screen.questions} kind={screen.kind} onExit={leave} />;
    } else {
      body = (
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            {tab === 'Profile' ? (
              <Profile profile={profile} onProfile={refresh} onPractice={(qs) => practice(qs, 'Profile', 'mistakes')} />
            ) : tab === 'Reminders' ? (
              <Reminders />
            ) : (
              <QuizList mode={tab === 'Quizzes' ? 'manage' : 'home'} quizzes={quizzes} profile={profile}
                onImport={importPdf} onPlay={playQuiz} onPractice={(qs) => practice(qs, 'Quizzes', 'practice')} onChanged={onQuizzesChanged} onProfile={() => setTab('Profile')} />
            )}
          </View>
          <NavBar current={tab} go={setTab} />
        </View>
      );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#241259' }}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      {ready && (
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }}>
            {body}
            {importing && (
              <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(60,24,150,0.94)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={[s.wbold, { marginTop: 12, textAlign: 'center' }]}>Selected: {importing}</Text>
                <Text style={s.wtext}>Reading questions…</Text>
              </View>
            )}
            <PdfExtractor job={job} />

            {/* Import problem popup */}
            <ConfirmDialog
              visible={!!notice}
              single
              danger
              icon={notice?.icon}
              title={notice?.title}
              message={notice?.message}
              confirmLabel="Got it"
              onConfirm={() => { setNotice(null); setScreen(null); setTab('Home'); }}
              onCancel={() => setNotice(null)}
            />
          </SafeAreaView>
        </SafeAreaProvider>
      )}

      {showSplash && <SplashScreen leaving={ready && minDone} onGone={() => setShowSplash(false)} />}
    </View>
  );
}