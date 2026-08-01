// Cloudflare Pages Function：LLM API 代理
// 解决浏览器跨域（CORS）限制——服务端转发到 DeepSeek / OpenAI 兼容 API
//
// API Key / Endpoint / Model 通过 Cloudflare 环境变量注入：
//   - API_KEY      （必填）你的 API Key
//   - API_ENDPOINT （可选，默认 https://api.deepseek.com）
//   - API_MODEL    （可选，默认 deepseek-v4-flash）

export async function onRequest(context) {
  const { request, env } = context;

  // 只允许 POST
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // 从环境变量读取配置
  const API_ENDPOINT = env.API_ENDPOINT || 'https://api.deepseek.com';
  const API_KEY = env.API_KEY;
  const API_MODEL = env.API_MODEL || 'deepseek-v4-flash';

  // Key 未配置则拒绝对外转发
  if (!API_KEY) {
    return new Response(
      JSON.stringify({ error: 'API Key 未配置，请在 Cloudflare Pages 设置环境变量 API_KEY' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      }
    );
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
