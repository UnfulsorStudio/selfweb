/**
 * 首页模块：
 * - 展示交互式Hero区域（随鼠标移动渐变中心）
 * - 提供快速入口按钮
 */
import { router } from '../router.js';

export function renderHome() {
  const el = document.getElementById('app');
  el.innerHTML = `
    <section class="card pad hero" id="hero">
      <h1>欢迎来到HugoHu小站</h1>
      <p class="sub muted">前端SPA + 后端大模型代理，首页带交互效果。</p>
      <div class="actions">
        <button class="btn primary" id="goChat">开始与AI聊天</button>
        <button class="btn" id="goBlog">看看我的博客</button>
      </div>
    </section>
    <section class="card pad translucent" style="margin-top:16px">
      <h2>模块简介</h2>
      <ul>
        <li>个人信息：展示你的基本资料、技能与联系方式。</li>
        <li>个人博客：支持搜索与示例文章列表。</li>
        <li>AI聊天：与后端代理的大模型API进行对话。</li>
      </ul>
    </section>
  `;

  // 鼠标移动时更新Hero背景的渐变中心
  const hero = document.getElementById('hero');
  hero.addEventListener('pointermove', (e) => {
    const rect = hero.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 100;
    const my = ((e.clientY - rect.top) / rect.height) * 100;
    hero.style.setProperty('--mx', `${mx}%`);
    hero.style.setProperty('--my', `${my}%`);
  });

  // 快速入口
  document.getElementById('goChat')?.addEventListener('click', () => {
    location.hash = '#/chat';
  });
  document.getElementById('goBlog')?.addEventListener('click', () => {
    location.hash = '#/blog';
  });
}