// Cloudflare Pages Function：LLM API 代理
// 解决浏览器跨域（CORS）限制——服务端转发到 DeepSeek / OpenAI 兼容 API

// ============================================
// 上线前修改此处 —— 与 src/config.js 保持一致
// ============================================
const API_ENDPOINT = 'https://api.deepseek.com';
const API_KEY = 'sk-2a084f17b74a4ac1831b4ae405e7f373';
const API_MODEL = 'deepseek-v4-flash';

export async function onRequest(context) {
  const { request } = context;

  // 只允许 POST
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const body = await request.json();

    // 转发到目标 API
    const apiUrl = `${API_ENDPOINT.replace(/\/$/, '')}/chat/completions`;
    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: API_MODEL,
        messages: body.messages,
        temperature: body.temperature ?? 0.9,
        max_tokens: body.max_tokens ?? 100,
        stream: false
      })
    });

    // 透传响应
    const data = await apiResponse.text();
    return new Response(data, {
      status: apiResponse.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    );
  }
}
