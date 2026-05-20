export const CATEGORIES = {
  deep: {
    label: '深度專注', duration: 50, points: 2,
    color: '#E040FB', bgColor: '#1A0028',
    icon: '🎯', desc: '高強度，不中斷，適合最重要的工作',
  },
  focus: {
    label: '一般專注', duration: 25, points: 1,
    color: '#C77DFF', bgColor: '#160A2E',
    icon: '✅', desc: '標準番茄鐘，最經典的節奏',
  },
  sprint: {
    label: '快速衝刺', duration: 15, points: 0.5,
    color: '#FF6B6B', bgColor: '#2A0A0A',
    icon: '⚡', desc: '快速清掉小任務或回覆訊息',
  },
  study: {
    label: '學習閱讀', duration: 30, points: 1,
    color: '#00F5FF', bgColor: '#001A20',
    icon: '📖', desc: '放慢節奏，吸收知識',
  },
  meditation: {
    label: '冥想', duration: 10, points: 0.5,
    color: '#51CF66', bgColor: '#041A06',
    icon: '🧘', desc: '清空大腦，恢復專注力',
  },
  exercise: {
    label: '運動', duration: 20, points: 1,
    color: '#FF9F1C', bgColor: '#1A0C00',
    icon: '💪', desc: '活動身體，精力提升',
  },
  shortBreak: {
    label: '短休息', duration: 5, points: 0,
    color: '#888888', bgColor: '#111118',
    icon: '☕', desc: '喝水、伸展，4 個番茄後使用',
  },
  longBreak: {
    label: '長休息', duration: 15, points: 0,
    color: '#555566', bgColor: '#0D0D14',
    icon: '🌙', desc: '好好充電，每完成 4 個深度番茄使用',
  },
} as const;

export type CategoryKey = keyof typeof CATEGORIES;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];

// 規則說明
export const POINT_RULES = [
  { icon: '🎯', label: '深度專注 (50分鐘)', points: 2 },
  { icon: '✅', label: '一般專注 (25分鐘)', points: 1 },
  { icon: '📖', label: '學習閱讀 (30分鐘)', points: 1 },
  { icon: '💪', label: '運動 (20分鐘)',     points: 1 },
  { icon: '⚡', label: '快速衝刺 (15分鐘)', points: 0.5 },
  { icon: '🧘', label: '冥想 (10分鐘)',     points: 0.5 },
  { icon: '☕', label: '短休息',            points: 0 },
  { icon: '🌙', label: '長休息',            points: 0 },
];

export const LEVELS = [
  { min: 0,    title: '新芽',   icon: '🌱', color: '#51CF66', next: 25 },
  { min: 25,   title: '燃燒',   icon: '🔥', color: '#FF6B6B', next: 100 },
  { min: 100,  title: '閃電',   icon: '⚡', color: '#FFD43B', next: 300 },
  { min: 300,  title: '鑽石',   icon: '💎', color: '#00F5FF', next: 1000 },
  { min: 1000, title: '王者',   icon: '👑', color: '#E040FB', next: 99999 },
];

export const MILESTONES = [10, 25, 50, 100, 200, 300, 500, 1000];

export function getLevel(points: number) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (points >= LEVELS[i].min) return { ...LEVELS[i], index: i };
  }
  return { ...LEVELS[0], index: 0 };
}

export function isMilestone(points: number) {
  return MILESTONES.includes(Math.floor(points));
}
