import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getDb } from './db';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MAX_DATES = 10;
const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

let ready;
async function ensureTable() {
  if (!ready) {
    ready = (async () => {
      const db = await getDb();
      // the old weekly-days table is no longer used
      await db.execAsync('DROP TABLE IF EXISTS reminder;');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS study_reminder (
          reminder_id INTEGER PRIMARY KEY AUTOINCREMENT,
          quiz_id INTEGER NOT NULL REFERENCES quiz(quiz_id) ON DELETE CASCADE,
          dates TEXT NOT NULL,
          hour INTEGER NOT NULL,
          minute INTEGER NOT NULL,
          enabled INTEGER NOT NULL DEFAULT 1,
          notif_ids TEXT NOT NULL DEFAULT '[]'
        );
      `);
      return db;
    })();
  }
  return ready;
}

// ---- date helpers (a date is stored as the text "YYYY-MM-DD") ----
export function toKey(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
export function splitDates(str) {
  return String(str).split(',').filter(Boolean);
}
function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}
export function whenOf(key, hour, minute) {
  const { y, m, d } = parseKey(key);
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}
export function isPastDate(key, hour, minute) {
  return whenOf(key, hour, minute).getTime() <= Date.now();
}
export function formatDate(key) {
  const { y, m, d } = parseKey(key);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
// a reminder is done when every one of its dates has passed
export function isDone(r) {
  return splitDates(r.dates).every((k) => isPastDate(k, r.hour, r.minute));
}
export function formatDates(r) {
  return splitDates(r.dates)
    .map((k) => (isPastDate(k, r.hour, r.minute) ? `${formatDate(k)} ✓` : formatDate(k)))
    .join(', ');
}
export function formatTime(hour, minute) {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
}

export async function setupNotifications() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Study reminders', importance: Notifications.AndroidImportance.HIGH,
      });
    }
  } catch (e) {}
  await ensureTable();
}

async function askPermission() {
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return !!req.granted;
  } catch (e) { return false; }
}

async function cancelIds(ids) {
  for (const id of ids) {
    try { await Notifications.cancelScheduledNotificationAsync(id); } catch (e) {}
  }
}

// one notification per date that is still in the future
async function schedule(title, dates, hour, minute) {
  const content = { title: 'Time to practice! 📚', body: `Practice “${title}” in QuizQuest.`, sound: 'default' };
  const T = Notifications.SchedulableTriggerInputTypes;
  const ids = [];
  for (const key of dates) {
    if (isPastDate(key, hour, minute)) continue;
    ids.push(await Notifications.scheduleNotificationAsync({
      content, trigger: { type: T.DATE, date: whenOf(key, hour, minute), channelId: CHANNEL },
    }));
  }
  return ids;
}

export async function listReminders() {
  const db = await ensureTable();
  return db.getAllAsync(
    `SELECT r.*, q.title FROM study_reminder r JOIN quiz q ON q.quiz_id = r.quiz_id
     ORDER BY r.dates, r.hour, r.minute, r.reminder_id`
  );
}

export async function isDuplicate(quizId, dates, hour, minute, ignoreId) {
  const db = await ensureTable();
  const row = await db.getFirstAsync(
    'SELECT reminder_id FROM study_reminder WHERE quiz_id = ? AND dates = ? AND hour = ? AND minute = ? AND reminder_id != ?',
    [quizId, dates.join(','), hour, minute, ignoreId || 0]
  );
  return !!row;
}

// returns true when the notifications were scheduled
export async function saveReminder({ id, quizId, title, dates, hour, minute }) {
  const db = await ensureTable();
  const granted = await askPermission();
  if (id) {
    const old = await db.getFirstAsync('SELECT notif_ids FROM study_reminder WHERE reminder_id = ?', [id]);
    if (old) await cancelIds(JSON.parse(old.notif_ids || '[]'));
  }
  let ids = [];
  if (granted) { try { ids = await schedule(title, dates, hour, minute); } catch (e) {} }
  const enabled = ids.length ? 1 : 0;
  if (id) {
    await db.runAsync(
      'UPDATE study_reminder SET quiz_id = ?, dates = ?, hour = ?, minute = ?, enabled = ?, notif_ids = ? WHERE reminder_id = ?',
      [quizId, dates.join(','), hour, minute, enabled, JSON.stringify(ids), id]
    );
  } else {
    await db.runAsync(
      'INSERT INTO study_reminder (quiz_id, dates, hour, minute, enabled, notif_ids) VALUES (?,?,?,?,?,?)',
      [quizId, dates.join(','), hour, minute, enabled, JSON.stringify(ids)]
    );
  }
  return enabled === 1;
}

export async function setEnabled(r, on) {
  const db = await ensureTable();
  await cancelIds(JSON.parse(r.notif_ids || '[]'));
  let ids = [];
  if (on) {
    if (!(await askPermission())) {
      await db.runAsync('UPDATE study_reminder SET enabled = 0, notif_ids = ? WHERE reminder_id = ?', ['[]', r.reminder_id]);
      return false;
    }
    try { ids = await schedule(r.title, splitDates(r.dates), r.hour, r.minute); } catch (e) {}
  }
  await db.runAsync('UPDATE study_reminder SET enabled = ?, notif_ids = ? WHERE reminder_id = ?',
    [on && ids.length ? 1 : 0, JSON.stringify(ids), r.reminder_id]);
  return on ? ids.length > 0 : true;
}

export async function deleteReminder(r) {
  const db = await ensureTable();
  await cancelIds(JSON.parse(r.notif_ids || '[]'));
  await db.runAsync('DELETE FROM study_reminder WHERE reminder_id = ?', [r.reminder_id]);
}

// cancels notifications that no longer belong to a reminder
// (after a quiz was deleted, and the old weekly notifications from the previous version)
export async function syncReminders() {
  try {
    const db = await ensureTable();
    const rows = await db.getAllAsync('SELECT notif_ids FROM study_reminder');
    const keep = new Set(rows.flatMap((r) => JSON.parse(r.notif_ids || '[]')));
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of all) {
      if (!keep.has(n.identifier)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  } catch (e) {}
}