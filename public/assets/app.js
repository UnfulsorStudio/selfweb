/**
 * 应用入口：
 * - 注册路由与页面模块
 * - 初始化导航高亮与默认页面渲染
 */
import { router } from './router.js';
import { renderHome } from './pages/home.js';
import { renderInfo } from './pages/info.js';
import { renderBlog } from './pages/blog.js';
import { renderChat } from './pages/chat.js';
import './bgfx.js';

// 路由注册
router.register('/', renderHome);
router.register('/home', renderHome);
router.register('/info', renderInfo);
router.register('/blog', renderBlog);
router.register('/chat', renderChat);

// 启动路由
router.start();

// 导航链接行为（可选：阻止默认并统一管理）
document.querySelectorAll('[data-link]').forEach((a) => {
  a.addEventListener('click', (e) => {
    // 使用hash路由时通常无需阻止默认，这里保留空钩子以便扩展
  });
});