import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Modal, ScrollView,
  StatusBar, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import CelebrationOverlay from '@/components/CelebrationOverlay';
import {
  CATEGORIES, CategoryKey, CATEGORY_KEYS,
  POINT_RULES, getLevel, isMilestone,
} from '@/constants/gameData';
import {
  Session, appendSession, formatDate, formatTime,
  loadSessions, sessionsByDate, todayStr, totalPoints,
} from '@/utils/storage';

const { width } = Dimensions.get('window');
type Screen = 'timer' | 'history' | 'level';

export default function App() {
  const [screen, setScreen]     = useState<Screen>('timer');
  const [catKey, setCatKey]     = useState<CategoryKey>('focus');
  const [seconds, setSeconds]   = useState(CATEGORIES.focus.duration * 60);
  const [running, setRunning]   = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [showRules, setShowRules] = useState(false);

  // Celebration
  const [celebrate, setCelebrate] = useState(false);
  const [celebrateData, setCelebrateData] = useState({ title: '', subtitle: '', color: '' });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const fadeAnim    = useRef(new Animated.Value(1)).current;

  const cat      = CATEGORIES[catKey];
  const total    = cat.duration * 60;
  const progress = (total - seconds) / total;
  const points   = totalPoints(sessions);
  const level    = getLevel(points);

  useEffect(() => {
    loadSessions().then(setSessions);
  }, []);

  // Pulse
  useEffect(() => {
    if (running) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.03, duration: 900, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 900, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }
  }, [running]);

  // Timer
  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current!);
            setRunning(false);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            finishSession();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, catKey]);

  const finishSession = async () => {
    const session: Session = {
      id: Date.now().toString(),
      categoryKey: catKey,
      categoryLabel: cat.label,
      categoryIcon: cat.icon,
      categoryColor: cat.color,
      startTime: new Date(Date.now() - cat.duration * 60 * 1000).toISOString(),
      duration: cat.duration,
      points: cat.points,
    };
    const updated = await appendSession(session);
    setSessions(updated);

    const newPoints = totalPoints(updated);
    const newLevel  = getLevel(newPoints);

    if (isMilestone(newPoints)) {
      setCelebrateData({
        title: `🎉 里程碑！`,
        subtitle: `累積 ${Math.floor(newPoints)} 點！繼續保持！`,
        color: cat.color,
      });
      setCelebrate(true);
    } else if (newLevel.index > getLevel(newPoints - cat.points).index) {
      setCelebrateData({
        title: `${newLevel.icon} 升級！`,
        subtitle: `你已升到「${newLevel.title}」！`,
        color: newLevel.color,
      });
      setCelebrate(true);
    }
  };

  const switchCat = (k: CategoryKey) => {
    setRunning(false);
    setCatKey(k);
    setSeconds(CATEGORIES[k].duration * 60);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRunning((r) => !r);
  };

  const reset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRunning(false);
    setSeconds(CATEGORIES[catKey].duration * 60);
  };

  const switchScreen = (s: Screen) => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    setScreen(s);
  };

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const circleSize = width * 0.68;
  const todaySessions = sessions.filter((s) => s.startTime.startsWith(todayStr()));
  const todayPoints   = totalPoints(todaySessions);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <CelebrationOverlay
        visible={celebrate}
        title={celebrateData.title}
        subtitle={celebrateData.subtitle}
        color={celebrateData.color}
        onDone={() => setCelebrate(false)}
      />

      {/* Top bar */}
      <View style={styles.topBar}>
        {(['timer', 'history', 'level'] as Screen[]).map((s) => {
          const labels = { timer: '計時器', history: '歷史', level: '等級' };
          const active = screen === s;
          return (
            <TouchableOpacity key={s} style={[styles.topBtn, active && { borderBottomColor: cat.color, borderBottomWidth: 2 }]} onPress={() => switchScreen(s)}>
              <Text style={[styles.topBtnText, active && { color: cat.color }]}>{labels[s]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Animated.View style={{ flex: 1, width: '100%', opacity: fadeAnim }}>

        {/* ======== TIMER SCREEN ======== */}
        {screen === 'timer' && (
          <ScrollView contentContainerStyle={styles.timerContainer} showsVerticalScrollIndicator={false}>
            {/* Level badge */}
            <TouchableOpacity style={[styles.levelBadge, { backgroundColor: level.color + '22', borderColor: level.color + '55' }]} onPress={() => switchScreen('level')}>
              <Text style={styles.levelBadgeText}>{level.icon} {level.title}  ·  {points.toFixed(1)} pt</Text>
            </TouchableOpacity>

            {/* Category grid */}
            <View style={styles.catGrid}>
              {CATEGORY_KEYS.map((k) => {
                const c = CATEGORIES[k];
                const active = catKey === k;
                return (
                  <TouchableOpacity key={k} style={[styles.catBtn, active && { backgroundColor: c.color + '22', borderColor: c.color }]} onPress={() => switchCat(k)}>
                    <Text style={styles.catIcon}>{c.icon}</Text>
                    <Text style={[styles.catLabel, active && { color: c.color }]}>{c.label}</Text>
                    <Text style={styles.catDur}>{c.duration}分</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Description */}
            <Text style={[styles.catDesc, { color: cat.color + 'BB' }]}>{cat.desc}</Text>
            {cat.points > 0 && (
              <Text style={styles.catPoints}>完成獲得 {cat.points} 點</Text>
            )}

            {/* Circle timer */}
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <View style={[styles.circle, { width: circleSize, height: circleSize, borderRadius: circleSize / 2, borderColor: cat.bgColor }]}>
                <View style={[styles.glowRing, { width: circleSize, height: circleSize, borderRadius: circleSize / 2, borderColor: cat.color + '25', borderWidth: 12 }]} />
                <View style={[styles.progressArc, {
                  width: circleSize - 20, height: circleSize - 20,
                  borderRadius: (circleSize - 20) / 2,
                  borderWidth: 4,
                  borderTopColor:    progress > 0.05 ? cat.color : 'transparent',
                  borderRightColor:  progress > 0.30 ? cat.color : 'transparent',
                  borderBottomColor: progress > 0.55 ? cat.color : 'transparent',
                  borderLeftColor:   progress > 0.80 ? cat.color : 'transparent',
                  transform: [{ rotate: '-90deg' }],
                }]} />
                <Text style={[styles.timerText, { color: cat.color }]}>{mins}:{secs}</Text>
                <Text style={[styles.timerSub, { color: cat.color + '88' }]}>{cat.icon} {cat.label}</Text>
              </View>
            </Animated.View>

            {/* Buttons */}
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.btnSec} onPress={reset}>
                <Text style={styles.btnSecText}>重設</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnMain, { backgroundColor: cat.color, shadowColor: cat.color }]} onPress={toggle}>
                <Text style={styles.btnMainText}>{running ? '暫停' : '開始'}</Text>
              </TouchableOpacity>
            </View>

            {/* Today summary */}
            <View style={styles.todayRow}>
              <Text style={styles.todayText}>今日 {todaySessions.length} 次  ·  {todayPoints.toFixed(1)} pt</Text>
              <TouchableOpacity onPress={() => setShowRules(true)}>
                <Text style={[styles.rulesLink, { color: cat.color }]}>積分規則 ›</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* ======== HISTORY SCREEN ======== */}
        {screen === 'history' && (
          <HistoryScreen sessions={sessions} />
        )}

        {/* ======== LEVEL SCREEN ======== */}
        {screen === 'level' && (
          <LevelScreen sessions={sessions} points={points} />
        )}
      </Animated.View>

      {/* Rules modal */}
      <Modal visible={showRules} transparent animationType="slide" onRequestClose={() => setShowRules(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>📋 積分規則</Text>
            {POINT_RULES.map((r) => (
              <View key={r.label} style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>{r.icon}</Text>
                <Text style={styles.ruleLabel}>{r.label}</Text>
                <Text style={[styles.rulePoint, { color: r.points > 0 ? '#C77DFF' : '#555' }]}>
                  {r.points > 0 ? `+${r.points} pt` : '—'}
                </Text>
              </View>
            ))}
            <Text style={styles.ruleNote}>• 累積 10 / 25 / 50 / 100 / 200 / 300 / 500 / 1000 點觸發里程碑動畫{'\n'}• 升級時觸發升級動畫</Text>
            <TouchableOpacity style={[styles.modalClose, { backgroundColor: cat.color }]} onPress={() => setShowRules(false)}>
              <Text style={styles.modalCloseText}>關閉</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ======== HISTORY COMPONENT ========
function HistoryScreen({ sessions }: { sessions: Session[] }) {
  const byDate = sessionsByDate(sessions);
  const dates  = Object.keys(byDate).sort((a, b) => b.localeCompare(a));

  if (sessions.length === 0) {
    return (
      <View style={styles.emptyCenter}>
        <Text style={styles.emptyIcon}>📭</Text>
        <Text style={styles.emptyText}>還沒有記錄{'\n'}完成第一個計時後就會出現這裡</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.histPad} showsVerticalScrollIndicator={false}>
      {dates.map((date) => (
        <View key={date} style={styles.dateGroup}>
          <View style={styles.dateHeader}>
            <Text style={styles.dateLabel}>{formatDate(date)}</Text>
            <Text style={styles.datePts}>
              {totalPoints(byDate[date]).toFixed(1)} pt  ·  {byDate[date].length} 次
            </Text>
          </View>
          {byDate[date].map((s) => (
            <View key={s.id} style={[styles.sessionRow, { borderLeftColor: s.categoryColor }]}>
              <Text style={styles.sessionTime}>{formatTime(s.startTime)}</Text>
              <Text style={styles.sessionIcon}>{s.categoryIcon}</Text>
              <View style={styles.sessionInfo}>
                <Text style={[styles.sessionLabel, { color: s.categoryColor }]}>{s.categoryLabel}</Text>
                <Text style={styles.sessionDur}>{s.duration} 分鐘</Text>
              </View>
              {s.points > 0 && (
                <Text style={[styles.sessionPts, { color: s.categoryColor }]}>+{s.points}</Text>
              )}
            </View>
          ))}
        </View>
      ))}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ======== LEVEL COMPONENT ========
function LevelScreen({ sessions, points }: { sessions: Session[]; points: number }) {
  const { LEVELS } = require('@/constants/gameData');
  const level    = getLevel(points);
  const nextPts  = level.next;
  const progress = nextPts === 99999 ? 1 : (points - level.min) / (nextPts - level.min);

  const barWidth = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(barWidth, { toValue: progress, duration: 1000, useNativeDriver: false }).start();
  }, []);

  return (
    <ScrollView style={styles.histPad} showsVerticalScrollIndicator={false}>
      {/* Current level */}
      <View style={[styles.levelCard, { borderColor: level.color }]}>
        <Text style={styles.levelIcon}>{level.icon}</Text>
        <Text style={[styles.levelTitle, { color: level.color }]}>{level.title}</Text>
        <Text style={styles.levelPts}>{points.toFixed(1)} 點</Text>
        <View style={styles.progressBg}>
          <Animated.View style={[styles.progressFill, { backgroundColor: level.color, width: barWidth.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
        {nextPts < 99999 ? (
          <Text style={styles.levelNext}>距離下一級還需 {(nextPts - points).toFixed(1)} 點</Text>
        ) : (
          <Text style={[styles.levelNext, { color: level.color }]}>已達最高等級 👑</Text>
        )}
      </View>

      {/* All levels */}
      <Text style={styles.sectionHdr}>等級路線圖</Text>
      {LEVELS.map((lv: typeof LEVELS[0], i: number) => {
        const reached = points >= lv.min;
        return (
          <View key={i} style={[styles.lvRow, reached && { borderColor: lv.color + '44' }]}>
            <Text style={[styles.lvIcon, !reached && { opacity: 0.3 }]}>{lv.icon}</Text>
            <View style={styles.lvInfo}>
              <Text style={[styles.lvTitle, { color: reached ? lv.color : '#444' }]}>{lv.title}</Text>
              <Text style={styles.lvRange}>{lv.min} 點{lv.next < 99999 ? ` – ${lv.next} 點` : ' 以上'}</Text>
            </View>
            {reached && <Text style={[styles.lvDone, { color: lv.color }]}>✓</Text>}
          </View>
        );
      })}

      {/* Stats summary */}
      <Text style={styles.sectionHdr}>總覽</Text>
      <View style={styles.statsGrid}>
        {[
          { label: '總次數', value: sessions.length },
          { label: '總分鐘', value: sessions.reduce((s, x) => s + x.duration, 0) },
          { label: '總積分', value: points.toFixed(1) },
          { label: '今日次數', value: sessions.filter((s) => s.startTime.startsWith(todayStr())).length },
        ].map((item) => (
          <View key={item.label} style={styles.statCard}>
            <Text style={[styles.statNum, { color: level.color }]}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root:         { flex: 1, backgroundColor: '#0A0A14', paddingTop: 52 },
  topBar:       { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  topBtn:       { flex: 1, alignItems: 'center', paddingVertical: 12 },
  topBtnText:   { color: '#444', fontSize: 14, fontWeight: '600' },

  // Timer
  timerContainer: { alignItems: 'center', paddingBottom: 40 },
  levelBadge:     { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, marginTop: 14, marginBottom: 12 },
  levelBadgeText: { color: '#ccc', fontSize: 13, fontWeight: '600' },
  catGrid:        { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  catBtn:         { width: (width - 64) / 4, paddingVertical: 10, borderRadius: 14, alignItems: 'center', backgroundColor: '#111122', borderWidth: 1, borderColor: '#1E1E30' },
  catIcon:        { fontSize: 20 },
  catLabel:       { color: '#666', fontSize: 10, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  catDur:         { color: '#444', fontSize: 9, marginTop: 1 },
  catDesc:        { fontSize: 13, marginBottom: 2 },
  catPoints:      { color: '#555', fontSize: 12, marginBottom: 16 },
  circle:         { backgroundColor: '#111122', alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 28 },
  glowRing:       { position: 'absolute' },
  progressArc:    { position: 'absolute' },
  timerText:      { fontSize: 58, fontWeight: '700', letterSpacing: 2 },
  timerSub:       { fontSize: 13, marginTop: 4 },
  btnRow:         { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 24 },
  btnMain:        { paddingVertical: 16, paddingHorizontal: 52, borderRadius: 50, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  btnMainText:    { color: '#000', fontSize: 18, fontWeight: '800' },
  btnSec:         { paddingVertical: 16, paddingHorizontal: 24, borderRadius: 50, backgroundColor: '#1A1A2E' },
  btnSecText:     { color: '#666', fontSize: 15, fontWeight: '600' },
  todayRow:       { flexDirection: 'row', alignItems: 'center', gap: 16 },
  todayText:      { color: '#444', fontSize: 13 },
  rulesLink:      { fontSize: 13, fontWeight: '600' },

  // Modal
  modalOverlay:   { flex: 1, backgroundColor: '#000000BB', justifyContent: 'flex-end' },
  modalCard:      { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 12 },
  modalTitle:     { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  ruleRow:        { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ruleIcon:       { fontSize: 20, width: 28 },
  ruleLabel:      { color: '#aaa', fontSize: 14, flex: 1 },
  rulePoint:      { fontSize: 14, fontWeight: '700' },
  ruleNote:       { color: '#555', fontSize: 12, lineHeight: 20, marginTop: 8 },
  modalClose:     { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  modalCloseText: { color: '#000', fontWeight: '700', fontSize: 16 },

  // History
  histPad:       { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  emptyCenter:   { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyIcon:     { fontSize: 48 },
  emptyText:     { color: '#555', fontSize: 15, textAlign: 'center', lineHeight: 24 },
  dateGroup:     { marginBottom: 20 },
  dateHeader:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  dateLabel:     { color: '#888', fontSize: 13, fontWeight: '700' },
  datePts:       { color: '#555', fontSize: 12 },
  sessionRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#111122', borderRadius: 12, padding: 12, marginBottom: 6, borderLeftWidth: 3 },
  sessionTime:   { color: '#555', fontSize: 12, width: 40 },
  sessionIcon:   { fontSize: 18 },
  sessionInfo:   { flex: 1 },
  sessionLabel:  { fontSize: 14, fontWeight: '600' },
  sessionDur:    { color: '#555', fontSize: 11, marginTop: 1 },
  sessionPts:    { fontSize: 13, fontWeight: '700' },

  // Level
  levelCard:     { backgroundColor: '#111122', borderRadius: 20, borderWidth: 1, padding: 24, alignItems: 'center', gap: 8, marginBottom: 24 },
  levelIcon:     { fontSize: 52 },
  levelTitle:    { fontSize: 28, fontWeight: '800' },
  levelPts:      { color: '#888', fontSize: 14 },
  progressBg:    { width: '100%', height: 8, backgroundColor: '#1E1E30', borderRadius: 4, overflow: 'hidden' },
  progressFill:  { height: '100%', borderRadius: 4 },
  levelNext:     { color: '#555', fontSize: 13, marginTop: 4 },
  sectionHdr:    { color: '#555', fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 12, marginTop: 8 },
  lvRow:         { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111122', borderRadius: 14, borderWidth: 1, borderColor: '#1E1E30', padding: 14, marginBottom: 8, gap: 12 },
  lvIcon:        { fontSize: 24 },
  lvInfo:        { flex: 1 },
  lvTitle:       { fontSize: 16, fontWeight: '700' },
  lvRange:       { color: '#555', fontSize: 12, marginTop: 2 },
  lvDone:        { fontSize: 18, fontWeight: '700' },
  statsGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard:      { width: (width - 60) / 2, backgroundColor: '#111122', borderRadius: 16, padding: 18, alignItems: 'center' },
  statNum:       { fontSize: 28, fontWeight: '800' },
  statLabel:     { color: '#555', fontSize: 12, marginTop: 4 },
});
