/**
 * DeepSeek 对话 API 封装（OpenAI 兼容格式）
 * 文档：https://api-docs.deepseek.com/zh-cn/
 *
 * 使用前请：
 * 1. 在微信公众平台 → 开发 → 开发管理 → 服务器域名，将 https://api.deepseek.com 加入 request 合法域名
 * 2. 配置 API Key（推荐在 app.js 的 globalData.deepseekApiKey；勿把密钥提交到公开仓库）
 */

const API_URL = 'https://api.deepseek.com/chat/completions';
const DEFAULT_MODEL = 'deepseek-chat';

/** 调试时可 setDeepseekApiKey('sk-...')，会优先于 globalData */
let _apiKeyOverride = '';

function setDeepseekApiKey(key) {
  _apiKeyOverride = key ? String(key).trim() : '';
}

function resolveApiKey() {
  if (_apiKeyOverride) return _apiKeyOverride;
  try {
    const app = getApp();
    if (app && app.globalData && app.globalData.deepseekApiKey) {
      return String(app.globalData.deepseekApiKey).trim();
    }
  } catch (e) {
    // getApp 在 App 未就绪时可能抛错，忽略
  }
  return '';
}

/**
 * 从模型返回文本中解析 JSON（兼容 ```json 包裹）
 * @param {string} raw
 * @returns {{ aiEncourage: string, aiSuggestion: string[] }}
 */
function parseMoodAiJson(raw) {
  let text = String(raw || '').trim();
  const fence = text.match(/^```(?:json)?\s*([\s\S]*?)```$/im);
  if (fence) text = fence[1].trim();

  const parsed = JSON.parse(text);
  const aiEncourage =
    typeof parsed.aiEncourage === 'string' ? parsed.aiEncourage.trim() : '';
  let list = parsed.aiSuggestion;
  if (typeof list === 'string') {
    list = list
      .split(/\n|；|;|。/)
      .map((s) => s.replace(/^\d+[.)、]\s*/, '').trim())
      .filter(Boolean);
  }
  if (!Array.isArray(list)) list = [];
  const aiSuggestion = list
    .map((s) => (typeof s === 'string' ? s.trim() : String(s)))
    .filter(Boolean)
    .slice(0, 5);

  return { aiEncourage, aiSuggestion };
}

/**
 * 根据心情与用户输入，生成鼓励语 + 今日小建议
 * @param {{ moodKey: string, moodLabel: string, note: string }} payload
 * @param {{ model?: string, timeout?: number }} [options]
 * @returns {Promise<{ aiEncourage: string, aiSuggestion: string[] }>}
 */
function generateMoodSupport(payload, options) {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('未配置 DeepSeek API Key（globalData.deepseekApiKey 或 setDeepseekApiKey）'));
  }

  const model = (options && options.model) || DEFAULT_MODEL;
  const timeout = (options && options.timeout) || 60000;
  const { moodKey, moodLabel, note } = payload;
  const noteText = note && String(note).trim() ? String(note).trim() : '（用户未填写）';

  const userPrompt = [
    `用户选择的心情：${moodLabel}（内部键：${moodKey}）`,
    `用户写下的一句话：${noteText}`,
    '',
    '请根据以上信息，严格只输出一个 JSON 对象（不要 markdown 代码围栏、不要前后解释文字），格式如下：',
    '{"aiEncourage":"这里写一句温暖、口语化的鼓励，长度控制在20到40个汉字以内","aiSuggestion":["实用建议一","实用建议二","实用建议三"]}',
    '要求：',
    '- aiEncourage：一句鼓励，20-40 字。',
    '- aiSuggestion：数组，包含 2 到 3 条简短、可执行的「今日小建议」（每条不超过 40 字）。',
  ].join('\n');

  return new Promise((resolve, reject) => {
    wx.request({
      url: API_URL,
      method: 'POST',
      timeout,
      header: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      data: {
        model,
        messages: [
          {
            role: 'system',
            content:
              '你是温柔、专业的心理陪伴助手。你必须只输出合法 JSON 对象，键名固定为 aiEncourage（字符串）和 aiSuggestion（字符串数组），不要使用其它键名。',
          },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
      },
      success(res) {
        if (res.statusCode !== 200) {
          const msg =
            (res.data && (res.data.error && res.data.error.message)) ||
            `HTTP ${res.statusCode}`;
          reject(new Error(msg));
          return;
        }
        const choice = res.data && res.data.choices && res.data.choices[0];
        const rawContent = choice && choice.message && choice.message.content;
        if (!rawContent) {
          reject(new Error('接口未返回内容'));
          return;
        }
        try {
          const out = parseMoodAiJson(rawContent);
          if (!out.aiEncourage && (!out.aiSuggestion || !out.aiSuggestion.length)) {
            reject(new Error('解析结果为空'));
            return;
          }
          resolve(out);
        } catch (e) {
          reject(new Error('解析 JSON 失败：' + (e.message || String(e))));
        }
      },
      fail(err) {
        reject(err && err.errMsg ? new Error(err.errMsg) : new Error('网络请求失败'));
      },
    });
  });
}

module.exports = {
  API_URL,
  DEFAULT_MODEL,
  setDeepseekApiKey,
  generateMoodSupport,
};
