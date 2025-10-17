/**
 * 后端：Express 代理服务
 * - 提供静态站点服务（/public）
 * - /api/health 健康检查
 * - /api/chat 转发到大模型API（兼容OpenAI风格），并在未配置时返回Mock
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch'); // 使用v2以兼容CommonJS
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_MODEL = process.env.LLM_DEFAULT_MODEL || 'gpt-4o-mini';

// 中间件
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// 静态文件服务
app.use(express.static(path.join(__dirname, '..', 'public')));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

// 聊天代理：转发到LLM API（OpenAI兼容），未配置返回Mock
app.post('/api/chat', async (req, res) => {
  const { messages, model, temperature } = req.body || {};
  const apiUrl = process.env.LLM_API_URL;
  const apiKey = process.env.LLM_API_KEY;

  try {
    if (!apiUrl || !apiKey) {
      const userMsg = messages?.[messages.length - 1]?.content || '';
      return res.json({
        id: `mock-${Date.now()}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: model || 'mock-model',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: `（Mock）你说：“${userMsg}”，这是来自本地模拟回复。` },
            finish_reason: 'stop',
          },
        ],
      });
    }

    // 统一转发为OpenAI Chat Completions风格
    const payload = {
      model: model || DEFAULT_MODEL,
      messages,
      temperature: typeof temperature === 'number' ? temperature : 0.7,
    };

    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      return res.status(upstream.status).json({ error: 'Upstream error', details: text });
    }

    const data = await upstream.json();
    res.json(data);
  } catch (err) {
    console.error('Chat proxy error:', err);
    res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});