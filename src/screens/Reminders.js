import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Modal, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { Btn, s, C } from '../theme';
import ConfirmDialog from '../ConfirmDialog';
import { listQuizzes } from '../db';
import {
  MAX_DATES, toKey, splitDates, isPastDate, isDone, formatDate, formatDates, formatTime,
  listReminders, saveReminder, setEnabled, deleteReminder, isDuplicate,
} from '../reminders';

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_YEARS_AHEAD = 3;

// selectable chip (AM / PM): shows a check mark, not only a color
function Chip({ label, on, onPress, minWidth = 64 }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: on }}
      accessibilityLabel={`${label}${on ? ', selected' : ''}`} onPress={onPress}
      style={{ minHeight: 48, minWidth, paddingHorizontal: 12, margin: 4, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: on ? C.yellow : C.line, backgroundColor: on ? C.bg : '#fff' }}>
      <Text style={[s.bold, { color: on ? '#fff' : C.ink }]}>{on ? '✓ ' : ''}{label}</Text>
    </TouchableOpacity>
  );
}

// a chosen date; tap it to remove it
function DateChip({ label, onPress }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${label}`} onPress={onPress}
      style={{ minHeight: 48, paddingHorizontal: 14, margin: 4, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: C.bg2, backgroundColor: '#efe9ff' }}>
      <Text style={s.bold}>{label}  ✕</Text>
    </TouchableOpacity>
  );
}

function QuizRow({ title, selected, onPress }) {
  return (
    <TouchableOpacity accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={title} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: 14, padding: 10, marginBottom: 8, borderWidth: 2.5, borderColor: selected ? C.bg2 : C.line, backgroundColor: selected ? '#efe9ff' : '#fff' }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
        {selected && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.bg }} />}
      </View>
      <Text style={[s.bold, { flex: 1 }]}>{title}</Text>
    </TouchableOpacity>
  );
}

// month grid: tap a day to select / unselect it, past days are disabled
function Calendar({ viewY, viewM, selected, onToggle, onPrev, onNext, onPrevYear, onNextYear, onToday }) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const atCurrentMonth = viewY === now.getFullYear() && viewM === now.getMonth();
  const atLastMonth = viewY * 12 + viewM >= (now.getFullYear() + MAX_YEARS_AHEAD) * 12 + 11;

  const firstWeekday = new Date(viewY, viewM, 1).getDay();
  const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
        <Btn label="‹ Prev" onPress={onPrev} disabled={atCurrentMonth} style={{ backgroundColor: '#efe9ff' }} />
        <Text style={[s.bold, { flex: 1, textAlign: 'center' }]}>{MONTH_FULL[viewM]} {viewY}</Text>
        <Btn label="Next ›" onPress={onNext} disabled={atLastMonth} style={{ backgroundColor: '#efe9ff' }} />
      </View>

      <View style={[s.row, { marginBottom: 6 }]}>
        <Btn label="‹ Year" onPress={onPrevYear} disabled={atCurrentMonth} style={{ flex: 1, marginRight: 6, backgroundColor: '#efe9ff' }} />
        <Btn label="Today" onPress={onToday} disabled={atCurrentMonth} style={{ flex: 1, marginRight: 6, backgroundColor: '#fff3c4' }} />
        <Btn label="Year ›" onPress={onNextYear} disabled={atLastMonth} style={{ flex: 1, backgroundColor: '#efe9ff' }} />
      </View>

      <View style={{ flexDirection: 'row' }}>
        {WEEK.map((w) => (
          <View key={w} style={{ width: '14.2857%', alignItems: 'center', paddingVertical: 4 }}>
            <Text style={s.mute}>{w}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((d, i) => {
          if (d == null) return <View key={`e${i}`} style={{ width: '14.2857%', minHeight: 48 }} />;
          const key = toKey(viewY, viewM + 1, d);
          const past = new Date(viewY, viewM, d).getTime() < todayStart;
          const sel = selected.includes(key);
          const isToday = viewY === now.getFullYear() && viewM === now.getMonth() && d === now.getDate();
          return (
            <View key={key} style={{ width: '14.2857%', padding: 2 }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${d} ${MONTH_FULL[viewM]} ${viewY}${sel ? ', selected' : ''}${past ? ', past date' : ''}`}
                accessibilityState={{ selected: sel, disabled: past }}
                disabled={past}
                onPress={() => onToggle(key)}
                style={{
                  minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  borderWidth: 2.5, borderColor: sel ? C.bg : isToday ? C.yellow : 'transparent',
                  backgroundColor: sel ? C.bg : '#fff', opacity: past ? 0.3 : 1,
                }}>
                <Text style={[s.bold, { color: sel ? '#fff' : C.ink }]}>{d}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// round clock face: mode 'hour' shows 1-12, mode 'minute' shows 00-55 in steps of 5
const DIAL = 260;
const RADIUS = 100;
const KEY = 48;
function ClockDial({ mode, hour, minute, onPick }) {
  const items = [];
  for (let i = 1; i <= 12; i++) {
    const value = mode === 'hour' ? i : (i % 12) * 5; // minute dial: 12 o'clock position = 00
    const angle = (i * 30 * Math.PI) / 180;
    const left = DIAL / 2 + RADIUS * Math.sin(angle) - KEY / 2;
    const top = DIAL / 2 - RADIUS * Math.cos(angle) - KEY / 2;
    const on = mode === 'hour' ? value === hour : value === minute;
    const label = mode === 'hour' ? String(value) : String(value).padStart(2, '0');
    items.push(
      <TouchableOpacity key={i} accessibilityRole="button"
        accessibilityLabel={mode === 'hour' ? `Hour ${value}${on ? ', selected' : ''}` : `${value} minutes${on ? ', selected' : ''}`}
        onPress={() => onPick(value)}
        style={{ position: 'absolute', left, top, width: KEY, height: KEY, borderRadius: KEY / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.bg : 'transparent' }}>
        <Text style={[s.bold, { color: on ? '#fff' : C.ink }]}>{label}</Text>
      </TouchableOpacity>
    );
  }
  return (
    <View style={{ width: DIAL, height: DIAL, borderRadius: DIAL / 2, backgroundColor: '#efe9ff', alignSelf: 'center', marginVertical: 8 }}>
      <View style={{ position: 'absolute', left: DIAL / 2 - 5, top: DIAL / 2 - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: C.bg }} />
      {items}
    </View>
  );
}

const OFF_NOTICE = {
  icon: '🔕', title: 'Notifications are off',
  message: 'Your reminder was saved but switched off. Allow notifications for QuizQuest in your phone settings, then turn it on.',
};

export default function Reminders() {
  const [items, setItems] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [form, setForm] = useState(null); // null = closed
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setItems(await listReminders());
    setQuizzes(await listQuizzes());
  }, []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    if (!quizzes.length) {
      return setNotice({ icon: '📚', title: 'Add a quiz first', message: 'Import a PDF quiz on the Home tab, then come back to set a reminder for it.' });
    }
    const now = new Date();
    setError('');
    setForm({
      id: null, quizId: quizzes.length === 1 ? quizzes[0].quiz_id : null, dates: [],
      viewY: now.getFullYear(), viewM: now.getMonth(),
      hour: 7, minute: 0, ampm: 'PM', mode: 'hour',
    });
  };
  const openEdit = (r) => {
    const now = new Date();
    const dates = splitDates(r.dates);
    // show the month of the first date that has not passed yet
    const upcoming = dates.find((k) => !isPastDate(k, r.hour, r.minute));
    const [vy, vm] = upcoming ? upcoming.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
    setError('');
    setForm({
      id: r.reminder_id, quizId: r.quiz_id, dates,
      viewY: vy, viewM: vm - 1,
      hour: r.hour % 12 === 0 ? 12 : r.hour % 12, minute: r.minute,
      ampm: r.hour >= 12 ? 'PM' : 'AM', mode: 'hour',
    });
  };
  const patch = (p) => { setForm((f) => ({ ...f, ...p })); setError(''); };

  const toggleDate = (key) => {
    if (form.dates.includes(key)) return patch({ dates: form.dates.filter((k) => k !== key) });
    if (form.dates.length >= MAX_DATES) return setError(`You can add up to ${MAX_DATES} dates`);
    patch({ dates: [...form.dates, key].sort() });
  };

  // move the calendar by n months, never before this month or more than 3 years ahead
  const moveMonths = (n) => {
    const now = new Date();
    const min = now.getFullYear() * 12 + now.getMonth();
    const max = (now.getFullYear() + MAX_YEARS_AHEAD) * 12 + 11;
    const idx = Math.min(Math.max(form.viewY * 12 + form.viewM + n, min), max);
    patch({ viewY: Math.floor(idx / 12), viewM: idx % 12 });
  };
  const prevMonth = () => moveMonths(-1);
  const nextMonth = () => moveMonths(1);
  const prevYear = () => moveMonths(-12);
  const nextYear = () => moveMonths(12);
  const goToday = () => moveMonths(-9999);

  const pickOnDial = (value) => {
    if (form.mode === 'hour') patch({ hour: value, mode: 'minute' }); // after the hour, show the minutes
    else patch({ minute: value });
  };
  const nudgeMinute = (delta) => patch({ minute: (form.minute + delta + 60) % 60 });

  const submit = async () => {
    if (form.quizId == null) return setError('Choose a quiz first');
    if (!form.dates.length) return setError('Tap at least one date on the calendar');
    const h = form.hour, m = form.minute;
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 1 || h > 12 || m < 0 || m > 59) {
      return setError('Choose a valid time on the clock');
    }
    const hour24 = (h % 12) + (form.ampm === 'PM' ? 12 : 0);
    const dates = [...form.dates].sort();
    const past = dates.find((k) => isPastDate(k, hour24, m));
    if (past) return setError(`${formatDate(past)} at ${formatTime(hour24, m)} has already passed. Remove it or change the time`);
    if (await isDuplicate(form.quizId, dates, hour24, m, form.id)) return setError('This reminder already exists');

    const quiz = quizzes.find((q) => q.quiz_id === form.quizId);
    const ok = await saveReminder({ id: form.id, quizId: form.quizId, title: quiz ? quiz.title : 'your quiz', dates, hour: hour24, minute: m });
    setForm(null);
    await load();
    if (!ok) setNotice(OFF_NOTICE);
  };

  const toggle = async (r, on) => {
    const ok = await setEnabled(r, on);
    await load();
    if (on && !ok) setNotice(OFF_NOTICE);
  };

  const doDelete = async () => {
    const r = toDelete;
    setToDelete(null);
    if (r) { await deleteReminder(r); await load(); }
  };

  return (
    <View style={s.screen}>
      <View style={s.bar}>
        <View>
          <Text style={s.title}>Reminders</Text>
          <Text style={[s.wtext, { opacity: 0.8 }]}>Practice on the dates you choose</Text>
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(r) => String(r.reminder_id)}
        contentContainerStyle={{ padding: 14, paddingBottom: 120 }}
        ListEmptyComponent={
          <Text style={[s.wtext, { textAlign: 'center', marginTop: 40 }]}>No reminders yet. Tap “+ Add reminder” to create one.</Text>
        }
        renderItem={({ item: r }) => {
          const done = isDone(r);
          return (
            <View style={[s.card, (done || !r.enabled) && { opacity: 0.75 }]}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={s.bold}>{r.title}</Text>
                  <Text style={s.bold}>⏰ {formatTime(r.hour, r.minute)}</Text>
                  <Text style={s.mute}>{formatDates(r)}</Text>
                </View>
                <View style={{ alignItems: 'center', minHeight: 48, justifyContent: 'center' }}>
                  {done ? (
                    <Text style={s.bold}>✅ Done</Text>
                  ) : (
                    <>
                      <Switch value={!!r.enabled} onValueChange={(v) => toggle(r, v)}
                        accessibilityLabel={`Reminder for ${r.title}`}
                        trackColor={{ true: C.bg2, false: '#ccc' }} thumbColor={r.enabled ? C.yellow : '#f4f4f4'} />
                      <Text style={s.bold}>{r.enabled ? 'On' : 'Off'}</Text>
                    </>
                  )}
                </View>
              </View>
              <View style={[s.row, { marginTop: 10 }]}>
                <Btn label="Edit" onPress={() => openEdit(r)} style={{ flex: 1, marginRight: 8, backgroundColor: '#efe9ff' }} />
                <Btn danger label="Delete" onPress={() => setToDelete(r)} style={{ flex: 1, backgroundColor: C.redSoft, borderColor: '#f3b3b5' }} />
              </View>
            </View>
          );
        }}
      />

      <Btn dark label="+ Add reminder" onPress={openNew}
        style={{ position: 'absolute', right: 16, bottom: 14, minHeight: 60, paddingHorizontal: 24 }} />

      {/* Add / edit form */}
      <Modal visible={!!form} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(20,8,60,0.85)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 12, maxHeight: '94%' }}>
            {!!form && (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, marginBottom: 10 }}>{form.id ? 'Edit reminder' : 'New reminder'}</Text>

                <Text style={[s.mute, { marginBottom: 6 }]}>Quiz</Text>
                {quizzes.map((q) => (
                  <QuizRow key={q.quiz_id} title={q.title} selected={form.quizId === q.quiz_id} onPress={() => patch({ quizId: q.quiz_id })} />
                ))}

                <Text style={[s.mute, { marginTop: 8, marginBottom: 6 }]}>Study dates (tap the days you will study)</Text>
                <Calendar viewY={form.viewY} viewM={form.viewM} selected={form.dates}
                  onToggle={toggleDate} onPrev={prevMonth} onNext={nextMonth}
                  onPrevYear={prevYear} onNextYear={nextYear} onToday={goToday} />

                {form.dates.length === 0 ? (
                  <Text style={[s.mute, { marginTop: 8 }]}>No dates chosen yet.</Text>
                ) : (
                  <>
                    <Text style={[s.mute, { marginTop: 8 }]}>Chosen dates (tap one to remove it)</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
                      {form.dates.map((k) => (
                        <DateChip key={k} label={formatDate(k)} onPress={() => toggleDate(k)} />
                      ))}
                    </View>
                  </>
                )}

                <Text style={[s.mute, { marginTop: 8, marginBottom: 6 }]}>Time (tap the hour, then the minutes)</Text>
                <View style={[s.row, { justifyContent: 'center' }]}>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Hour ${form.hour}, tap to change`}
                    accessibilityState={{ selected: form.mode === 'hour' }} onPress={() => patch({ mode: 'hour' })}
                    style={{ minHeight: 56, minWidth: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: form.mode === 'hour' ? C.bg : C.line, backgroundColor: form.mode === 'hour' ? '#efe9ff' : '#fff' }}>
                    <Text style={{ fontSize: 32, fontWeight: '800', color: C.ink }}>{form.hour}</Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 32, fontWeight: '800', marginHorizontal: 6, color: C.ink }}>:</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Minutes ${form.minute}, tap to change`}
                    accessibilityState={{ selected: form.mode === 'minute' }} onPress={() => patch({ mode: 'minute' })}
                    style={{ minHeight: 56, minWidth: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: form.mode === 'minute' ? C.bg : C.line, backgroundColor: form.mode === 'minute' ? '#efe9ff' : '#fff' }}>
                    <Text style={{ fontSize: 32, fontWeight: '800', color: C.ink }}>{String(form.minute).padStart(2, '0')}</Text>
                  </TouchableOpacity>
                  <View style={[s.row, { marginLeft: 8 }]}>
                    <Chip label="AM" on={form.ampm === 'AM'} minWidth={64} onPress={() => patch({ ampm: 'AM' })} />
                    <Chip label="PM" on={form.ampm === 'PM'} minWidth={64} onPress={() => patch({ ampm: 'PM' })} />
                  </View>
                </View>

                <ClockDial mode={form.mode} hour={form.hour} minute={form.minute} onPick={pickOnDial} />

                {form.mode === 'minute' && (
                  <View style={s.row}>
                    <Btn label="− 1 min" onPress={() => nudgeMinute(-1)} style={{ flex: 1, marginRight: 8, backgroundColor: '#efe9ff' }} />
                    <Btn label="+ 1 min" onPress={() => nudgeMinute(1)} style={{ flex: 1, backgroundColor: '#efe9ff' }} />
                  </View>
                )}

                {!!error && <Text style={[s.wbold, { backgroundColor: C.red, borderRadius: 10, padding: 10, marginTop: 12 }]}>⚠ {error}</Text>}

                <Btn dark label="Save reminder" onPress={submit} style={{ marginTop: 14 }} />
                <Btn label="Cancel" onPress={() => setForm(null)} style={{ marginTop: 8, marginBottom: 10, backgroundColor: '#efe9ff' }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!toDelete} icon="🗑️" title="Delete this reminder?"
        message={toDelete ? `The reminder for “${toDelete.title}” will be removed.` : ''}
        cancelLabel="Keep it" confirmLabel="Delete" danger
        onCancel={() => setToDelete(null)} onConfirm={doDelete}
      />

      <ConfirmDialog
        visible={!!notice} single icon={notice?.icon} title={notice?.title} message={notice?.message}
        confirmLabel="Got it" onConfirm={() => setNotice(null)} onCancel={() => setNotice(null)}
      />
    </View>
  );
}