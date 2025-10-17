# Windows 服务器部署详细指南

## 准备信息
- 服务器公网IP: `8.134.142.240`
- 域名: `acbigplayer.top`
- 项目路径: `e:\github\selfweb`

---

## 第一步：配置DNS解析 ⭐

### 1.1 登录域名管理控制台
- 登录你购买域名的服务商（阿里云、腾讯云等）
- 找到 DNS 解析管理页面

### 1.2 添加A记录
添加以下两条记录：
```
记录类型: A
主机记录: @
记录值: 8.134.142.240
TTL: 600

记录类型: A  
主机记录: www
记录值: 8.134.142.240
TTL: 600
```

### 1.3 验证DNS生效
在本地电脑打开命令提示符，输入：
```cmd
ping acbigplayer.top
```
如果返回 `8.134.142.240` 说明解析成功。

---

## 第二步：在服务器上安装Node.js ⭐

### 2.1 下载Node.js
- 访问 https://nodejs.org/
- 下载 Windows x64 版本（推荐 LTS 版本，如 18.x 或 20.x）
- 运行安装程序，保持默认设置

### 2.2 验证安装
打开命令提示符（以管理员身份运行），输入：
```cmd
node --version
npm --version
```
应该显示版本号。

### 2.3 上传项目代码
将你的项目文件夹上传到服务器，比如放在：
```
C:\inetpub\wwwroot\selfweb\
```
或者你当前的路径：
```
e:\github\selfweb\
```

---

## 第三步：配置项目环境 ⭐

### 3.1 安装项目依赖
在项目根目录打开命令提示符，运行：
```cmd
cd e:\github\selfweb
npm install
```

### 3.2 配置.env文件
在项目根目录创建 `.env` 文件，内容如下：
```env
PORT=3000
LLM_API_URL=https://api.deepseek.com/chat/completions
LLM_API_KEY=你的DeepSeek密钥
LLM_DEFAULT_MODEL=deepseek-chat
```

### 3.3 测试Node服务
运行以下命令测试：
```cmd
npm start
```
如果看到 `Server running at http://localhost:3000` 说明成功。

在浏览器访问 `http://localhost:3000` 确认页面正常。

按 `Ctrl+C` 停止服务。

---

## 第四步：安装Caddy反向代理

### 4.1 下载Caddy
- 访问 https://caddyserver.com/download
- 选择 Windows amd64 版本下载
- 解压到 `C:\caddy\` 目录

### 4.2 配置Caddy
将项目中的 `deploy\caddy\Caddyfile` 复制到 `C:\caddy\` 目录。

编辑 `C:\caddy\Caddyfile`，确认路径正确：
```
acbigplayer.top, www.acbigplayer.top {
    # 静态文件根目录（修改为你的实际路径）
    root * e:\github\selfweb\public
    
    # 其他配置保持不变...
}
```

### 4.3 测试Caddy配置
在 `C:\caddy\` 目录打开命令提示符：
```cmd
caddy validate
```
如果没有错误，继续下一步。

---

## 第五步：配置Windows防火墙

### 5.1 打开防火墙设置
- 按 `Win+R`，输入 `wf.msc`，回车
- 点击"入站规则" → "新建规则"

### 5.2 添加端口规则
创建两个规则：

**规则1 - HTTP (端口80):**
- 规则类型：端口
- 协议：TCP
- 特定本地端口：80
- 操作：允许连接
- 配置文件：全选
- 名称：HTTP-80

**规则2 - HTTPS (端口443):**
- 规则类型：端口  
- 协议：TCP
- 特定本地端口：443
- 操作：允许连接
- 配置文件：全选
- 名称：HTTPS-443

---

## 第六步：启动服务

### 6.1 启动Node服务
在项目目录打开命令提示符：
```cmd
cd e:\github\selfweb
npm start
```
保持这个窗口运行。

### 6.2 启动Caddy（新开一个命令提示符窗口）
```cmd
cd C:\caddy
caddy run
```

### 6.3 初次访问测试
在浏览器访问：
- `http://acbigplayer.top` - 应该自动跳转到HTTPS
- `https://acbigplayer.top` - 显示你的网站
- `https://acbigplayer.top/api/health` - 返回JSON健康检查

---

## 第七步：设置服务自启动（可选）

### 7.1 安装PM2（推荐）
```cmd
npm install -g pm2
npm install -g pm2-windows-service
```

### 7.2 配置PM2服务
```cmd
cd e:\github\selfweb
pm2 start server/index.js --name selfweb
pm2 save
pm2-service-install
```

### 7.3 设置Caddy为Windows服务
下载 NSSM (Non-Sucking Service Manager):
- 访问 https://nssm.cc/download
- 下载并解压到 `C:\nssm\`

创建Caddy服务：
```cmd
C:\nssm\nssm.exe install CaddyService
```
在弹出的窗口中：
- Path: `C:\caddy\caddy.exe`
- Startup directory: `C:\caddy\`
- Arguments: `run`

点击"Install service"。

启动服务：
```cmd
net start CaddyService
```

---

## 验证清单

✅ DNS解析正确：`ping acbigplayer.top` 返回你的IP  
✅ Node服务运行：`http://localhost:3000` 可访问  
✅ 防火墙开放：80和443端口允许入站  
✅ Caddy配置正确：`caddy validate` 无错误  
✅ 域名HTTP访问：`http://acbigplayer.top` 自动跳转HTTPS  
✅ 域名HTTPS访问：`https://acbigplayer.top` 显示网站  
✅ API接口正常：`https://acbigplayer.top/api/health` 返回JSON  
✅ 聊天功能：`https://acbigplayer.top/#/chat` 可以对话  

---

## 常见问题

**Q: 访问域名显示"无法访问此网站"**
A: 检查DNS解析是否生效，防火墙是否开放端口

**Q: 显示Caddy默认页面**  
A: 检查Caddyfile中的root路径是否正确

**Q: API调用失败**
A: 检查Node服务是否运行，.env文件配置是否正确

**Q: HTTPS证书申请失败**
A: 确保域名解析正确，80端口可访问，Caddy有网络权限

需要帮助时，可以查看：
- Node服务日志：命令提示符窗口输出
- Caddy日志：Caddy命令提示符窗口输出
- Windows事件查看器：系统和应用程序日志