# VidSeek · B站 & YouTube 双站视频搜索

一个轻量的个人视频搜索门户：一次输入同时搜索 **Bilibili** 和 **YouTube**，点击卡片即用 **官方嵌入播放器** 观看。登录你浏览器中已登录的官方账号后，高清画质（B站 1080P、YouTube 1080P/4K）按账号权限自动可用。

- 零第三方依赖，纯 Node.js（>= 18），内存占用极小，适合 512MB 内存的免费主机
- 前端为单页静态资源，后端只做搜索代理
- **不接触、不保存任何 B站 / YouTube 账号密码或 Cookie**

## 目录结构

```
vidseek/
├── package.json
├── server.js          # Node 服务：静态托管 + 搜索代理
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    └── favicon.svg
```

## 本地运行

```bash
cd vidseek
node server.js            # 默认 http://localhost:3000
# 或指定端口
PORT=8080 node server.js
```

可选环境变量：

| 变量 | 说明 |
| --- | --- |
| `PORT` | 监听端口，默认 `3000` |
| `YOUTUBE_API_KEY` | 服务端默认的 YouTube Data API v3 Key（不设置也可以，用户可在网页「设置」里填自己的 Key，只存浏览器 localStorage） |

## 功能说明

| 能力 | 实现方式 |
| --- | --- |
| Bilibili 搜索 | 服务端代理 `api.bilibili.com/x/web-interface/search/type`，自动获取匿名 Cookie（`buvid3`）并在触发风控（412）时自动刷新重试，结果缓存 3 分钟 |
| YouTube 搜索 | 服务端代理官方 `YouTube Data API v3`（`search.list` + `videos.list`），Key 由前端请求头 `x-yt-key` 传入或环境变量提供 |
| 播放 | Bilibili：`player.bilibili.com` 官方嵌入（`high_quality=1`）；YouTube：`youtube.com/embed` 官方嵌入 |
| 高清画质 | 由官方播放器读取用户浏览器里的官方登录态决定：B站登录后可选 1080P（1080P+/4K 需大会员）；YouTube 登录后可在播放器齿轮中选择 1080P/4K |
| 分页 | 「加载更多」：B站按页翻页，YouTube 按 `nextPageToken` 翻页 |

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
4. 部署完成后访问分配的 `https://<项目>.apps.deployvera.com`。首次签发证书可能有几分钟警告，属正常现象。

> 若平台默认使用 `npm install`，本项目没有依赖，会瞬间完成。

## 说明与边界

- 视频内容、版权归 Bilibili / YouTube 及创作者所有，本站只提供搜索入口与官方播放器嵌入，不下载、不转码、不中转视频流。
- 若某个视频在嵌入播放器中无法播放（作者关闭了嵌入、地区限制等），点击播放器下方「在原站打开」即可。
- 本项目为个人自用工具；Bilibili 搜索走的是其网页端公开接口，请勿高频请求。
