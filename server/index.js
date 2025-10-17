/**
 * 后端：Express 代理服务
 * - 提供静态站点服务（/public）
 * - /api/health 健康检查
 * - /api/chat 转发到大模型API（兼容OpenAI风格），并在未配置时返回Mock
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const { marked } = require('marked');
const fetch = require('node-fetch'); // 使用v2以兼容CommonJS
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_MODEL = process.env.LLM_DEFAULT_MODEL || 'gpt-4o-mini';
const BLOGS_DIR = path.join(__dirname, '..', 'blogs');

// 确保blogs目录存在
fs.ensureDirSync(BLOGS_DIR);

// 配置multer用于文件上传
const upload = multer({
  dest: 'temp/',
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/markdown' || file.originalname.endsWith('.md')) {
      cb(null, true);
    } else {
      cb(new Error('只支持Markdown文件上传'));
    }
  }
});

// 中间件
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// 静态文件服务
app.use(express.static(path.join(__dirname, '..', 'public')));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

// 博客API：获取文章列表
app.get('/api/blogs', async (req, res) => {
  try {
    const files = await fs.readdir(BLOGS_DIR);
    const mdFiles = files.filter(file => file.endsWith('.md') && file !== 'README.md');
    
    const blogs = await Promise.all(
      mdFiles.map(async (file) => {
        const filePath = path.join(BLOGS_DIR, file);
        const content = await fs.readFile(filePath, 'utf-8');
        
        // 解析Front Matter
        const frontMatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
        let metadata = {};
        
        if (frontMatterMatch) {
          const frontMatter = frontMatterMatch[1];
          frontMatter.split('\n').forEach(line => {
            const [key, ...valueParts] = line.split(':');
            if (key && valueParts.length) {
              const value = valueParts.join(':').trim().replace(/^["']|["']$/g, '');
              metadata[key.trim()] = value;
            }
          });
        }
        
        return {
          id: file.replace('.md', ''),
          filename: file,
          title: metadata.title || file.replace('.md', ''),
          date: metadata.date || '',
          summary: metadata.summary || '',
          tags: metadata.tags ? JSON.parse(metadata.tags.replace(/'/g, '"')) : []
        };
      })
    );
    
    // 按日期排序（最新的在前）
    blogs.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json(blogs);
  } catch (error) {
    console.error('获取博客列表失败:', error);
    res.status(500).json({ error: '获取博客列表失败' });
  }
});

// 博客API：获取单篇文章
app.get('/api/blogs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const filePath = path.join(BLOGS_DIR, `${id}.md`);
    
    if (!await fs.pathExists(filePath)) {
      return res.status(404).json({ error: '文章不存在' });
    }
    
    const content = await fs.readFile(filePath, 'utf-8');
    
    // 解析Front Matter和内容
    const frontMatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    let metadata = {};
    let markdownContent = content;
    
    if (frontMatterMatch) {
      const frontMatter = frontMatterMatch[1];
      markdownContent = frontMatterMatch[2];
      
      frontMatter.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split(':');
        if (key && valueParts.length) {
          const value = valueParts.join(':').trim().replace(/^["']|["']$/g, '');
          metadata[key.trim()] = value;
        }
      });
    }
    
    // 转换为HTML
    const htmlContent = marked(markdownContent);
    
    res.json({
      id,
      filename: `${id}.md`,
      title: metadata.title || id,
      date: metadata.date || '',
      summary: metadata.summary || '',
      tags: metadata.tags ? JSON.parse(metadata.tags.replace(/'/g, '"')) : [],
      content: markdownContent,
      html: htmlContent
    });
  } catch (error) {
    console.error('获取文章失败:', error);
    res.status(500).json({ error: '获取文章失败' });
  }
});

// 博客API：上传新文章
app.post('/api/blogs', upload.single('file'), async (req, res) => {
  try {
    const { title, content } = req.body;
    
    if (req.file) {
      // 文件上传
      const tempPath = req.file.path;
      const originalName = req.file.originalname;
      const targetPath = path.join(BLOGS_DIR, originalName);
      
      await fs.move(tempPath, targetPath);
      
      res.json({ 
        success: true, 
        message: '文件上传成功',
        filename: originalName
      });
    } else if (title && content) {
      // 直接创建文章
      const date = new Date().toISOString().split('T')[0];
      const filename = `${date}-${title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}.md`;
      const filePath = path.join(BLOGS_DIR, filename);
      
      await fs.writeFile(filePath, content, 'utf-8');
      
      res.json({ 
        success: true, 
        message: '文章创建成功',
        filename
      });
    } else {
      res.status(400).json({ error: '请提供文件或标题和内容' });
    }
  } catch (error) {
    console.error('上传文章失败:', error);
    res.status(500).json({ error: '上传文章失败' });
  }
});

// 博客API：删除文章
app.delete('/api/blogs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const filePath = path.join(BLOGS_DIR, `${id}.md`);
    
    if (!await fs.pathExists(filePath)) {
      return res.status(404).json({ error: '文章不存在' });
    }
    
    await fs.remove(filePath);
    
    res.json({ success: true, message: '文章删除成功' });
  } catch (error) {
    console.error('删除文章失败:', error);
    res.status(500).json({ error: '删除文章失败' });
  }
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