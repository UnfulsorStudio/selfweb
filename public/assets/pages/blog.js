/**
 * 博客模块：
 * - 使用示例文章数据
 * - 支持搜索标题/摘要
 */
const posts = [
  { id: 1, title: '搭建个人站的思路', summary: '从需求到实现的总体规划与取舍。' },
  { id: 2, title: '前端模块化最佳实践', summary: '如何组织JS模块与样式，使维护更轻松。' },
  { id: 3, title: '连接大模型API的注意事项', summary: '鉴权、限流、错误处理与隐私合规。' },
];

export function renderBlog() {
  const el = document.getElementById('app');
  el.innerHTML = `
    <section class="card pad translucent">
      <h2>个人博客</h2>
      <div class="blog-search">
        <input id="q" class="input" placeholder="搜索标题或摘要..." />
        <button class="btn" id="clear">清空</button>
      </div>
      <div class="blog-list" id="list"></div>
    </section>
  `;

  const list = document.getElementById('list');
  const q = document.getElementById('q');
  const clear = document.getElementById('clear');

  const renderList = (items) => {
    list.innerHTML = items
      .map(
        (p) => `
        <article class="blog-item translucent">
          <h3>${p.title}</h3>
          <p class="muted">${p.summary}</p>
        </article>`
      )
      .join('');
  };

  const filter = () => {
    const term = (q.value || '').trim();
    if (!term) return renderList(posts);
    const lower = term.toLowerCase();
    const result = posts.filter(
      (p) => p.title.toLowerCase().includes(lower) || p.summary.toLowerCase().includes(lower)
    );
    renderList(result);
  };

  q.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    q.value = '';
    filter();
  });

  renderList(posts);
}