# Windows 10 部署到 acbigplayer.top（示例）

本文提供两种在 Windows 上部署的方式：

- 方案 A：使用 Caddy 反向代理 + 自动 HTTPS（推荐，配置简单）
- 方案 B：使用 IIS + URL Rewrite + ARR 反向代理（原生 IIS，适合熟悉 IIS 的场景）

## 前置准备

- 域名解析：在域名控制台将 `@` 和 `www` 的 A 记录指向你的公网 IP `8.134.142.240`。
- 开放端口：Windows 防火墙与云安全组开放 `80`、`443`；`3000` 仅本机使用。
- Node.js：安装 Node LTS（18+/20+）。
- 项目路径（示例）：`C:\sites\selfweb`（你也可以用其它路径）。
- `.env`（在项目根目录）：

```
PORT=3000
LLM_API_URL=https://api.deepseek.com/chat/completions
LLM_API_KEY=<你的key>
LLM_DEFAULT_MODEL=deepseek-chat
```

## 启动 Node 服务（常驻）

1) 进入项目目录，安装依赖并启动测试：

```
cd C:\sites\selfweb
npm install
npm start
```

2) 作为服务常驻（任选其一）：

- PM2（Windows）：
  - `npm i -g pm2 pm2-windows-service`
  - 启动：`pm2 start server/index.js --name selfweb && pm2 save`
  - 注册为服务（管理员 PowerShell）：`pm2-service-install`（按提示选择账户）

- NSSM：
  - 下载 NSSM 并执行：`nssm install selfweb "C:\\Program Files\\nodejs\\node.exe" "C:\\sites\\selfweb\\server\\index.js"`
  - 设置工作目录：`C:\sites\selfweb`；启动：`nssm start selfweb`

---

## 方案 A：Caddy 反向代理 + 自动 HTTPS（推荐）

1) 下载 Caddy Windows 可执行文件（https://caddyserver.com/）。

2) 将仓库中的 `deploy/caddy/Caddyfile` 放到项目根或任意目录。

3) 以管理员 PowerShell 运行（从项目根目录）：

```
./caddy.exe run --config ./deploy/caddy/Caddyfile --adapter caddyfile
```

4) 成功后，Caddy 会自动申请证书，`https://acbigplayer.top` 可访问。你可以用 NSSM 把 Caddy 注册为服务。

> 若你把 Caddy 与项目放在不同目录，记得更新 Caddyfile 中的 `root * public` 为你的绝对路径，例如 `root * C:\\sites\\selfweb\\public`。

---

## 方案 B：IIS + URL Rewrite + ARR

1) 启用 IIS：控制面板 → 程序和功能 → 启用或关闭 Windows 功能 → 选择 “Internet Information Services”。

2) 安装 URL Rewrite 与 ARR（应用程序请求路由）：

- 下载并安装 URL Rewrite 与 ARR 3.0（微软网站或 Web Platform Installer）。

3) 在 IIS 管理器中创建站点：

- 站点名称：`acbigplayer.top`
- 物理路径：`C:\sites\selfweb\public`
- 绑定：`http` 端口 `80`，主机名 `acbigplayer.top`（另建一个 `www.acbigplayer.top` 站点做跳转）。

4) 将仓库 `deploy/iis/web.config` 放到 `public` 目录以启用 SPA 回退与 `/api` 代理（需要 ARR）。

5) HTTPS 证书（win-acme）：

- 下载 win-acme（https://www.win-acme.com/），运行 `wacs.exe`，选择目标站点绑定自动签发与续期。

6) 301 跳转（www → 主域）：在 IIS 为 `www.acbigplayer.top` 添加重写规则：

```
.* → https://acbigplayer.top/{R:0}（永久重定向）
```

---

## 验证

- `curl https://acbigplayer.top/api/health` 返回 `{"ok": true, ...}`。
- 浏览器访问 `https://acbigplayer.top/#/chat` 正常加载并可聊天（若已配置 `.env` 的 DeepSeek）。

## 可选：限制 CORS 到你的域名

如需限制跨域来源，在 `server/index.js` 中将 `app.use(cors())` 改为：

```js
app.use(cors({ origin: [
  'https://acbigplayer.top',
  'https://www.acbigplayer.top',
  'http://localhost:3000'
] }));
```