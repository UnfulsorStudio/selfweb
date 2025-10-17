/**
 * 聊天模块：
 * - 消息UI与输入框
 * - 通过后端 /api/chat 代理调用大模型
 * - 将最近会话保存在 localStorage
 */
import { chat as chatAPI } from '../api.js';

const STORE_KEY = 'selfweb_chat_history';

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch { return []; }
}
function saveHistory(items) {
  localStorage.setItem(STORE_KEY, JSON.stringify(items.slice(-50))); // 最多保留50条
}

export function renderChat() {
  const el = document.getElementById('app');
  el.innerHTML = `
    <section class="card pad translucent" style="height: 580px;">
      <h2>AI聊天</h2>
      <p class="muted">提示：未配置环境变量时将返回Mock示例回复。</p>
      <div class="chat-wrap">
        <div class="messages translucent" id="messages"></div>
        <div class="composer">
          <input id="msg" class="input" placeholder="输入你的问题..." autocomplete="off" aria-label="输入消息" />
          <button class="btn primary" id="send" type="button" aria-label="发送消息">发送</button>
        </div>
        <div class="typing" id="typing" style="display:none">AI正在思考...</div>
      </div>
    </section>
  `;

  const messagesEl = document.getElementById('messages');
  const inputEl = document.getElementById('msg');
  const sendEl = document.getElementById('send');
  const typingEl = document.getElementById('typing');

  let history = loadHistory();
  renderMessages(history);

  // 初始聚焦输入框，方便直接输入
  inputEl.focus();

  sendEl.addEventListener('click', send);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send();
  });

  async function send() {
    const text = (inputEl.value || '').trim();
    if (!text) return;
    // 发送期间禁用按钮，避免重复触发
    sendEl.disabled = true;
    history.push({ role: 'user', content: text });
    renderMessages(history);
    inputEl.value = '';
    typing(true);

    try {
      const resp = await chatAPI(history);
      const content = resp?.choices?.[0]?.message?.content || '[无回复]';
      history.push({ role: 'assistant', content });
      saveHistory(history);
      renderMessages(history);
    } catch (err) {
      history.push({ role: 'assistant', content: `调用失败：${String(err)}` });
      renderMessages(history);
    } finally {
      typing(false);
      sendEl.disabled = false;
    }
  }

  function typing(show) { typingEl.style.display = show ? 'block' : 'none'; }

  function renderMessages(items) {
    messagesEl.innerHTML = items
      .map((m) => `<div class="msg"><span class="role">${m.role === 'user' ? '你' : 'AI'}</span>${escapeHTML(m.content)}</div>`) 
      .join('');
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function escapeHTML(str) {
    return str.replace(/[&<>"]+/g, (s) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
    })[s]);
  }
}