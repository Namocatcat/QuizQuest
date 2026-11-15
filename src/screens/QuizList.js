import React, { useState } from 'react';
import { View, Text, FlatList, Alert, TouchableOpacity, TextInput } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Btn, Avatar, s, C } from '../theme';
import ConfirmDialog from '../ConfirmDialog';
import { deleteQuiz, getQuestions } from '../db';

const mmss = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

// Import PDF: same shape, border and text style as the other buttons (see Btn in theme.js), just larger
function ImportButton({ onPress }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Import PDF" onPress={onPress}
      style={[s.btn, { position: 'absolute', right: 16, bottom: 14, minHeight: 68, paddingHorizontal: 28, flexDirection: 'row', backgroundColor: '#5bc8ff', borderColor: '#2a9fdc', borderBottomWidth: 4 }]}>
      <Svg width={28} height={28} viewBox="0 0 24 24" style={{ marginRight: 10 }}>
        <Path d="M12 16V4M6 10l6-6 6 6M4 20h16" stroke={C.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <Text style={[s.btnText, { fontSize: 18 }]}>Import PDF</Text>
    </TouchableOpacity>
  );
}

// Home tab (mode="home": Play, shows Play best/time)
// Quizzes tab (mode="manage": Practice + Delete, shows Practice best/time)
export default function QuizList({ mode, quizzes, profile, onImport, onPlay, onPractice, onChanged, onProfile }) {
  const manage = mode === 'manage';
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState(null);

  const term = search.trim().toLowerCase();
  const shownQuizzes = term ? quizzes.filter((q) => q.title.toLowerCase().includes(term)) : quizzes;

  const doDelete = async () => {
    const q = toDelete;
    setToDelete(null);
    if (q) { await deleteQuiz(q.quiz_id); onChanged(); }
  };

  const practice = async (q) => {
    const all = await getQuestions(q.quiz_id);
    if (!all.length) return Alert.alert('Empty quiz', 'This quiz has no questions.', [{ text: 'OK' }]);
    onPractice(all);
  };

  return (
    <View style={s.screen}>
      {manage ? (
        <View style={s.bar}><Text style={s.title}>My Quizzes</Text></View>
      ) : (
        <View style={s.bar}>
          <TouchableOpacity onPress={onProfile} accessibilityLabel="Open profile" style={{ minHeight: 48, justifyContent: 'center' }}>
            <Text style={s.title}>Hi, {profile?.nickname || 'there'}!</Text>
            <Text style={[s.wtext, { opacity: 0.8 }]}>Play & Enjoy</Text>
          </TouchableOpacity>
          <Avatar photo={profile?.photo_path} zoom />
        </View>
      )}

      <View style={[s.row, { marginHorizontal: 14, marginBottom: 6, backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 12 }]}>
        <Text style={{ fontSize: 18, marginRight: 6 }}>🔍</Text>
        <TextInput style={{ flex: 1, minHeight: 48, fontSize: 16, color: C.ink }}
          value={search} onChangeText={setSearch} placeholder="Search quizzes" placeholderTextColor="#777"
          autoCorrect={false} returnKeyType="search" />
        {!!search && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')}
            style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 18, color: C.mute }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={shownQuizzes}
        keyExtractor={(q) => String(q.quiz_id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 14, paddingBottom: 140 }}
        ListEmptyComponent={
          <Text style={[s.wtext, { textAlign: 'center', marginTop: 40 }]}>
            {term ? 'No quizzes match your search.' : 'No quizzes yet. Tap “Import PDF” to add one.'}
          </Text>
        }
        renderItem={({ item: q }) => {
          const score = manage ? q.practice_score : q.best_score;
          const time = manage ? q.practice_time : q.best_time;
          return (
            <View style={s.card}>
              <Text style={s.bold}>{q.title}</Text>
              <Text style={s.mute}>{q.question_count} {q.question_count === 1 ? 'question' : 'questions'}</Text>
              {score == null ? (
                <Text style={[s.bold, { marginBottom: 10 }]}>{manage ? 'Not practiced yet' : 'Not played yet'}</Text>
              ) : (
                <View style={[s.row, { marginBottom: 10, flexWrap: 'wrap' }]}>
                  <Text style={[s.bold, { marginRight: 16 }]}>🏆 Best: {score}/{q.question_count}</Text>
                  {time != null && <Text style={s.bold}>⏱ Time: {mmss(time)}</Text>}
                </View>
              )}

              {manage ? (
                <View style={s.row}>
                  <Btn dark label="Practice" onPress={() => practice(q)} style={{ flex: 1, marginRight: 8 }} />
                  <Btn danger label="Delete" onPress={() => setToDelete(q)}
                    style={{ flex: 1, backgroundColor: C.redSoft, borderColor: '#f3b3b5' }} />
                </View>
              ) : (
                <Btn dark label="Play" onPress={() => onPlay(q)} />
              )}
            </View>
          );
        }}
      />

      {!manage && <ImportButton onPress={onImport} />}

      <ConfirmDialog
        visible={!!toDelete}
        icon="🗑️"
        title="Delete this quiz?"
        message={toDelete ? `"${toDelete.title}" and all its questions and history will be removed. This can't be undone.` : ''}
        cancelLabel="Keep it"
        confirmLabel="Delete"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={doDelete}
      />
    </View>
  );
}