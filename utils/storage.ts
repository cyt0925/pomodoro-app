import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Session {
  id: string;
  categoryKey: string;
  categoryLabel: string;
  categoryIcon: string;
  categoryColor: string;
  startTime: string; // ISO string
  duration: number;  // minutes
  points: number;
}

const KEY = 'pomodoro_sessions_v2';

export async function loadSessions(): Promise<Session[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function appendSession(s: Session): Promise<Session[]> {
  const sessions = await loadSessions();
  const updated = [s, ...sessions];
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
  return updated;
}

export async function clearSessions() {
  await AsyncStorage.removeItem(KEY);
}

export function totalPoints(sessions: Session[]) {
  return sessions.reduce((sum, s) => sum + s.points, 0);
}

export function sessionsByDate(sessions: Session[]): Record<string, Session[]> {
  const map: Record<string, Session[]> = {};
  for (const s of sessions) {
    const date = s.startTime.slice(0, 10);
    if (!map[date]) map[date] = [];
    map[date].push(s);
  }
  return map;
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatTime(isoStr: string) {
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
