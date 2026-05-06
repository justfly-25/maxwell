/**
 * 历史记录页：读取本地存储，按日期倒序展示；展示 AI 鼓励与建议（旧数据可能无此字段）
 */
const { getAllRecords } = require('../../utils/storage.js');

/** 与首页心情 key 一致，用于展示表情（存储里没有存 emoji） */
const MOOD_EMOJI = {
  happy: '😊',
  calm: '😌',
  sad: '😢',
  angry: '😠',
  tired: '😫',
  excited: '🤩',
};

/** 按日期倒序；同一天内按写入时间倒序 */
function sortRecordsDesc(records) {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) {
      return String(b.date).localeCompare(String(a.date));
    }
    return (b.timestamp || 0) - (a.timestamp || 0);
  });
}

/** YYYY-MM-DD → 中文日期展示 */
function formatDateDisplay(ymd) {
  const parts = String(ymd).split('-');
  if (parts.length !== 3) return ymd;
  const y = parts[0];
  const m = Number(parts[1]);
  const day = Number(parts[2]);
  return `${y}年${m}月${day}日`;
}

/** 规范化 AI 建议数组 */
function normalizeSuggestions(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\n|；|;/)
      .map((s) => s.replace(/^\d+[.)、]\s*/, '').trim())
      .filter(Boolean);
  }
  return [];
}

Page({
  data: {
    list: [],
    isEmpty: true,
  },

  onShow() {
    this.loadRecords();
  },

  loadRecords() {
    const raw = getAllRecords();
    const sorted = sortRecordsDesc(raw);
    const list = sorted.map((r) => {
      const aiEncourage = r.aiEncourage != null ? String(r.aiEncourage).trim() : '';
      const aiSuggestion = normalizeSuggestions(r.aiSuggestion);
      const hasAiEncourage = !!aiEncourage;
      const hasAiSuggestion = aiSuggestion.length > 0;
      return {
        ...r,
        emoji: MOOD_EMOJI[r.moodKey] || '💭',
        dateDisplay: formatDateDisplay(r.date),
        aiEncourage,
        aiSuggestion,
        hasAiEncourage,
        hasAiSuggestion,
      };
    });
    this.setData({
      list,
      isEmpty: list.length === 0,
    });
  },
});
