import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, Modal, TouchableOpacity } from 'react-native';
import { Btn, Avatar, s, C } from '../theme';
import ConfirmDialog from '../ConfirmDialog';
import { pickPhoto } from '../photo';
import { getStats, getMissedQuestions, resetProgress, saveProfile, listQuizzes } from '../db';

// One radio option in the "Choose a quiz" picker
function Option({ label, missed, selected, disabled, onPress }) {
  const grey = '#888';
  return (
    <TouchableOpacity accessibilityRole="radio" accessibilityState={{ selected, disabled }}
      accessibilityLabel={`${label}, ${missed} missed`} disabled={disabled} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, borderRadius: 16, padding: 12, marginBottom: 10, borderWidth: 2.5, borderColor: selected ? C.bg2 : disabled ? '#ddd' : C.line, backgroundColor: selected ? '#efe9ff' : disabled ? '#f2f2f2' : '#fff' }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, borderColor: disabled ? '#bbb' : C.ink, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
        {selected && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.bg }} />}
      </View>
      <Text style={[s.bold, { flex: 1, color: disabled ? grey : C.ink }]}>
        {label} <Text style={{ color: disabled ? grey : '#c62828' }}>- {missed} missed</Text>
      </Text>
    </TouchableOpacity>
  );
}

export default function Profile({ profile, onProfile, onPractice }) {
  const [stats, setStats] = useState({ accuracy: 0, bestStreak: 0, rounds: 0, quizzes: 0 });
  const [quizzes, setQuizzes] = useState([]);
  const [groups, setGroups] = useState([]); // [{ quiz, qs }] every quiz with its missed questions
  const [picker, setPicker] = useState(false);
  const [choice, setChoice] = useState(null); // 'all' | quiz_id | null
  const [confirmReset, setConfirmReset] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nick, setNick] = useState(profile?.nickname || '');

  const load = useCallback(async () => {
    setStats(await getStats());
    const list = await listQuizzes();
    setQuizzes(list);
    const g = [];
    for (const q of list) g.push({ quiz: q, qs: await getMissedQuestions(q.quiz_id) });
    setGroups(g);
  }, []);
  useEffect(() => { load(); }, [load]);

  const withMissed = groups.filter((g) => g.qs.length);
  const totalMissed = withMissed.reduce((n, g) => n + g.qs.length, 0);

  const changePhoto = async () => {
    const p = await pickPhoto();
    if (!p) return;
    await saveProfile(profile?.nickname, p);
    onProfile();
  };
  const saveNick = async () => {
    await saveProfile(nick.trim(), profile?.photo_path);
    setEditing(false);
    onProfile();
  };
  const doReset = async () => {
    setConfirmReset(false);
    await resetProgress();
    await load();
    onProfile();
  };

  const openPicker = () => { setChoice(null); setPicker(true); };
  const startPractice = () => {
    const qs = choice === 'all'
      ? withMissed.flatMap((g) => g.qs)
      : (groups.find((g) => g.quiz.quiz_id === choice)?.qs || []);
    if (!qs.length) return;
    setPicker(false);
    onPractice(qs);
  };

  const Stat = ({ v, l, icon }) => (
    <View style={[s.card, { width: '48%', marginBottom: 10 }]}>
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={{ fontSize: 24, fontWeight: '800', color: '#1d1540' }}>{v}</Text>
      <Text style={s.mute}>{l}</Text>
    </View>
  );

  return (
    <View style={s.screen}>
      <View style={s.bar}><Text style={s.title}>Profile</Text></View>
      <ScrollView contentContainerStyle={{ padding: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 14 }}>
          <Avatar photo={profile?.photo_path} size={88} zoom />
          <Btn label="Choose from gallery" onPress={changePhoto} style={{ marginTop: 10, alignSelf: 'stretch' }} />
          {editing ? (
            <View style={[s.row, { marginTop: 10 }]}>
              <TextInput style={[s.input, { flex: 1, marginRight: 8 }]} value={nick} onChangeText={setNick} maxLength={20} placeholder="Nickname" placeholderTextColor="#777" />
              <Btn dark label="Save" onPress={saveNick} style={{ marginRight: 6 }} />
              <Btn label="Cancel" onPress={() => { setEditing(false); setNick(profile?.nickname || ''); }} />
            </View>
          ) : (
            <View style={[s.row, { marginTop: 10 }]}>
              <Text style={[s.title, { marginRight: 12 }]}>{profile?.nickname || 'No nickname'}</Text>
              <Btn label="Edit" onPress={() => { setNick(profile?.nickname || ''); setEditing(true); }} />
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <Stat icon="🎯" v={`${stats.accuracy}%`} l="Accuracy" />
          <Stat icon="🔥" v={stats.bestStreak} l="Best streak" />
          <Stat icon="🎮" v={stats.rounds} l="Rounds played" />
          <Stat icon="📚" v={stats.quizzes} l="Saved quizzes" />
        </View>

        <View style={s.card}>
          <Text style={[s.bold, { marginBottom: 6 }]}>🏆 Best scores</Text>
          {quizzes.length === 0 ? <Text style={s.text}>No quizzes yet.</Text> : quizzes.map((q) => (
            <View key={q.quiz_id} style={[s.row, { justifyContent: 'space-between', paddingVertical: 3 }]}>
              <Text style={[s.text, { flex: 1 }]}>{q.title}</Text>
              <Text style={s.bold}>{q.best_score == null ? '–' : q.best_score}/{q.question_count}</Text>
            </View>
          ))}
        </View>

        <Btn dark label="Practice my mistakes" disabled={!withMissed.length} onPress={openPicker} />
        {!withMissed.length && <Text style={[s.wtext, { textAlign: 'center', marginTop: 6 }]}>Nothing to practice yet.</Text>}
        <Btn label="Reset progress" onPress={() => setConfirmReset(true)} style={{ marginTop: 10, marginBottom: 30 }} />
      </ScrollView>

      {/* Choose a quiz */}
      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(20,8,60,0.85)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 26, padding: 20, maxHeight: '86%' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>Choose a quiz</Text>
            <Text style={[s.mute, { marginTop: 2, marginBottom: 14 }]}>Practice my mistakes</Text>

            <ScrollView style={{ flexGrow: 0 }}>
              <Option label="All quizzes" missed={totalMissed} selected={choice === 'all'}
                disabled={!totalMissed} onPress={() => setChoice('all')} />
              {groups.map((g) => (
                <Option key={g.quiz.quiz_id} label={g.quiz.title} missed={g.qs.length}
                  selected={choice === g.quiz.quiz_id} disabled={!g.qs.length}
                  onPress={() => setChoice(g.quiz.quiz_id)} />
              ))}
            </ScrollView>

            <Btn dark label="Start practice" disabled={choice == null} onPress={startPractice} style={{ marginTop: 6 }} />
            <Btn label="Cancel" onPress={() => setPicker(false)} style={{ marginTop: 8, backgroundColor: '#efe9ff' }} />
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmReset}
        icon="⚠️"
        title="Reset progress?"
        message="This clears all scores, times, streaks and round history. Your quizzes are kept."
        cancelLabel="Cancel"
        confirmLabel="Yes, reset"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={doReset}
      />
    </View>
  );
}