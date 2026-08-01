// d:\编程\朋友圈模拟器\src\services\llm.js
// LLM API 服务层：通过 Cloudflare Function 代理转发到 LLM API（解决浏览器 CORS 限制）
// API 鉴权由 Cloudflare Function 服务端处理，前端不持有 Key

/**
 * 调用 LLM API（通过 Cloudflare Pages Function 代理 /api/llm）
 * @param {string} systemPrompt - 系统提示词
 * @param {string} userPrompt - 用户输入
 * @param {Object} settings - 配置对象
 * @returns {Promise<string>} 模型回复文本
 */
export async function callLLM(systemPrompt, userPrompt, settings) {
  let response;
  try {
    // 请求同域代理，避免浏览器 CORS 拦截
    response = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.9,
        max_tokens: 100
      })
    });
  } catch (err) {
    throw new Error(`网络错误：${err.message}`);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    let msg = '';
    try {
      const parsed = JSON.parse(text);
      msg = parsed.error || text;
    } catch {
      msg = text;
    }
    throw new Error(`HTTP ${response.status}: ${msg.slice(0, 200)}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('响应格式异常：未找到 message.content');
  }
  return content.trim();
}

/**
 * 测试 API 连接是否可用
 * @param {Object} settings - 配置对象
 * @returns {Promise<{success: boolean, message: string}>}
 */
export async function testConnection(settings) {
  try {
    await callLLM('你是一个测试助手。', '请回复"OK"两个字。', settings);
    return { success: true, message: '连接成功' };
  } catch (err) {
    const msg = err.message || '';
    let friendly = msg;

    if (msg.includes('HTTP 401')) {
      friendly = '认证失败：API Key 无效';
    } else if (msg.includes('HTTP 429')) {
      friendly = '请求过于频繁：请稍后再试';
    } else if (msg.startsWith('网络错误')) {
      friendly = '网络错误：无法连接到 API';
    } else if (msg.startsWith('HTTP 500')) {
      friendly = '服务端错误：请检查 Cloudflare 环境变量 API_KEY 是否已设置';
    } else if (msg.startsWith('HTTP')) {
      friendly = `请求失败：${msg.split(':')[0]}`;
    }

    return { success: false, message: friendly };
  }
}

/**
 * 检查 API 是否已配置（前端仅做界面控制，实际鉴权由 Cloudflare Function 处理）
 * @param {Object} settings - 配置对象
 * @returns {boolean}
 */
export function isApiConfigured(settings) {
  return Boolean(settings?.apiEndpoint);
}
