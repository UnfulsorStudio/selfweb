/**
 * 个人信息模块：
 * - 展示基本资料（可自行替换）
 */
export function renderInfo() {
  const el = document.getElementById('app');
  el.innerHTML = `
    <section class="card pad translucent">
      <h2>个人信息</h2>
      <ul>
        <li>HugoHu</li>
        <li>现役信竞选手,业余游戏开发者</li>
        <li>技能：JavaScript、Node.js、Express、React/Vue、AI应用</li>
        <li>邮箱：3496795626@qq.com</li>
        <li>Github：<a href="https://github.com/your" target="_blank">github.com/your</a></li>
      </ul>
    </section>
  `;
}