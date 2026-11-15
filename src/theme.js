import React, { useState } from 'react';
import { Text, TouchableOpacity, StyleSheet, View, Image, Modal } from 'react-native';

// NFR7: every font size >= 16.  NFR9: every button >= 48x48 with a text label.
export const C = {
  bg: '#5b2fd6', bg2: '#7b4dff', glass: 'rgba(255,255,255,0.16)',
  card: '#fff', ink: '#1d1540', mute: '#6b6490', line: '#ddd5f7',
  yellow: '#ffd23f', yellowDark: '#e0a800',
  green: '#4cc72b', greenSoft: '#e3f8da', red: '#ff5a5f', redSoft: '#ffe1e2',
};

export function Btn({ label, onPress, dark, danger, disabled, style, small }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[s.btn, dark && s.btnPrimary, disabled && { opacity: 0.4 }, small && { paddingHorizontal: 14 }, style]}
    >
      <Text style={[s.btnText, danger && { color: '#c62828' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// zoom = tap the avatar to see the photo full size
export function Avatar({ photo, size = 44, zoom }) {
  const [open, setOpen] = useState(false);
  const ring = { width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, borderWidth: 3, borderColor: C.yellow, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' };

  const pic = photo ? (
    <View style={ring}><Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} /></View>
  ) : (
    <View style={ring}><Text style={{ fontSize: 18 }} accessibilityLabel="Default avatar">👤</Text></View>
  );

  if (!zoom) return pic;
  return (
    <>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="View profile photo" onPress={() => setOpen(true)}
        style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
        {pic}
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(20,8,60,0.92)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          {photo ? <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="contain" /> : <Text style={{ fontSize: 96 }}>👤</Text>}
          <Btn dark label="Close" onPress={() => setOpen(false)} style={{ marginTop: 20, alignSelf: 'stretch' }} />
        </View>
      </Modal>
    </>
  );
}

const TABS = [['Home', '🏠'], ['Quizzes', '📚'], ['Reminders', '⏰'], ['Profile', '👤']];
export function NavBar({ current, go }) {
  return (
    <View style={s.nav}>
      {TABS.map(([t, icon]) => (
        <TouchableOpacity key={t} accessibilityRole="tab" accessibilityLabel={t}
          style={[s.navItem, current === t && { backgroundColor: C.glass }]} onPress={() => go(t)}>
          <Text style={{ fontSize: 16 }}>{icon}</Text>
          <Text style={{ fontSize: 16, color: '#fff', fontWeight: current === t ? '800' : '500' }} numberOfLines={1}>{t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, minHeight: 64 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  // on purple background
  wtext: { fontSize: 16, color: '#fff' },
  wbold: { fontSize: 16, fontWeight: '800', color: '#fff' },
  // inside white cards
  text: { fontSize: 16, color: C.ink },
  bold: { fontSize: 16, fontWeight: '700', color: C.ink },
  mute: { fontSize: 16, color: C.mute },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12 },
  btn: { minHeight: 48, minWidth: 48, borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderBottomWidth: 3, borderColor: '#cfc6f2' },
  btnPrimary: { backgroundColor: C.yellow, borderColor: C.yellowDark, borderBottomWidth: 4 },
  btnText: { fontSize: 16, fontWeight: '800', color: C.ink },
  input: { backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, minHeight: 48, fontSize: 16, color: C.ink, borderWidth: 2, borderColor: C.line },
  nav: { flexDirection: 'row', marginHorizontal: 14, marginBottom: 10, marginTop: 4, padding: 4, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)' },
  navItem: { flex: 1, minHeight: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});