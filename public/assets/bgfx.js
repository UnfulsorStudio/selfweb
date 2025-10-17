/**
 * 背景特效：随机涟漪 + 鼠标涟漪
 * - 使用固定定位的 Canvas 覆盖在壁纸之上、内容之下
 * - 连续绘制多条正弦波，形成轻微流动感
 * - 鼠标移动时创建扩散的涟漪圆圈
 */
(() => {
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  const canvas = document.createElement('canvas');
  canvas.className = 'bgfx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let width = 0, height = 0;
  const ripples = []; // {x,y,r,alpha}
  let randomAccum = 0; // 随机涟漪的时间累积

  function resize() {
    width = Math.floor(window.innerWidth);
    height = Math.floor(window.innerHeight);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // 监听鼠标移动，创建涟漪
  let lastRippleTs = 0;
  window.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - lastRippleTs < 60) return; // 控制涟漪频率
    lastRippleTs = now;
    ripples.push({ x: e.clientX, y: e.clientY, r: 2, alpha: 0.35 });
    if (ripples.length > 40) ripples.shift();
  });

  // 移除波浪，改为随机位置自动生成涟漪
  function spawnRandomRipple() {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const baseAlpha = 0.25 + Math.random() * 0.15; // 0.25~0.4
    const baseRadius = 2 + Math.random() * 3;      // 2~5
    ripples.push({ x, y, r: baseRadius, alpha: baseAlpha });
    if (ripples.length > 60) ripples.splice(0, ripples.length - 60);
  }

  function drawRipples() {
    ripples.forEach((rp) => {
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${rp.alpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 扩散与衰减
      rp.r += 1.8;
      rp.alpha *= 0.97;
    });
    // 移除几乎不可见的涟漪
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (ripples[i].alpha < 0.02 || ripples[i].r > Math.max(width, height)) {
        ripples.splice(i, 1);
      }
    }
  }

  let lastTs = performance.now();
  function step(ts = performance.now()) {
    const dt = Math.min(100, ts - lastTs); // 防止切换标签页导致的超大dt
    lastTs = ts;

    // 以透明方式淡出之前的绘制，避免覆盖壁纸
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';

    // 累积时间并按间隔生成随机涟漪（约每 120~240ms）
    randomAccum += dt;
    const target = 120 + Math.random() * 120;
    if (randomAccum >= target) {
      randomAccum = 0;
      // 一次生成 1~2 个涟漪，位置随机
      spawnRandomRipple();
      if (Math.random() < 0.5) spawnRandomRipple();
    }

    drawRipples();
    requestAnimationFrame(step);
  }
  // 初始清屏为完全透明，确保壁纸始终可见
  ctx.clearRect(0, 0, width, height);
  step();
})();