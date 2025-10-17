/**
 * 路由模块（Hash Router）：
 * - 注册路径与渲染函数
 * - 监听hash变化并渲染页面
 */
export const router = (() => {
  const routes = new Map();

  function normalize(hash) {
    const raw = (hash || window.location.hash || '#/').replace('#', '');
    return raw === '' ? '/' : raw;
  }

  function render() {
    const path = normalize();
    const fn = routes.get(path) || routes.get('/home') || routes.get('/');
    if (typeof fn === 'function') fn();
    setActiveLink(path);
  }

  function setActiveLink(path) {
    document.querySelectorAll('[data-link]').forEach((a) => {
      const isActive = a.getAttribute('href') === `#${path}`;
      a.classList.toggle('active', isActive);
    });
  }

  return {
    register(path, renderFn) { routes.set(path, renderFn); },
    start() {
      window.addEventListener('hashchange', render);
      render();
    },
  };
})();