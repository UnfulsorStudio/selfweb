/**
 * API层：封装与后端交互
 * - chat(messages) 调用 /api/chat
 */
export async function chat(messages, options = {}) {
  const body = { messages };
  if (options.model) body.model = options.model; // 不指定时由后端默认模型决定
  if (options.temperature !== undefined) body.temperature = options.temperature;

  const resp = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!resp.ok) throw new Error(`Chat API error: ${resp.status}`);
  return resp.json();
}