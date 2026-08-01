// ============================================
// RoastRing 配置（开源安全：不含 Key）
// API Key 通过 Cloudflare 环境变量注入，不进入 Git
// ============================================

export const API_CONFIG = {
  // 你的 LLM API 地址（OpenAI 兼容协议即可）
  endpoint: 'https://api.deepseek.com',

  // 模型名称
  model: 'deepseek-v4-flash'
};
