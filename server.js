'use strict';

/**
 * VidSeek 后端：零依赖 Node.js 服务
 *  - 静态资源托管 (public/)
 *  - GET /api/search?source=bilibili&q=&page=    Bilibili 视频搜索代理
 *  - GET /api/youtube?q=&pageToken=              YouTube Data API v3 代理（Key 由请求头 x-yt-key 或环境变量 YOUTUBE_API_KEY 提供）
 *  - GET /api/health
 *
 * 说明：本站不接触、不保存任何用户的 B站 / YouTube 账号信息。
 * 播放统一使用官方嵌入播放器，高清画质取决于用户浏览器中已登录的官方账号权限。
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const ENV_YT_KEY = (process.env.YOUTUBE_API_KEY || '').trim();
const YT_API_BASE = (process.env.YT_API_BASE || 'https://www.googleapis.com/youtube/v3').replace(/\/+$/, '');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BILI_HEADERS = {
  'User-Agent': UA,
  Referer: 'https://www.bilibili.com/',
  Origin: 'https://www.bilibili.com',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.6',
};

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/* ------------------------------- 工具函数 ------------------------------- */

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function cleanQuery(raw) {
  const q = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!q) throw new HttpError(400, 'BAD_QUERY', '请输入搜索关键词');
  if (q.length > 80) throw new HttpError(400, 'BAD_QUERY', '搜索关键词过长（最多 80 个字符）');
  return q;
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function cleanText(s) {
  return decodeEntities(String(s || '').replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function isoToSeconds(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  if (!m) return 0;
  return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
}

/* ------------------------------ Bilibili ------------------------------ */

let biliCookie = '';
let biliCookieAt = 0;
const BILI_COOKIE_TTL = 6 * 3600 * 1000;
const biliCache = new Map(); // key -> { at, data }
const BILI_CACHE_TTL = 3 * 60 * 1000;

async function getBiliCookie(force = false) {
  if (!force && biliCookie && Date.now() - biliCookieAt < BILI_COOKIE_TTL) return biliCookie;

  // 首选：finger/spi 直接下发 buvid3 / buvid4
  try {
    const res = await fetchWithTimeout('https://api.bilibili.com/x/frontend/finger/spi', {
      headers: { 'User-Agent': UA, Referer: 'https://www.bilibili.com/' },
    });
    const j = await res.json();
    if (j && j.code === 0 && j.data && j.data.b_3) {
      biliCookie = `buvid3=${j.data.b_3}; buvid4=${j.data.b_4 || ''}`;
      biliCookieAt = Date.now();
      return biliCookie;
    }
  } catch (_) {
    /* 继续走兜底方案 */
  }

  // 兜底：访问首页，从 Set-Cookie 里取
  try {
    const res = await fetchWithTimeout('https://www.bilibili.com/', { headers: { 'User-Agent': UA } });
    const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    const jar = {};
    for (const c of list) {
      const kv = String(c).split(';')[0];
      const i = kv.indexOf('=');
      if (i > 0) jar[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
    }
    if (jar.buvid3) {
      biliCookie = `buvid3=${jar.buvid3}; buvid4=${jar.buvid4 || ''}; b_nut=${jar.b_nut || ''}`;
      biliCookieAt = Date.now();
      return biliCookie;
    }
  } catch (_) {
    /* ignore */
  }
  return biliCookie;
}

function mapBiliItem(it) {
  const bvid = String(it.bvid || '');
  if (!/^BV[0-9A-Za-z]{8,16}$/.test(bvid)) return null;

  let pic = String(it.pic || '');
  if (pic.startsWith('//')) pic = 'https:' + pic;
  if (pic.startsWith('http://')) pic = 'https://' + pic.slice(7);

  const views = Number(String(it.play ?? 0).replace(/[^\d.]/g, '')) || 0;
  const danmaku = Number(String(it.danmaku ?? it.video_review ?? 0).replace(/[^\d.]/g, '')) || 0;

  return {
    source: 'bilibili',
    id: bvid,
    key: 'bilibili:' + bvid,
    title: cleanText(it.title) || '（无标题）',
    author: cleanText(it.author),
    cover: pic,
    url: 'https://www.bilibili.com/video/' + bvid,
    embed:
      'https://player.bilibili.com/player.html?bvid=' +
      bvid +
      '&page=1&high_quality=1&danmaku=0&autoplay=0',
    duration: 0, // 前端用 durationText 解析
    durationText: String(it.duration || ''),
    views,
    danmaku,
    date: Number(it.pubdate) || 0,
    description: cleanText(it.description).slice(0, 120),
  };
}

async function searchBilibili(q, page) {
  const cacheKey = `${q}|${page}`;
  const hit = biliCache.get(cacheKey);
  if (hit && Date.now() - hit.at < BILI_CACHE_TTL) return hit.data;

  for (let attempt = 0; attempt < 2; attempt++) {
    const cookie = await getBiliCookie(attempt > 0);
    const apiUrl =
      'https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=' +
      encodeURIComponent(q) +
      '&page=' +
      page +
      '&page_size=20';

    let res;
    try {
      res = await fetchWithTimeout(apiUrl, {
        headers: { ...BILI_HEADERS, ...(cookie ? { Cookie: cookie } : {}) },
      });
    } catch (err) {
      if (attempt === 0) continue;
      throw new HttpError(504, 'BILI_TIMEOUT', '连接 Bilibili 超时，请稍后重试');
    }

    // 412 / 403 多为风控，刷新 Cookie 后重试一次
    if (res.status === 412 || res.status === 403) {
      biliCookie = '';
      if (attempt === 0) continue;
      throw new HttpError(502, 'BILI_BLOCKED', 'Bilibili 搜索暂时触发风控，请稍后再试');
    }
    if (!res.ok) {
      throw new HttpError(502, 'BILI_HTTP', `Bilibili 返回错误（HTTP ${res.status}）`);
    }

    let j;
    try {
      j = await res.json();
    } catch (_) {
      throw new HttpError(502, 'BILI_BAD_JSON', 'Bilibili 返回了无法解析的数据');
    }

    if (j.code === -412) {
      biliCookie = '';
      if (attempt === 0) continue;
      throw new HttpError(502, 'BILI_BLOCKED', 'Bilibili 搜索暂时触发风控，请稍后再试');
    }
    if (j.code !== 0) {
      throw new HttpError(502, 'BILI_ERROR', j.message || `Bilibili 搜索失败（${j.code}）`);
    }

    const data = j.data || {};
    const rawList = Array.isArray(data.result) ? data.result : [];
    const items = rawList
      .filter((x) => x && (x.type === 'video' || !x.type) && x.bvid)
      .map(mapBiliItem)
      .filter(Boolean);

    const numPages = Number(data.numPages) || 1;
    const result = {
      source: 'bilibili',
      q,
      page,
      hasMore: items.length > 0 && page < Math.min(numPages, 50),
      total: Number(data.numResults) || 0,
      items,
    };

    biliCache.set(cacheKey, { at: Date.now(), data: result });
    if (biliCache.size > 80) {
      const oldest = biliCache.keys().next().value;
      biliCache.delete(oldest);
    }
    return result;
  }

  throw new HttpError(502, 'BILI_BLOCKED', 'Bilibili 搜索暂时不可用，请稍后再试');
}

/* ------------------------------ YouTube ------------------------------ */

function ytError(res, j) {
  const err = (j && j.error) || {};
  const reason = (err.errors && err.errors[0] && err.errors[0].reason) || err.status || '';
  const msg = String(err.message || '');

  if (res.status === 400 && (/keyInvalid/i.test(reason) || /API key not valid/i.test(msg))) {
    return new HttpError(400, 'YT_KEY_INVALID', 'YouTube API Key 无效，请在「设置」中检查或重新填写');
  }
  if (res.status === 403 && /quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(reason)) {
    return new HttpError(429, 'YT_QUOTA', 'YouTube API 今日配额已用完，请明天再试，或换一个 API Key');
  }
  if (res.status === 403 && /accessNotConfigured/i.test(reason)) {
    return new HttpError(403, 'YT_API_DISABLED', '请先在 Google Cloud 项目中启用 YouTube Data API v3');
  }
  if (res.status === 403 && /ipRefererBlocked/i.test(reason)) {
    return new HttpError(403, 'YT_KEY_RESTRICTED', 'API Key 设置了来源限制：请在 Google Cloud 中把本站域名加入允许列表，或移除该限制');
  }
  return new HttpError(502, 'YT_ERROR', 'YouTube 搜索失败' + (msg ? `：${msg.slice(0, 120)}` : `（HTTP ${res.status}）`));
}

function mapYtItem(it, detail) {
  const id = it && it.id && it.id.videoId;
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id || ''))) return null;

  const sn = it.snippet || {};
  const dsn = (detail && detail.snippet) || {};
  const thumbs = dsn.thumbnails || sn.thumbnails || {};
  const cover = (thumbs.maxres || thumbs.standard || thumbs.high || thumbs.medium || thumbs.default || {}).url || '';
  const stats = (detail && detail.statistics) || {};
  const duration = detail && detail.contentDetails ? isoToSeconds(detail.contentDetails.duration) : 0;

  return {
    source: 'youtube',
    id,
    key: 'youtube:' + id,
    title: cleanText(dsn.title || sn.title) || '（无标题）',
    author: cleanText(dsn.channelTitle || sn.channelTitle),
    cover,
    url: 'https://www.youtube.com/watch?v=' + id,
    embed: 'https://www.youtube.com/embed/' + id + '?rel=0&modestbranding=1&playsinline=1',
    duration,
    durationText: '',
    views: Number(stats.viewCount) || 0,
    danmaku: 0,
    date: dsn.publishedAt || sn.publishedAt || '',
    description: cleanText(dsn.description || sn.description).slice(0, 120),
  };
}

async function searchYoutube(q, pageToken, key) {
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '20',
    q,
    key,
    hl: 'zh-CN',
  });
  if (pageToken) params.set('pageToken', pageToken);

  let res;
  try {
    res = await fetchWithTimeout(YT_API_BASE + '/search?' + params.toString(), {
      headers: { Accept: 'application/json' },
    });
  } catch (_) {
    throw new HttpError(504, 'YT_TIMEOUT', '连接 YouTube 超时，请稍后重试');
  }

  let j = null;
  try {
    j = await res.json();
  } catch (_) {
    /* ignore */
  }
  if (!res.ok) throw ytError(res, j);

  const rawItems = Array.isArray(j.items) ? j.items : [];
  const ids = rawItems.map((it) => it && it.id && it.id.videoId).filter((id) => /^[A-Za-z0-9_-]{11}$/.test(String(id || '')));

  // 补充时长 / 播放量（videos.list 仅消耗 1 单位配额）
  const details = {};
  if (ids.length) {
    try {
      const dParams = new URLSearchParams({
        part: 'contentDetails,statistics,snippet',
        id: ids.join(','),
        key,
        hl: 'zh-CN',
      });
      const dRes = await fetchWithTimeout(YT_API_BASE + '/videos?' + dParams.toString(), {
        headers: { Accept: 'application/json' },
      });
      if (dRes.ok) {
        const dj = await dRes.json();
        for (const v of dj.items || []) if (v && v.id) details[v.id] = v;
      }
    } catch (_) {
      /* 详情失败不影响主流程 */
    }
  }

  const items = rawItems.map((it) => mapYtItem(it, details[it.id && it.id.videoId])).filter(Boolean);
  const nextPageToken = j.nextPageToken || '';

  return {
    source: 'youtube',
    q,
    page: 0,
    nextPageToken,
    hasMore: Boolean(nextPageToken),
    total: (j.pageInfo && j.pageInfo.totalResults) || items.length,
    items,
  };
}

/* ------------------------------- 路由 ------------------------------- */

async function handleApi(req, res, url) {
  const pathname = url.pathname;

  if (pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
  }

  if (pathname === '/api/search') {
    const q = cleanQuery(url.searchParams.get('q'));
    const source = url.searchParams.get('source') || 'bilibili';
    if (source !== 'bilibili') throw new HttpError(400, 'BAD_SOURCE', '不支持的搜索源');
    const page = Math.min(Math.max(parseInt(url.searchParams.get('page'), 10) || 1, 1), 50);
    const data = await searchBilibili(q, page);
    return sendJson(res, 200, data);
  }

  if (pathname === '/api/youtube') {
    const q = cleanQuery(url.searchParams.get('q'));
    const token = String(url.searchParams.get('pageToken') || '').slice(0, 512);
    const key = String(req.headers['x-yt-key'] || '').trim().slice(0, 128) || ENV_YT_KEY;
    if (!key) throw new HttpError(400, 'NO_YT_KEY', '未配置 YouTube API Key');
    const data = await searchYoutube(q, token, key);
    return sendJson(res, 200, data);
  }

  throw new HttpError(404, 'NOT_FOUND', '接口不存在');
}

/* ------------------------------ 静态资源 ------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    const headers = {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    };

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ------------------------------- 启动 ------------------------------- */

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '仅支持 GET 请求' } });
      }
      await handleApi(req, res, url);
      return;
    }
    serveStatic(req, res, url);
  } catch (err) {
    if (res.headersSent) {
      try {
        res.end();
      } catch (_) {
        /* ignore */
      }
      return;
    }
    const isHttp = err instanceof HttpError;
    if (!isHttp) console.error('[internal error]', req.method, req.url, err);
    sendJson(res, isHttp ? err.status : 500, {
      error: {
        code: isHttp ? err.code : 'INTERNAL',
        message: isHttp ? err.message : '服务器内部错误，请稍后重试',
      },
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`VidSeek is running at http://localhost:${PORT}`);
});
