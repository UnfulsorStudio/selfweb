/**
 * 博客模块：
 * - 从API获取真实文章数据
 * - 支持搜索标题/摘要
 * - 支持Markdown渲染和数学公式
 * - 支持文章上传和管理
 */

let currentBlog = null;
let allBlogs = [];

export function renderBlog() {
  const el = document.getElementById('app');
  el.innerHTML = `
    <section class="card pad translucent">
      <div class="blog-header">
        <h2>个人博客</h2>
        <div class="blog-actions">
          <button class="btn primary" id="newBlog">写文章</button>
          <button class="btn" id="uploadBlog">上传MD</button>
        </div>
      </div>
      
      <div class="blog-search">
        <input id="q" class="input" placeholder="搜索标题或摘要..." />
        <button class="btn" id="clear">清空</button>
      </div>
      
      <div class="blog-content">
        <div class="blog-list" id="list"></div>
        <div class="blog-detail" id="detail" style="display: none;"></div>
        <div class="blog-editor" id="editor" style="display: none;"></div>
        <div class="blog-upload" id="upload" style="display: none;"></div>
      </div>
    </section>
  `;

  // 获取DOM元素
  const list = document.getElementById('list');
  const detail = document.getElementById('detail');
  const editor = document.getElementById('editor');
  const upload = document.getElementById('upload');
  const q = document.getElementById('q');
  const clear = document.getElementById('clear');
  const newBlog = document.getElementById('newBlog');
  const uploadBlog = document.getElementById('uploadBlog');

  // 渲染文章列表
  function renderList(posts) {
    if (!posts || posts.length === 0) {
      list.innerHTML = '<p class="empty-state">暂无文章</p>';
      return;
    }

    list.innerHTML = posts.map(post => `
      <article class="blog-item" data-id="${post.id}">
        <h3 class="blog-title">${post.title}</h3>
        <div class="blog-meta">
          <span class="blog-date">${post.date}</span>
          ${post.tags ? `<div class="blog-tags">${post.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>` : ''}
        </div>
        <p class="blog-summary">${post.summary || '暂无摘要'}</p>
        <div class="blog-actions">
          <button class="btn small" onclick="viewBlog('${post.id}')">阅读</button>
          <button class="btn small secondary" onclick="editBlog('${post.id}')">编辑</button>
          <button class="btn small danger" onclick="deleteBlog('${post.id}')">删除</button>
        </div>
      </article>
    `).join('');
  }

  // 搜索过滤
  function filter() {
    const query = q.value.toLowerCase();
    if (!query) {
      renderList(allBlogs);
      return;
    }

    const filtered = allBlogs.filter(post => 
      post.title.toLowerCase().includes(query) || 
      (post.summary && post.summary.toLowerCase().includes(query))
    );
    renderList(filtered);
  }

  // 事件监听
  q.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    q.value = '';
    renderList(allBlogs);
  });

  newBlog.addEventListener('click', () => showEditorView());
  uploadBlog.addEventListener('click', () => showUploadView());

  // 显示文章详情
  window.viewBlog = async function(id) {
    try {
      const response = await fetch(`/api/blogs/${id}`);
      if (!response.ok) throw new Error('获取文章失败');
      
      const blog = await response.json();
      currentBlog = blog;

      detail.innerHTML = `
        <div class="blog-detail-header">
          <button class="btn" onclick="showList()">← 返回列表</button>
          <div class="blog-detail-actions">
            <button class="btn secondary" onclick="editBlog('${blog.id}')">编辑</button>
            <button class="btn danger" onclick="deleteBlog('${blog.id}')">删除</button>
          </div>
        </div>
        <article class="blog-detail-content">
          <h1>${blog.title}</h1>
          <div class="blog-meta">
            <span class="blog-date">${blog.date}</span>
            ${blog.tags ? `<div class="blog-tags">${blog.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>` : ''}
          </div>
          <div class="markdown-content" id="blogContent"></div>
        </article>
      `;

      // 渲染Markdown内容
      const contentEl = document.getElementById('blogContent');
      if (window.markdownRenderer) {
        await window.markdownRenderer.render(blog.content, contentEl);
      } else {
        contentEl.innerHTML = blog.html || blog.content;
      }

      showDetail();
    } catch (error) {
      console.error('Error loading blog:', error);
      alert('加载文章失败: ' + error.message);
    }
  };

  // 显示编辑器
  window.editBlog = async function(id) {
    try {
      const response = await fetch(`/api/blogs/${id}`);
      if (!response.ok) throw new Error('获取文章失败');
      
      const blog = await response.json();
      currentBlog = blog;
      showEditorView(blog);
    } catch (error) {
      console.error('Error loading blog for edit:', error);
      alert('加载文章失败: ' + error.message);
    }
  };

  // 删除文章
  window.deleteBlog = async function(id) {
    if (!confirm('确定要删除这篇文章吗？')) return;

    try {
      const response = await fetch(`/api/blogs/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('删除失败');
      
      alert('文章已删除');
      loadBlogs();
      showList();
    } catch (error) {
      console.error('Error deleting blog:', error);
      alert('删除失败: ' + error.message);
    }
  };

  // 显示编辑器界面
  function showEditorView(blog = null) {
    const isEdit = !!blog;
    
    editor.innerHTML = `
      <div class="blog-editor-header">
        <button class="btn" onclick="showList()">← 返回列表</button>
        <h3>${isEdit ? '编辑文章' : '写新文章'}</h3>
      </div>
      
      <div class="blog-editor-content">
        <div class="editor-form">
          <input type="text" id="blogTitle" class="input" placeholder="文章标题" value="${blog?.title || ''}" />
          <input type="text" id="blogSummary" class="input" placeholder="文章摘要" value="${blog?.summary || ''}" />
          <input type="text" id="blogTags" class="input" placeholder="标签（用逗号分隔）" value="${blog?.tags?.join(', ') || ''}" />
          
          <div class="editor-tabs">
            <button class="tab-btn active" data-tab="write">编辑</button>
            <button class="tab-btn" data-tab="preview">预览</button>
          </div>
          
          <div class="editor-panels">
            <textarea id="blogContent" class="editor-textarea" placeholder="在这里写Markdown内容...">${blog?.content || ''}</textarea>
            <div id="blogPreview" class="editor-preview" style="display: none;"></div>
          </div>
          
          <div class="editor-actions">
            <button class="btn primary" id="saveBlog">${isEdit ? '更新文章' : '发布文章'}</button>
            <button class="btn" onclick="showList()">取消</button>
          </div>
        </div>
      </div>
    `;

    // 标签页切换
    const tabBtns = editor.querySelectorAll('.tab-btn');
    const textarea = document.getElementById('blogContent');
    const preview = document.getElementById('blogPreview');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (btn.dataset.tab === 'write') {
          textarea.style.display = 'block';
          preview.style.display = 'none';
        } else {
          textarea.style.display = 'none';
          preview.style.display = 'block';
          
          // 渲染预览
          if (window.markdownRenderer) {
            await window.markdownRenderer.render(textarea.value, preview);
          } else {
            preview.innerHTML = '<p>Markdown渲染器未加载</p>';
          }
        }
      });
    });

    // 保存文章
    document.getElementById('saveBlog').addEventListener('click', async () => {
      const title = document.getElementById('blogTitle').value.trim();
      const summary = document.getElementById('blogSummary').value.trim();
      const tags = document.getElementById('blogTags').value.trim();
      const content = document.getElementById('blogContent').value.trim();

      if (!title || !content) {
        alert('请填写标题和内容');
        return;
      }

      const blogData = {
        title,
        summary,
        tags: tags ? tags.split(',').map(t => t.trim()).filter(t => t) : [],
        content
      };

      try {
        const url = isEdit ? `/api/blogs/${blog.id}` : '/api/blogs';
        const method = isEdit ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(blogData)
        });

        if (!response.ok) throw new Error('保存失败');
        
        alert(isEdit ? '文章已更新' : '文章已发布');
        loadBlogs();
        showList();
      } catch (error) {
        console.error('Error saving blog:', error);
        alert('保存失败: ' + error.message);
      }
    });

    showEditor();
  }

  // 显示上传界面
  function showUploadView() {
    upload.innerHTML = `
      <div class="blog-upload-header">
        <button class="btn" onclick="showList()">← 返回列表</button>
        <h3>上传Markdown文件</h3>
      </div>
      
      <div class="blog-upload-content">
        <div class="upload-area" id="uploadArea">
          <div class="upload-icon">📄</div>
          <p>拖拽Markdown文件到这里，或点击选择文件</p>
          <input type="file" id="fileInput" accept=".md,.markdown" style="display: none;" />
          <button class="btn primary" onclick="document.getElementById('fileInput').click()">选择文件</button>
        </div>
        
        <div class="upload-info">
          <h4>文件格式要求：</h4>
          <ul>
            <li>支持 .md 和 .markdown 文件</li>
            <li>建议文件名格式：YYYY-MM-DD-title.md</li>
            <li>支持YAML前置元数据（title, date, summary, tags）</li>
            <li>支持KaTeX数学公式和代码高亮</li>
          </ul>
        </div>
      </div>
    `;

    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    // 拖拽上传
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFileUpload(files[0]);
      }
    });

    // 文件选择上传
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFileUpload(e.target.files[0]);
      }
    });

    showUpload();
  }

  // 处理文件上传
  async function handleFileUpload(file) {
    if (!file.name.match(/\.(md|markdown)$/i)) {
      alert('请选择Markdown文件（.md或.markdown）');
      return;
    }

    const formData = new FormData();
    formData.append('markdown', file);

    try {
      const response = await fetch('/api/blogs', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('上传失败');
      
      alert('文件上传成功');
      loadBlogs();
      showList();
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('上传失败: ' + error.message);
    }
  }

  // 视图切换函数
  window.showList = function() {
    list.style.display = 'block';
    detail.style.display = 'none';
    editor.style.display = 'none';
    upload.style.display = 'none';
  };

  function showDetail() {
    list.style.display = 'none';
    detail.style.display = 'block';
    editor.style.display = 'none';
    upload.style.display = 'none';
  }

  function showEditor() {
    list.style.display = 'none';
    detail.style.display = 'none';
    editor.style.display = 'block';
    upload.style.display = 'none';
  }

  function showUpload() {
    list.style.display = 'none';
    detail.style.display = 'none';
    editor.style.display = 'none';
    upload.style.display = 'block';
  }

  // 加载博客数据
  async function loadBlogs() {
    try {
      const response = await fetch('/api/blogs');
      if (!response.ok) throw new Error('获取文章列表失败');
      
      allBlogs = await response.json();
      renderList(allBlogs);
    } catch (error) {
      console.error('Error loading blogs:', error);
      list.innerHTML = '<p class="error">加载文章失败，请检查服务器连接</p>';
    }
  }

  // 初始化
  loadBlogs();
}