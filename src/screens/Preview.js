import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, Alert } from 'react-native';
import { Btn, s, C } from '../theme';

const L = ['A', 'B', 'C', 'D'];
const shown = (q) => (q.type === 'mcq' ? `${q.correct}. ${q.options[L.indexOf(q.correct)] ?? ''}` : q.correct);

// FR3-FR5: preview, edit and delete detected questions, and name the quiz before saving
export default function Preview({ title: initialTitle, initial, onSave, onBack }) {
  const [quizTitle, setQuizTitle] = useState(initialTitle || '');
  const [qs, setQs] = useState(initial);
  const [editing, setEditing] = useState(null);
  const [text, setText] = useState('');
  const [ans, setAns] = useState('');

  const startEdit = (i) => { setEditing(i); setText(qs[i].text); setAns(qs[i].correct); };
  const saveEdit = () => {
    const q = qs[editing];
    let correct = ans.trim();
    if (!text.trim() || !correct) return Alert.alert('Missing text', 'Question and answer cannot be empty.', [{ text: 'OK' }]);
    if (q.type === 'mcq') {
      correct = correct.toUpperCase();
      if (!L.slice(0, q.options.length).includes(correct)) return Alert.alert('Invalid answer', `For multiple choice, the answer must be one of: ${L.slice(0, q.options.length).join(', ')}.`, [{ text: 'OK' }]);
    }
    setQs(qs.map((x, i) => (i === editing ? { ...x, text: text.trim(), correct } : x)));
    setEditing(null);
  };
  const del = (i) => { setQs(qs.filter((_, k) => k !== i)); setEditing(null); };

  const save = () => {
    const t = quizTitle.trim();
    if (!t) return Alert.alert('Title needed', 'Please enter a title for this quiz.', [{ text: 'OK' }]);
    onSave(qs, t);
  };

  return (
    <View style={s.screen}>
      <View style={s.bar}>
        <Btn label="Back" onPress={onBack} />
        <Text style={s.title}>Preview</Text>
        <Btn dark label="Save Quiz" disabled={!qs.length} onPress={save} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          <Text style={[s.mute, { marginBottom: 6 }]}>Quiz title</Text>
          <TextInput style={s.input} value={quizTitle} onChangeText={setQuizTitle} maxLength={60}
            placeholder="Enter a title" placeholderTextColor="#777" />
        </View>

        <Text style={[s.wbold, { fontSize: 18, marginBottom: 10 }]}>{qs.length} {qs.length === 1 ? 'question' : 'questions'} detected</Text>
        {qs.map((q, i) => (
          <View key={i} style={s.card}>
            <Text style={s.bold}>Q{i + 1}. {q.text}</Text>
            {q.type === 'mcq' && q.options.map((o, k) => <Text key={k} style={s.text}>{L[k]}. {o}</Text>)}
            <Text style={[s.text, { marginTop: 4, color: '#1b7f3b', fontWeight: '700' }]}>Answer: {shown(q)}</Text>
            {editing === i ? (
              <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: C.bg2, borderRadius: 14, padding: 10, marginTop: 10 }}>
                <Text style={s.bold}>Edit question</Text>
                <Text style={s.mute}>Question text</Text>
                <TextInput style={[s.input, { marginBottom: 8 }]} value={text} onChangeText={setText} multiline />
                <Text style={s.mute}>Correct answer{q.type === 'mcq' ? ' (letter)' : ''}</Text>
                <TextInput style={[s.input, { marginBottom: 10 }]} value={ans} onChangeText={setAns} autoCapitalize={q.type === 'mcq' ? 'characters' : 'none'} />
                <View style={s.row}>
                  <Btn dark label="Save" onPress={saveEdit} style={{ flex: 1, marginRight: 8 }} />
                  <Btn label="Cancel" onPress={() => setEditing(null)} style={{ flex: 1, backgroundColor: '#efe9ff' }} />
                </View>
              </View>
            ) : (
              <View style={[s.row, { justifyContent: 'flex-end', marginTop: 8 }]}>
                <Btn label="Edit" onPress={() => startEdit(i)} style={{ marginRight: 8, backgroundColor: '#efe9ff' }} />
                <Btn danger label="Delete" onPress={() => del(i)} style={{ backgroundColor: C.redSoft, borderColor: '#f3b3b5' }} />
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}