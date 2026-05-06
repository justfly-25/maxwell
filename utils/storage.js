/**
 * 心情记录本地存储封装（wx.setStorageSync / wx.getStorageSync）
 * 数据结构：数组，每项为一条记录
 */

const STORAGE_KEY = 'mood_records';

/**
 * @typedef {Object} MoodRecord
 * @property {string} id        唯一 id
 * @property {string} date      日期 YYYY-MM-DD（用于展示与排序）
 * @property {number} timestamp 写入时间戳
 * @property {string} moodKey   心情键，如 happy / calm
 * @property {string} moodLabel  心情中文名
 * @property {string} note      一句话备注，可为空
 * @property {string} aiEncourage DeepSeek 生成的鼓励语，失败时为空字符串
 * @property {string[]} aiSuggestion 今日小建议列表，失败时为空数组
 */

/**
 * 读取全部记录（无数据时返回空数组）
 * @returns {MoodRecord[]}
 */
function getAllRecords() {
  try {
    const data = wx.getStorageSync(STORAGE_KEY);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn('[storage] getAllRecords failed', e);
    return [];
  }
}

/**
 * 追加一条记录并保存
 * @param {Omit<MoodRecord, 'id' | 'timestamp'> & { timestamp?: number }} payload
 * @returns {MoodRecord}
 */
function addRecord(payload) {
  const list = getAllRecords();
  const suggestions = Array.isArray(payload.aiSuggestion)
    ? payload.aiSuggestion.map((s) => String(s))
    : [];
  const record = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestamp: payload.timestamp != null ? payload.timestamp : Date.now(),
    date: payload.date,
    moodKey: payload.moodKey,
    moodLabel: payload.moodLabel,
    note: payload.note || '',
    aiEncourage:
      payload.aiEncourage != null && payload.aiEncourage !== undefined
        ? String(payload.aiEncourage)
        : '',
    aiSuggestion: suggestions,
  };
  list.push(record);
  wx.setStorageSync(STORAGE_KEY, list);
  return record;
}

module.exports = {
  STORAGE_KEY,
  getAllRecords,
  addRecord,
};
