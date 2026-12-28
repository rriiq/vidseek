# VidSeek · B站 & YouTube 双站视频搜索（v2 私人版）

一次输入同时搜索 **Bilibili** 和 **YouTube**。整站仅限本人凭访问密码访问；B站扫码登录后，**直接在站内播放 1080P 高清 DASH 流，无需跳转 B站**；YouTube 使用官方嵌入播放器，登录浏览器中的 YouTube 账号即可解锁高清。

- 零第三方运行时依赖，纯 Node.js（>= 18），适合 512MB 内存的免费主机
- 自带本地 vendor：`dash.js 4.7.4`、`qrcode-generator 1.4.4`（均为静态文件，离线可用）
- 访问密码 + HMAC 签名会话 Cookie + 安全响应头 + 限速 + 同源校验
- B站登录凭据使用 AES-256-GCM 加密保存在服务器 `data/` 目录，仅用于获取你自己的视频播放地址

## 目录结构

```
vidseek/
├── package.json
├── server.js                     # Node 服务：访问控制 / 安全加固 / 搜索代理 / 扫码登录 / DASH 与流代理
└── public/
    ├── index.html                # 主页面
    ├── styles.css
    ├── app.js
    ├── login.html / login.css / login.js   # 访问密码登录页
    ├── favicon.svg
    └── vendor/
        ├── dash.all.min.js       # dash.js 4.7.4
        └── qrcode.js             # qrcode-generator 1.4.4
```

## 本地运行

```bash
cd vidseek
SITE_PASSWORD=你的密码 node server.js      # 默认 http://localhost:3000
# 或指定端口
PORT=8080 SITE_PASSWORD=你的密码 node server.js
```

环境变量：

| 变量 | 说明 |
| --- | --- |
| `SITE_PASSWORD` | **强烈建议设置**。整站访问密码；未设置时首次启动会生成随机密码并打印到启动日志（同时写入 `data/auth.json`，容器重启后若磁盘不持久会变化） |
| `SESSION_SECRET` | 可选。会话签名密钥的额外熵，不设置则从 `SITE_PASSWORD` / 自动生成的密钥派生 |
| `PORT` | 监听端口，默认 `3000` |
| `DATA_DIR` | 运行时数据目录，默认 `./data` |
| `YOUTUBE_API_KEY` | 服务端默认的 YouTube Data API v3 Key（不设置也可以，用户可在网页「设置」里填自己的 Key，只存浏览器 localStorage） |
| `YT_API_BASE` | 仅用于开发测试，指向自定义 YouTube API 地址 |

> 更换 `SITE_PASSWORD` 会导致旧会话和已加密保存的 B站登录态失效，需要重新输入访问密码并扫码登录 B站。

## 功能说明

| 能力 | 实现方式 |
| --- | --- |
| 访问控制 | 未登录访问任意页面均 302 到 `/login.html`；所有 `/api/*`（除 health/auth/status/login）要求签名 Cookie `vs_sid`（HttpOnly、SameSite=Lax、HTTPS 下 Secure、30 天有效）；密码错误 5 次锁定 15 分钟 |
| 安全加固 | CSP（`script-src 'self'`、`connect-src 'self'`、`frame-ancestors 'none'` 等）、HSTS（HTTPS）、X-Frame-Options DENY、nosniff、Referrer-Policy、Permissions-Policy、COOP/CORP、请求体大小限制、POST 同源校验、分级限速、路径穿越防护 |
| Bilibili 搜索 | 服务端代理 `api.bilibili.com/x/web-interface/search/type`，自动获取匿名 `buvid3` 并在 412 风控时刷新重试，结果缓存 3 分钟 |
| YouTube 搜索 | 服务端代理官方 `YouTube Data API v3`（`search.list` + `videos.list`），Key 由前端请求头 `x-yt-key` 传入或环境变量提供 |
| B站扫码登录 | 站内弹层展示二维码（`passport-login/web/qrcode/generate`），每 2 秒轮询确认状态；成功后提取 `SESSDATA` 等 Cookie，AES-256-GCM 加密落盘到 `data/bili.enc` |
| B站站内高清播放 | `x/web-interface/view` + `x/player/playurl`（DASH/fMP4）→ 服务端生成单 Representation 的 MPD（`SegmentBase` + `sidx` 解析）→ 前端 dash.js 播放，音视频流经同源代理转发且支持 Range 拖动；可在播放器下方切换清晰度 |
| YouTube 播放 | `youtube.com/embed` 官方嵌入，使用浏览器中已登录的 YouTube 账号权限 |
| 分页 | 「加载更多」：B站按页翻页，YouTube 按 `nextPageToken` 翻页 |

### 画质说明

- B站扫码登录后通常可选 **1080P 高清**；1080P+ / 1080P60 / 4K / HDR 等属于大会员权益，以 B站账号实际返回为准。
- 清晰度按钮由 B站接口返回的可用画质列表动态生成；优先选择兼容性最好的 AVC 编码，必要时回退 HEVC / AV1。
- 若某视频为充电专属、付费、地区限制或禁止播放，站内播放会提示原因并自动回退到官方嵌入播放器。
- 弹幕目前不走站内 DASH 播放器；需要弹幕时可在播放器下方点「在原站打开」。

## 配置 YouTube API Key

YouTube 搜索必须使用官方 Data API v3（没有免 Key 的合规搜索方式）。免费配额每天 10,000 单位，一次搜索约消耗 101 单位（约 99 次/天）。

1. 打开 <https://console.cloud.google.com/apis/library/youtube.googleapis.com>，点击「启用」。
2. 打开 <https://console.cloud.google.com/apis/credentials> →「创建凭据」→「API 密钥」，复制 Key。
3. 打开本站 → 右上角「设置」→ 粘贴 Key → 保存 / 测试连接。

Key 仅保存在浏览器 `localStorage`，每次搜索随请求头发送给本站后端再转发给 Google，服务器不落盘、不记录。

## 部署到 DeployVera

DeployVera 通过 Git 仓库部署（免费套餐：1 个应用 / 0.5 vCPU / 512MB 内存 / 2GB SSD）：

1. 把本目录推送到一个 GitHub（或 GitLab）仓库（公开仓库可直接粘贴地址；私有仓库需先在面板里连接账号）。
2. 在 DeployVera 控制台点击「创建项目」→「连接你自己的」→ 粘贴仓库地址 → 选择分支。
3. 平台识别为 Node.js 项目后，启动命令 `npm start`（即 `node server.js`），监听 `process.env.PORT`，无需构建步骤、无需安装依赖。
4. **在 DeployVera 的「环境变量」中添加 `SITE_PASSWORD`**（设置一个只有你自己知道的强密码），然后点「重新部署」。
5. 部署完成后访问分配的 `https://<项目>.apps.deployvera.com`。首次签发证书可能有几分钟警告，属正常现象。

> **持久化提醒**：免费容器的 `data/` 目录在重新部署/重启后可能不保留。请务必通过 `SITE_PASSWORD` 固定访问密码；B站登录态丢失后在站内重新扫码即可。

## 说明与边界

- 视频内容、版权归 Bilibili / YouTube 及创作者所有，本站仅供个人合法观看，不下载、不转码、不缓存视频内容（流代理仅实时转发）。
- B站登录凭据仅加密保存在服务器本地，不上传第三方；请勿在公共设备上使用。
- Bilibili 搜索、扫码登录和播放走的是其网页端公开接口，请勿高频请求或用于自动化抓取。
