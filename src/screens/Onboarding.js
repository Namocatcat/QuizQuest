import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Btn, Avatar, s } from '../theme';
import { pickPhoto } from '../photo';

// FR15: first launch - nickname + photo, or skip both
export default function Onboarding({ onDone }) {
  const [nick, setNick] = useState('');
  const [photo, setPhoto] = useState(null);
  return (
    <View style={[s.screen, { padding: 20, justifyContent: 'center' }]}>
      <Text style={[s.title, { textAlign: 'center', fontSize: 32, marginBottom: 8 }]}>QuizQuest</Text>
      <Text style={[s.wtext, { textAlign: 'center', marginBottom: 20 }]}>Optional: add a nickname and photo. They stay on this phone only.</Text>
      <View style={[s.card, { padding: 20 }]}>
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <Avatar photo={photo} size={88} />
        </View>
        <Btn label="Choose from gallery" onPress={async () => { const p = await pickPhoto(); if (p) setPhoto(p); }} style={{ marginBottom: 12, backgroundColor: '#efe9ff' }} />
        <TextInput style={[s.input, { marginBottom: 16 }]} placeholder="Nickname (optional)" placeholderTextColor="#777" value={nick} onChangeText={setNick} maxLength={20} />
        <Btn dark label="Continue" onPress={() => onDone(nick.trim(), photo)} style={{ marginBottom: 12 }} />
        <Btn label="Skip" onPress={() => onDone('', null)} style={{ backgroundColor: '#efe9ff' }} />
      </View>
    </View>
  );
}