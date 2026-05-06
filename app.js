// 小程序入口
App({
  globalData: {
    /** DeepSeek API Key；默认留空，在 onLaunch 注释中说明如何填写 */
    deepseekApiKey: 'sk-2fadfd637fe247cbb60d2792e6028f62',
  },

  onLaunch() {
    /*
     * 如何设置 DeepSeek API Key：
     * 1. 打开本文件 app.js，在 globalData 里把 deepseekApiKey 从 '' 改为 'sk-你的密钥'（仅本地调试）。
     * 2. 保存后重新编译；首页 onShow 会通过 setDeepseekApiKey(getApp().globalData.deepseekApiKey) 同步到 utils/ai.js。
     * 3. 不要把含真实密钥的代码 push 到公开仓库；上线请用云函数或自有后端代理 DeepSeek，前端不存密钥。
     */
  },
});
