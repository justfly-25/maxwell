/**
 * 首页：展示今日日期、六种心情；点击后弹窗输入一句话 → 调用 DeepSeek → 写入本地存储
 */
const { addRecord } = require('../../utils/storage.js');
const { setDeepseekApiKey, generateMoodSupport } = require('../../utils/ai.js');

/** 至少 6 种心情：开心、平静、难过、生气、疲惫、兴奋 */
const MOODS = [
  { key: 'happy', label: '开心', emoji: '😊' },
  { key: 'calm', label: '平静', emoji: '😌' },
  { key: 'sad', label: '难过', emoji: '😢' },
  { key: 'angry', label: '生气', emoji: '😠' },
  { key: 'tired', label: '疲惫', emoji: '😫' },
  { key: 'excited', label: '兴奋', emoji: '🤩' },
];

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

/** 返回本地日历 YYYY-MM-DD */
function getTodayYMD() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** 中文星期 */
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

Page({
  data: {
    moods: MOODS,
    dateDisplay: '',
    weekdayText: '',
    selectedKey: '',
  },

  onLoad() {
    setDeepseekApiKey(getApp().globalData.deepseekApiKey);
    this.refreshDate();
  },

  onShow() {
    setDeepseekApiKey(getApp().globalData.deepseekApiKey);
    this.refreshDate();
    this.setData({ selectedKey: '' });
  },

  refreshDate() {
    const d = new Date();
    const ymd = getTodayYMD();
    this._todayYMD = ymd;
    const display = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    this.setData({
      dateDisplay: display,
      weekdayText: WEEKDAYS[d.getDay()],
    });
  },

  /**
   * 点击心情卡片：弹窗输入 → AI 生成鼓励与建议 → 保存（AI 失败仍保存，字段为空）
   */
  onMoodTap(e) {
    const { key, label, emoji } = e.currentTarget.dataset;
    if (!key) return;

    this.setData({ selectedKey: key });

    wx.showModal({
      title: `${emoji} ${label}`,
      content: '',
      editable: true,
      placeholderText: '记录一句话（可选）',
      confirmText: '保存',
      cancelText: '取消',
      success: (res) => {
        if (!res.confirm) {
          this.setData({ selectedKey: '' });
          return;
        }
        const note = (res.content != null ? String(res.content) : '').trim();
        const date = this._todayYMD || getTodayYMD();

        wx.showLoading({ title: '生成建议中…', mask: true });

        generateMoodSupport({ moodKey: key, moodLabel: label, note })
          .then((ai) => {
            try {
              addRecord({
                date,
                moodKey: key,
                moodLabel: label,
                note,
                aiEncourage: ai.aiEncourage || '',
                aiSuggestion: Array.isArray(ai.aiSuggestion) ? ai.aiSuggestion : [],
              });
              wx.showToast({
                title: '已记录',
                icon: 'success',
                duration: 1800,
              });
            } catch (err) {
              console.error(err);
              wx.showToast({ title: '保存失败', icon: 'none' });
            }
          })
          .catch((err) => {
            console.warn('[AI]', err);
            try {
              addRecord({
                date,
                moodKey: key,
                moodLabel: label,
                note,
                aiEncourage: '',
                aiSuggestion: [],
              });
              wx.showToast({
                title: 'AI 建议生成失败，但已保存心情',
                icon: 'none',
                duration: 2800,
              });
            } catch (saveErr) {
              console.error(saveErr);
              wx.showToast({ title: '保存失败', icon: 'none' });
            }
          })
          .then(() => {
            wx.hideLoading();
            this.setData({ selectedKey: '' });
          });
      },
      fail: () => {
        this.setData({ selectedKey: '' });
      },
    });
  },
});
