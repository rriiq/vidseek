'use strict';

/**
 * VidSeek 后端 v2：零依赖 Node.js 服务
 *
 *  - 访问控制：整站需要访问密码（环境变量 SITE_PASSWORD，未设置时自动生成并打印到日志）
 *  - 安全加固：CSP / 安全响应头 / 限速 / 登录失败锁定 / 同源校验 / 请求体大小限制
 *  - 静态资源托管 (public/)
 *  - GET  /api/health
 *  - GET  /api/auth/status
 *  - POST /api/auth/login          { password }
 *  - POST /api/auth/logout
 *  - GET  /api/search?source=bilibili&q=&page=
 *  - GET  /api/youtube?q=&pageToken=
 *  - POST /api/bili/qr/start       B 站扫码登录：生成二维码
 *  - GET  /api/bili/qr/poll?key=   B 站扫码登录：轮询状态
 *  - POST /api/bili/logout
 *  - POST /api/bili/play           { bvid, p } 获取站内 DASH 播放会话
 *  - GET  /api/bili/mpd/<token>.mpd?q=  生成 MPD
 *  - GET  /api/bili/stream/<token>/<key>  B 站 CDN 流代理（支持 Range）
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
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

const BILI_CDN_HEADERS = {
  'User-Agent': UA,
  Referer: 'https://www.bilibili.com/',
  Accept: '*/*',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.6',
};

const YT_CDN_HEADERS = {
  'User-Agent': UA,
  Referer: 'https://www.youtube.com/',
  Origin: 'https://www.youtube.com',
  Accept: '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
};

const CSP =
  "default-src 'self'; " +
  "script-src 'self'; " +
  "style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob: https://*.hdslb.com https://*.ytimg.com https://*.ggpht.com; " +
  "media-src 'self' blob:; " +
  "frame-src https://player.bilibili.com https://www.youtube.com https://www.youtube-nocookie.com; " +
  "connect-src 'self'; " +
  "worker-src 'self' blob:; " +
  "font-src 'self'; " +
  "base-uri 'self'; " +
  "form-action 'self'; " +
  "frame-ancestors 'none'; " +
  "object-src 'none'";

const AUTH_TTL_MS = 30 * 24 * 3600 * 1000;
const COOKIE_NAME = 'vs_sid';
const FAIL_MAX = 5;
const FAIL_WINDOW = 15 * 60 * 1000;
const FAIL_LOCK = 15 * 60 * 1000;

class HttpError extends Error {
  constructor(status, code, message, headers) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers || null;
  }
}

/* ------------------------------- 基础工具 ------------------------------- */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sha256(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isHttps(req) {
  if (req.socket && req.socket.encrypted) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

function clientIp(req) {
  const parts = String(req.headers['x-forwarded-for'] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ip = parts.length ? parts[parts.length - 1] : (req.socket && req.socket.remoteAddress) || 'unknown';
  return String(ip).replace(/^::ffff:/, '');
}

function securityHeaders(req) {
  const h = {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-DNS-Prefetch-Control': 'off',
  };
  if (isHttps(req)) h['Strict-Transport-Security'] = 'max-age=15552000; includeSubDomains';
  return h;
}

function sendJson(req, res, status, payload, extraHeaders) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...securityHeaders(req),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function redirect(res, location) {
  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store', 'Content-Length': '0' });
  res.end();
}

function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i <= 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k && !(k in out)) out[k] = v;
  }
  return out;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    req.on('data', (c) => {
      if (done) return;
      size += c.length;
      if (size > maxBytes) {
        done = true;
        reject(new HttpError(413, 'BODY_TOO_LARGE', '请求内容过大'));
        try {
          req.resume();
        } catch (_) {
          /* ignore */
        }
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (done) return;
      done = true;
      reject(err);
    });
  });
}

async function readJson(req, maxBytes = 8192) {
  const ct = String(req.headers['content-type'] || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (ct !== 'application/json') throw new HttpError(415, 'BAD_CONTENT_TYPE', '请求格式不支持（需要 application/json）');
  const buf = await readBody(req, maxBytes);
  if (!buf.length) return {};
  let j;
  try {
    j = JSON.parse(buf.toString('utf8'));
  } catch (_) {
    throw new HttpError(400, 'BAD_JSON', '请求内容不是有效的 JSON');
  }
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new HttpError(400, 'BAD_JSON', '请求内容格式不正确');
  return j;
}

function requireSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return; // 非浏览器客户端无 Origin；会话 Cookie 为 SameSite=Lax，跨站页面无法携带
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  let oHost = '';
  try {
    oHost = new URL(String(origin)).host.toLowerCase();
  } catch (_) {
    throw new HttpError(403, 'BAD_ORIGIN', '请求来源校验失败');
  }
  if (!host || oHost !== host) throw new HttpError(403, 'BAD_ORIGIN', '请求来源校验失败');
}

/* ------------------------------- 限速与锁定 ------------------------------- */

const buckets = new Map();

function rateLimit(name, ip, limit, windowMs) {
  const now = Date.now();
  const key = name + '|' + ip;
  let b = buckets.get(key);
  if (!b || now >= b.reset) {
    b = { count: 0, reset: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (now >= v.reset) buckets.delete(k);
    }
  }
  if (b.count > limit) {
    const retry = Math.max(1, Math.ceil((b.reset - now) / 1000));
    throw new HttpError(429, 'RATE_LIMITED', '请求过于频繁，请稍后再试', { 'Retry-After': String(retry) });
  }
}

const loginFails = new Map(); // ip -> { count, first, lockedUntil }

function loginLockRemaining(ip) {
  const f = loginFails.get(ip);
  if (!f) return 0;
  const now = Date.now();
  if (f.lockedUntil && now < f.lockedUntil) return Math.ceil((f.lockedUntil - now) / 1000);
  if (!f.lockedUntil && now - f.first > FAIL_WINDOW) {
    loginFails.delete(ip);
  }
  return 0;
}

function recordLoginFail(ip) {
  const now = Date.now();
  let f = loginFails.get(ip);
  if (!f || (f.lockedUntil && now > f.lockedUntil) || (!f.lockedUntil && now - f.first > FAIL_WINDOW)) {
    f = { count: 0, first: now, lockedUntil: 0 };
  }
  f.count += 1;
  if (f.count >= FAIL_MAX) f.lockedUntil = now + FAIL_LOCK;
  loginFails.set(ip, f);
  if (loginFails.size > 5000) loginFails.clear();
  return f;
}

function clearLoginFails(ip) {
  loginFails.delete(ip);
}

/* ------------------------------- 安全审计日志 ------------------------------- */

function audit(req, event, detail) {
  try {
    const line =
      JSON.stringify({
        at: new Date().toISOString(),
        ip: clientIp(req),
        event,
        ...(detail || {}),
      }) + '\n';
    const file = path.join(DATA_DIR, 'audit.jsonl');
    fs.appendFileSync(file, line, { mode: 0o600 });
    // 控制体积，最多保留约 500 条
    try {
      const stat = fs.statSync(file);
      if (stat.size > 256 * 1024) {
        const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
        fs.writeFileSync(file, lines.slice(-500).join('\n') + '\n', { mode: 0o600 });
      }
    } catch (_) {
      /* ignore */
    }
  } catch (e) {
    console.error('[audit] 写入失败：', e.message);
  }
}

function readAudit(limit = 30) {
  try {
    const lines = fs.readFileSync(path.join(DATA_DIR, 'audit.jsonl'), 'utf8')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    return lines
      .slice(-limit)
      .reverse()
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch (_) {
          return null;
        }
      })
      .filter(Boolean);
  } catch (_) {
    return [];
  }
}

/* ------------------------------- 访问密码与会话 ------------------------------- */

let passwordVerifier = null; // { type:'sha256', hash } | { type:'scrypt', salt, hash }
let sessionSecret = '';
let passwordManagedByEnv = false;

function generatePassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(16);
  let out = '';
  for (let i = 0; i < 16; i++) {
    if (i && i % 4 === 0) out += '-';
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function initAuth() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const envPw = String(process.env.SITE_PASSWORD || '').trim();
  const authFile = path.join(DATA_DIR, 'auth.json');
  const envSecret = String(process.env.SESSION_SECRET || '').trim();

  if (envPw) {
    passwordManagedByEnv = true;
    passwordVerifier = { type: 'sha256', hash: sha256('vidseek-pw:' + envPw) };
    sessionSecret = sha256('vidseek-sess:' + (envSecret || envPw));
    console.log('[auth] 使用环境变量 SITE_PASSWORD 作为访问密码');
    return;
  }

  let saved = null;
  try {
    saved = JSON.parse(fs.readFileSync(authFile, 'utf8'));
  } catch (_) {
    /* 首次启动或文件损坏 */
  }

  if (saved && typeof saved.salt === 'string' && typeof saved.hash === 'string') {
    passwordVerifier = { type: 'scrypt', salt: saved.salt, hash: saved.hash };
    sessionSecret = saved.sessionSecret || sha256('vidseek-sess:' + saved.hash);
    console.log('[auth] 已从 data/auth.json 加载访问密码校验信息（未设置 SITE_PASSWORD）');
    return;
  }

  const pw = generatePassword();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 32).toString('hex');
  const secret = crypto.randomBytes(32).toString('hex');
  passwordVerifier = { type: 'scrypt', salt, hash };
  sessionSecret = secret;
  try {
    fs.writeFileSync(
      authFile,
      JSON.stringify({ salt, hash, sessionSecret: secret, createdAt: new Date().toISOString() }, null, 2),
      { mode: 0o600 }
    );
  } catch (e) {
    console.error('[auth] 写入 data/auth.json 失败：', e.message);
  }
  console.log('==============================================================');
  console.log('[auth] 未设置 SITE_PASSWORD，已自动生成访问密码：' + pw);
  console.log('[auth] 请在部署平台设置 SITE_PASSWORD 环境变量以固定密码（容器重启后 data 目录可能不保留）。');
  console.log('==============================================================');
}

function safeEqualHex(aHex, bHex) {
  const a = Buffer.from(String(aHex), 'hex');
  const b = Buffer.from(String(bHex), 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyPassword(pw) {
  if (!passwordVerifier) return false;
  if (passwordVerifier.type === 'sha256') {
    return safeEqualHex(sha256('vidseek-pw:' + pw), passwordVerifier.hash);
  }
  try {
    const got = crypto.scryptSync(pw, passwordVerifier.salt, 32).toString('hex');
    return safeEqualHex(got, passwordVerifier.hash);
  } catch (_) {
    return false;
  }
}

function uaHash(req) {
  return sha256('vidseek-ua:' + String((req && req.headers && req.headers['user-agent']) || '')).slice(0, 16);
}

function signSession(ttlMs, req) {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Date.now() + ttlMs,
      r: crypto.randomBytes(8).toString('hex'),
      ua: req ? uaHash(req) : '',
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function verifySession(token, req) {
  if (!token || typeof token !== 'string' || token.length > 300) return false;
  const i = token.indexOf('.');
  if (i <= 0) return false;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const expect = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const j = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!j || typeof j.exp !== 'number' || j.exp <= Date.now()) return false;
    // 会话与浏览器 UA 绑定，Cookie 被复制到其他设备/浏览器时自动失效
    if (j.ua && req && j.ua !== uaHash(req)) return false;
    return true;
  } catch (_) {
    return false;
  }
}

function isAuthed(req) {
  const cookies = parseCookies(req);
  return verifySession(cookies[COOKIE_NAME], req);
}

// 轮换会话密钥（使所有旧会话 Cookie 失效），同时用新密钥重新加密 B站登录态
function rotateSessionKey() {
  const oldBili = biliSession.cookies && biliSession.cookies.SESSDATA ? { ...biliSession } : null;
  sessionSecret = crypto.randomBytes(32).toString('hex');
  if (oldBili) {
    // biliEncKey 基于 sessionSecret，用新密钥重新落盘
    try {
      fs.unlinkSync(biliFilePath());
    } catch (_) {
      /* ignore */
    }
    biliSession = oldBili;
    saveBiliSession();
  }
  try {
    const authFile = path.join(DATA_DIR, 'auth.json');
    if (!passwordManagedByEnv) {
      let saved = null;
      try {
        saved = JSON.parse(fs.readFileSync(authFile, 'utf8'));
      } catch (_) {
        /* ignore */
      }
      if (saved) {
        saved.sessionSecret = sessionSecret;
        fs.writeFileSync(authFile, JSON.stringify(saved, null, 2), { mode: 0o600 });
      }
    }
  } catch (e) {
    console.error('[auth] 更新 auth.json 失败：', e.message);
  }
}

function sessionCookie(req, token, maxAgeSec) {
  let c = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
  if (isHttps(req)) c += '; Secure';
  return c;
}

/* ------------------------------- 文本与参数工具 ------------------------------- */

function cleanQuery(raw) {
  const q = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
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

function getSetCookies(res) {
  const h = res.headers;
  try {
    if (typeof h.getSetCookie === 'function') {
      const list = h.getSetCookie();
      if (list && list.length) return list;
    }
  } catch (_) {
    /* ignore */
  }
  try {
    if (typeof h.raw === 'function') {
      const raw = h.raw();
      if (raw && raw['set-cookie']) return raw['set-cookie'];
    }
  } catch (_) {
    /* ignore */
  }
  const single = h.get('set-cookie');
  if (!single) return [];
  return single.split(/,\s*(?=[A-Za-z0-9_\-]+=)/);
}

/* ------------------------------- Bilibili：匿名指纹 ------------------------------- */

let anonBuvid = '';
let anonBuvidAt = 0;
const ANON_TTL = 6 * 3600 * 1000;
const biliCache = new Map(); // key -> { at, data }
const BILI_CACHE_TTL = 3 * 60 * 1000;

async function getAnonBuvid(force = false) {
  if (!force && anonBuvid && Date.now() - anonBuvidAt < ANON_TTL) return anonBuvid;

  // 首选：finger/spi 直接下发 buvid3 / buvid4
  try {
    const res = await fetchWithTimeout('https://api.bilibili.com/x/frontend/finger/spi', {
      headers: { 'User-Agent': UA, Referer: 'https://www.bilibili.com/' },
    });
    const j = await res.json();
    if (j && j.code === 0 && j.data && j.data.b_3) {
      anonBuvid = `buvid3=${j.data.b_3}; buvid4=${j.data.b_4 || ''}`;
      anonBuvidAt = Date.now();
      return anonBuvid;
    }
  } catch (_) {
    /* 继续走兜底方案 */
  }

  // 兜底：访问首页，从 Set-Cookie 里取
  try {
    const res = await fetchWithTimeout('https://www.bilibili.com/', { headers: { 'User-Agent': UA } });
    const jar = {};
    for (const c of getSetCookies(res)) {
      const kv = String(c).split(';')[0];
      const i = kv.indexOf('=');
      if (i > 0) jar[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
    }
    if (jar.buvid3) {
      anonBuvid = `buvid3=${jar.buvid3}; buvid4=${jar.buvid4 || ''}; b_nut=${jar.b_nut || ''}`;
      anonBuvidAt = Date.now();
      return anonBuvid;
    }
  } catch (_) {
    /* ignore */
  }
  return anonBuvid;
}

/* ------------------------------- Bilibili：用户登录态 ------------------------------- */

let biliSession = { cookies: {}, refreshToken: '', user: null, savedAt: 0 };

function biliFilePath() {
  return path.join(DATA_DIR, 'bili.enc');
}

function biliEncKey() {
  return crypto.createHash('sha256').update('vidseek-bili:' + sessionSecret).digest();
}

function encryptJson(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', biliEncKey(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

function decryptJson(b64) {
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 29) throw new Error('bad ciphertext');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const d = crypto.createDecipheriv('aes-256-gcm', biliEncKey(), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(enc), d.final()]).toString('utf8'));
}

function loadBiliSession() {
  try {
    const raw = fs.readFileSync(biliFilePath(), 'utf8').trim();
    if (!raw) return;
    const s = decryptJson(raw);
    if (s && s.cookies && typeof s.cookies === 'object') {
      biliSession = {
        cookies: s.cookies,
        refreshToken: s.refreshToken || '',
        user: s.user || null,
        savedAt: Number(s.savedAt) || 0,
      };
      console.log('[bili] 已加载 B 站登录态：' + (biliSession.user && biliSession.user.uname ? biliSession.user.uname : '未知用户'));
    }
  } catch (_) {
    /* 没有保存的登录态或无法解密（例如 SITE_PASSWORD 已更换），忽略 */
  }
}

function saveBiliSession() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(biliFilePath(), encryptJson(biliSession), { mode: 0o600 });
  } catch (e) {
    console.error('[bili] 保存 B 站登录态失败：', e.message);
  }
}

function clearBiliSession() {
  biliSession = { cookies: {}, refreshToken: '', user: null, savedAt: 0 };
  try {
    fs.unlinkSync(biliFilePath());
  } catch (_) {
    /* ignore */
  }
}

function cookieStrFromMap(map) {
  return Object.entries(map || {})
    .filter(([k, v]) => k && v !== '' && v != null)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function biliCookieHeader() {
  let s = cookieStrFromMap(biliSession.cookies);
  if (!biliSession.cookies.buvid3) {
    const anon = await getAnonBuvid();
    if (anon) s = s ? s + '; ' + anon : anon;
  }
  return s;
}

function biliPublicState() {
  return {
    loggedIn: Boolean(biliSession.cookies && biliSession.cookies.SESSDATA),
    user: biliSession.user || null,
    savedAt: biliSession.savedAt || 0,
  };
}

async function biliApi(url, opts = {}) {
  let res;
  try {
    res = await fetchWithTimeout(
      url,
      { headers: { ...BILI_HEADERS, ...(opts.cookie ? { Cookie: opts.cookie } : {}) } },
      opts.timeoutMs || 12000
    );
  } catch (_) {
    throw new HttpError(504, 'BILI_TIMEOUT', '连接 Bilibili 超时，请稍后重试');
  }
  let j = null;
  try {
    j = await res.json();
  } catch (_) {
    /* ignore */
  }
  return { res, j };
}

async function biliNavUser(cookie) {
  try {
    const { res, j } = await biliApi('https://api.bilibili.com/x/web-interface/nav', { cookie });
    if (!res.ok || !j) return null;
    const d = j.data || {};
    if (j.code !== 0 || !d.isLogin) return null;
    return {
      mid: Number(d.mid) || 0,
      uname: String(d.uname || ''),
      face: String(d.face || ''),
    };
  } catch (_) {
    return null;
  }
}

/* ------------------------------- Bilibili：搜索 ------------------------------- */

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
    duration: 0,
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
    const cookie = await getAnonBuvid(attempt > 0);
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

    // 412 / 403 多为风控，刷新指纹后重试一次
    if (res.status === 412 || res.status === 403) {
      anonBuvid = '';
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
      anonBuvid = '';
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

/* ------------------------------- Bilibili：扫码登录 ------------------------------- */

async function biliQrStart() {
  const cookie = await getAnonBuvid();
  const { res, j } = await biliApi(
    'https://passport.bilibili.com/x/passport-login/web/qrcode/generate?source=main-fe-header&go_url=' +
      encodeURIComponent('https://www.bilibili.com/'),
    { cookie }
  );
  if (!res.ok || !j || j.code !== 0 || !j.data || !j.data.qrcode_key || !j.data.url) {
    throw new HttpError(502, 'BILI_QR_FAIL', '获取 B 站登录二维码失败，请稍后重试');
  }
  return { key: String(j.data.qrcode_key), url: String(j.data.url) };
}

async function biliQrPoll(key) {
  if (!/^[A-Za-z0-9]{16,64}$/.test(key)) throw new HttpError(400, 'BAD_KEY', '二维码参数无效');
  const cookie = await biliCookieHeader();
  const { res, j } = await biliApi(
    'https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=' +
      encodeURIComponent(key) +
      '&source=main-fe-header',
    { cookie }
  );
  if (!res.ok || !j) throw new HttpError(502, 'BILI_POLL_FAIL', '查询扫码状态失败，请稍后重试');
  if (j.code !== 0) return { status: 'waiting', message: j.message || '等待扫码' };

  const d = j.data || {};
  if (d.code === 86101) return { status: 'waiting', message: '请使用 B 站手机客户端扫码' };
  if (d.code === 86090) return { status: 'scanned', message: '已扫码，请在手机上确认登录' };
  if (d.code === 86038) return { status: 'expired', message: '二维码已过期，请点击刷新' };
  if (d.code !== 0) return { status: 'waiting', message: '等待扫码' };

  // 登录成功：从 Set-Cookie 中提取凭据
  const jar = {};
  for (const c of getSetCookies(res)) {
    const kv = String(c).split(';')[0];
    const i = kv.indexOf('=');
    if (i > 0) {
      const k = kv.slice(0, i).trim();
      const v = kv.slice(i + 1).trim();
      if (k && v) jar[k] = v;
    }
  }
  if (!jar.SESSDATA) return { status: 'error', message: '登录失败：未获取到登录凭据，请重试' };

  const merged = { ...biliSession.cookies, ...jar };
  const user = await biliNavUser(cookieStrFromMap(merged));
  if (!user) return { status: 'error', message: '登录校验失败，请重试' };

  biliSession = {
    cookies: merged,
    refreshToken: String(d.refresh_token || ''),
    user,
    savedAt: Date.now(),
  };
  saveBiliSession();
  console.log('[bili] 用户已登录：' + user.uname + '（mid ' + user.mid + '）');
  return { status: 'confirmed', message: '登录成功', user };
}

/* ------------------------------- Bilibili：站内 DASH 播放 ------------------------------- */

const QN_DESC = {
  127: '8K 超高清',
  126: '杜比视界',
  125: 'HDR 真彩',
  120: '4K 超清',
  116: '1080P 60帧',
  112: '1080P+ 高码率',
  80: '1080P 高清',
  74: '720P 60帧',
  64: '720P 高清',
  32: '480P 清晰',
  16: '360P 流畅',
  6: '240P 极速',
};

const PLAY_TTL = 2 * 3600 * 1000;
const PLAY_MAX = 40;
const playSessions = new Map(); // token -> session
const segInfoCache = new Map(); // baseUrl -> { at, info }

function prunePlaySessions() {
  const now = Date.now();
  for (const [t, s] of playSessions) {
    if (now - s.lastAccess > PLAY_TTL) playSessions.delete(t);
  }
  while (playSessions.size > PLAY_MAX) {
    let oldestKey = null;
    let oldestAt = Infinity;
    for (const [t, s] of playSessions) {
      if (s.lastAccess < oldestAt) {
        oldestAt = s.lastAccess;
        oldestKey = t;
      }
    }
    if (!oldestKey) break;
    playSessions.delete(oldestKey);
  }
  for (const [k, v] of segInfoCache) {
    if (now - v.at > 30 * 60 * 1000) segInfoCache.delete(k);
  }
}

/**
 * 解析 fMP4 开头的 sidx box，得到 SegmentBase 所需的 indexRange 与 Initialization range。
 * 典型顺序：ftyp, moov, sidx, moof, mdat
 */
function parseSidxInfo(buf) {
  let off = 0;
  while (off + 8 <= buf.length) {
    let size = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    let header = 8;
    if (size === 1) {
      if (off + 16 > buf.length) break;
      // 64 位 largesize
      const hi = buf.readUInt32BE(off + 8);
      const lo = buf.readUInt32BE(off + 12);
      size = hi * 4294967296 + lo;
      header = 16;
    } else if (size === 0) {
      size = buf.length - off;
    }
    if (size < header) break;
    if (type === 'sidx') {
      if (off === 0) return null; // sidx 之前没有 ftyp/moov，不合法
      return { initRange: `0-${off - 1}`, indexRange: `${off}-${off + size - 1}` };
    }
    if (type === 'moof' || type === 'mdat') break;
    off += size;
  }
  return null;
}

async function getSegInfo(sess, stream) {
  if (sess.seg && sess.seg[stream.key]) return sess.seg[stream.key];
  const cacheKey = stream.baseUrl;
  const hit = segInfoCache.get(cacheKey);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) {
    if (!sess.seg) sess.seg = {};
    sess.seg[stream.key] = hit.info;
    return hit.info;
  }

  const urls = [stream.baseUrl, ...(stream.backupUrl || [])];
  for (const u of urls) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(u, {
        headers: { ...BILI_CDN_HEADERS, Range: 'bytes=0-32767' },
        signal: ctrl.signal,
        redirect: 'follow',
      });
      if (!res.ok || !res.body) {
        try {
          res.body && (await res.body.cancel());
        } catch (_) {
          /* ignore */
        }
        continue;
      }
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      while (total < 32768) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(Buffer.from(value));
          total += value.length;
        }
      }
      try {
        await reader.cancel();
      } catch (_) {
        /* ignore */
      }
      const info = parseSidxInfo(Buffer.concat(chunks));
      if (info) {
        if (!sess.seg) sess.seg = {};
        sess.seg[stream.key] = info;
        segInfoCache.set(cacheKey, { at: Date.now(), info });
        return info;
      }
    } catch (_) {
      /* 尝试下一个备用地址 */
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function pickVideoStreams(dash) {
  const byQn = new Map();
  for (const v of dash.video || []) {
    if (!v) continue;
    const qn = Number(v.id) || 0;
    if (!qn) continue;
    const urls = [v.baseUrl || v.base_url, ...(v.backupUrl || v.backup_url || [])].filter(Boolean);
    if (!urls.length) continue;
    const codecid = Number(v.codecid) || 0;
    // 浏览器兼容性优先：AVC(7) > HEVC(12) > AV1(13)
    const score = codecid === 7 ? 3 : codecid === 12 ? 2 : codecid === 13 ? 1 : 0;
    const prev = byQn.get(qn);
    if (prev && prev.score >= score) continue;
    byQn.set(qn, {
      score,
      stream: {
        key: 'v' + qn,
        id: qn,
        width: Number(v.width) || 0,
        height: Number(v.height) || 0,
        codecs: String(v.codecs || ''),
        codecid,
        bandwidth: Number(v.bandwidth) || 0,
        mime: String(v.mimeType || v.mime_type || 'video/mp4'),
        baseUrl: urls[0],
        backupUrl: urls.slice(1),
      },
    });
  }
  const out = {};
  for (const [qn, item] of byQn) out['v' + qn] = item.stream;
  return out;
}

function pickAudioStream(dash) {
  const list = (dash.audio || [])
    .filter((a) => a && (a.baseUrl || a.base_url))
    .map((a) => {
      const urls = [a.baseUrl || a.base_url, ...(a.backupUrl || a.backup_url || [])].filter(Boolean);
      return {
        id: Number(a.id) || 30280,
        codecs: String(a.codecs || ''),
        bandwidth: Number(a.bandwidth) || 0,
        mime: String(a.mimeType || a.mime_type || 'audio/mp4'),
        baseUrl: urls[0],
        backupUrl: urls.slice(1),
      };
    })
    .filter((a) => a.baseUrl);
  if (!list.length) return null;
  const mp4a = list.filter((a) => /mp4a/i.test(a.codecs)).sort((x, y) => y.bandwidth - x.bandwidth);
  const pick = mp4a[0] || list.sort((x, y) => y.bandwidth - x.bandwidth)[0];
  return { ...pick, key: 'a' + pick.id };
}

async function biliPlay(bvidRaw, pageRaw) {
  const bvid = String(bvidRaw || '').trim();
  if (!/^BV[0-9A-Za-z]{8,16}$/.test(bvid)) throw new HttpError(400, 'BAD_BVID', '视频编号无效');
  if (!biliSession.cookies.SESSDATA) throw new HttpError(401, 'BILI_NOT_LOGGED_IN', '请先登录 B 站账号');
  const page = Math.max(1, Math.min(parseInt(pageRaw, 10) || 1, 9999));
  const cookie = await biliCookieHeader();

  // 1. 视频信息与分 P 列表
  const view = await biliApi('https://api.bilibili.com/x/web-interface/view?bvid=' + bvid, { cookie });
  if (!view.j) throw new HttpError(502, 'BILI_VIEW_FAIL', '获取视频信息失败，请稍后重试');
  if (view.j.code !== 0) {
    const c = view.j.code;
    if (c === -101) {
      clearBiliSession();
      throw new HttpError(401, 'BILI_NOT_LOGGED_IN', 'B 站登录已失效，请重新扫码登录');
    }
    if (c === -400 || c === -404) throw new HttpError(404, 'BILI_NOT_FOUND', '视频不存在或已被删除');
    if (c === 62002 || c === 62004 || c === 62012) {
      throw new HttpError(403, 'BILI_UNAVAILABLE', '该视频暂不可观看（可能为私密、付费或地区限制）');
    }
    throw new HttpError(502, 'BILI_VIEW_FAIL', view.j.message || '获取视频信息失败');
  }

  const info = view.j.data || {};
  const rawPages = Array.isArray(info.pages) ? info.pages : [];
  const pages = rawPages.map((p) => ({
    page: Number(p.page) || 0,
    cid: Number(p.cid) || 0,
    part: String(p.part || ''),
    duration: Number(p.duration) || 0,
  }));
  const selected = pages.find((p) => p.page === page) || (page === 1 ? pages[0] : null);
  if (!selected || !selected.cid) throw new HttpError(404, 'BILI_PAGE_NOT_FOUND', '找不到对应的分 P');

  // 2. 播放地址（DASH）
  const playUrl =
    'https://api.bilibili.com/x/player/playurl?bvid=' +
    encodeURIComponent(bvid) +
    '&cid=' +
    selected.cid +
    '&qn=127&fnval=4048&fnver=0&fourk=1&platform=pc&high_quality=1';
  const play = await biliApi(playUrl, { cookie });
  if (!play.j) throw new HttpError(502, 'BILI_PLAY_FAIL', '获取播放地址失败，请稍后重试');
  if (play.j.code === -101) {
    clearBiliSession();
    throw new HttpError(401, 'BILI_NOT_LOGGED_IN', 'B 站登录已失效，请重新扫码登录');
  }
  if (play.j.code !== 0) {
    const c = play.j.code;
    if (c === 87007 || c === 87008) {
      throw new HttpError(403, 'BILI_CHARGE', '该视频为充电专属内容，暂不支持站内播放');
    }
    throw new HttpError(502, 'BILI_PLAY_FAIL', play.j.message || `获取播放地址失败（${c}）`);
  }

  const d = play.j.data || {};
  const dash = d.dash;
  if (!dash || !Array.isArray(dash.video) || !dash.video.length) {
    throw new HttpError(502, 'BILI_PLAY_FAIL', '该视频暂不支持站内播放（可能是付费、充电或地区限制内容）');
  }

  const videos = pickVideoStreams(dash);
  const audio = pickAudioStream(dash);
  const keys = Object.keys(videos).sort((a, b) => videos[b].id - videos[a].id);
  if (!keys.length || !audio) {
    throw new HttpError(502, 'BILI_PLAY_FAIL', '该视频暂不支持站内播放（未获取到可用的音视频流）');
  }

  // 画质中文名：优先使用接口返回的 accept_description
  const acceptDesc = {};
  const aq = Array.isArray(d.accept_quality) ? d.accept_quality : [];
  const ad = Array.isArray(d.accept_description) ? d.accept_description : [];
  aq.forEach((q, i) => {
    acceptDesc[Number(q)] = String(ad[i] || '');
  });
  for (const k of keys) {
    const v = videos[k];
    v.desc = acceptDesc[v.id] || QN_DESC[v.id] || (v.height ? v.height + 'P' : '清晰度 ' + v.id);
  }

  // 默认画质：1080P（80）优先，否则选最高可用
  const defaultQuality = videos['v80'] ? 'v80' : keys[0];

  const token = crypto.randomBytes(16).toString('hex');
  const sess = {
    token,
    bvid,
    cid: selected.cid,
    page: selected.page,
    title: String(info.title || ''),
    owner: String((info.owner && info.owner.name) || ''),
    cover: String(info.pic || ''),
    duration: Number(info.duration) || selected.duration || 0,
    pages,
    video: videos,
    audio,
    defaultQuality,
    seg: {},
    createdAt: Date.now(),
    lastAccess: Date.now(),
  };
  playSessions.set(token, sess);
  prunePlaySessions();

  const publicVideo = keys.map((k) => {
    const v = videos[k];
    return {
      key: v.key,
      id: v.id,
      desc: v.desc,
      width: v.width,
      height: v.height,
      codecs: v.codecs,
      bandwidth: v.bandwidth,
      mime: v.mime,
    };
  });

  return {
    token,
    bvid,
    cid: sess.cid,
    page: sess.page,
    title: sess.title,
    owner: sess.owner,
    cover: sess.cover,
    duration: sess.duration,
    pages,
    video: publicVideo,
    audio: { key: audio.key, codecs: audio.codecs, bandwidth: audio.bandwidth, mime: audio.mime },
    defaultQuality,
  };
}

function xmlEsc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildMpd(token, sess, v, a, segV, segA, baseOverride) {
  const dur = Math.max(1, Math.ceil(Number(sess.duration) || 1));
  const base = baseOverride || `/api/bili/stream/${token}/`;
  const w = v.width || 1920;
  const h = v.height || 1080;
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" mediaPresentationDuration="PT${dur}S" minBufferTime="PT2S" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011">\n` +
    '  <Period id="0" start="PT0S">\n' +
    `    <AdaptationSet id="0" contentType="video" mimeType="video/mp4" segmentAlignment="true" startWithSAP="1" maxWidth="${w}" maxHeight="${h}">\n` +
    `      <Representation id="${xmlEsc(v.key)}" mimeType="video/mp4" codecs="${xmlEsc(v.codecs)}" width="${w}" height="${h}" bandwidth="${v.bandwidth || 1000000}" sar="1:1">\n` +
    `        <BaseURL>${base}${xmlEsc(v.key)}</BaseURL>\n` +
    `        <SegmentBase indexRange="${segV.indexRange}" timescale="1000">\n` +
    `          <Initialization range="${segV.initRange}"/>\n` +
    '        </SegmentBase>\n' +
    '      </Representation>\n' +
    '    </AdaptationSet>\n' +
    '    <AdaptationSet id="1" contentType="audio" mimeType="audio/mp4" segmentAlignment="true" startWithSAP="1" lang="und">\n' +
    `      <Representation id="${xmlEsc(a.key)}" mimeType="audio/mp4" codecs="${xmlEsc(a.codecs)}" bandwidth="${a.bandwidth || 128000}" audioSamplingRate="48000">\n` +
    `        <BaseURL>${base}${xmlEsc(a.key)}</BaseURL>\n` +
    `        <SegmentBase indexRange="${segA.indexRange}" timescale="1000">\n` +
    `          <Initialization range="${segA.initRange}"/>\n` +
    '        </SegmentBase>\n' +
    '      </Representation>\n' +
    '    </AdaptationSet>\n' +
    '  </Period>\n' +
    '</MPD>\n'
  );
}

async function serveMpd(req, res, url, token) {
  const sess = playSessions.get(token);
  if (!sess || Date.now() - sess.lastAccess > PLAY_TTL) {
    if (sess) playSessions.delete(token);
    throw new HttpError(404, 'SESSION_EXPIRED', '播放会话已过期，请重新打开视频');
  }
  let q = String(url.searchParams.get('q') || '').trim();
  if (!/^v\d{2,3}$/.test(q) || !sess.video[q]) q = sess.defaultQuality;
  const v = sess.video[q];
  const a = sess.audio;
  if (!v || !a) throw new HttpError(404, 'NO_QUALITY', '所选清晰度不可用');

  const [segV, segA] = await Promise.all([getSegInfo(sess, v), getSegInfo(sess, a)]);
  if (!segV || !segA) throw new HttpError(502, 'BILI_SEG_FAIL', '获取视频分片信息失败，请稍后重试');

  sess.lastAccess = Date.now();
  const xml = buildMpd(token, sess, v, a, segV, segA);
  res.writeHead(200, {
    ...securityHeaders(req),
    'Content-Type': 'application/dash+xml; charset=utf-8',
    'Content-Length': Buffer.byteLength(xml),
    'Cache-Control': 'no-store',
  });
  res.end(req.method === 'HEAD' ? undefined : xml);
}

async function proxyBiliStream(req, res, token, key) {
  const sess = playSessions.get(token);
  if (!sess || Date.now() - sess.lastAccess > PLAY_TTL) {
    if (sess) playSessions.delete(token);
    throw new HttpError(404, 'SESSION_EXPIRED', '播放会话已过期，请重新打开视频');
  }
  const stream = sess.video[key]
    || (sess.audio && sess.audio.key === key ? sess.audio : null)
    || (sess.progressive && sess.progressive.key === key ? sess.progressive : null);
  if (!stream) throw new HttpError(404, 'NO_STREAM', '所选清晰度不存在');
  sess.lastAccess = Date.now();

  const range = String(req.headers.range || '').trim();
  const safeRange = /^bytes=\d*-\d*$/.test(range) ? range : '';
  const headers = { ...(sess.source === 'youtube' ? YT_CDN_HEADERS : BILI_CDN_HEADERS) };
  if (safeRange) headers.Range = safeRange;

  const urls = [stream.baseUrl, ...(stream.backupUrl || [])];
  const ctrl = new AbortController();
  let clientGone = false;
  const onClose = () => {
    clientGone = true;
    ctrl.abort();
  };
  res.on('close', onClose);

  let upstream = null;
  for (const u of urls) {
    if (clientGone) break;
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(u, { headers, signal: ctrl.signal, redirect: 'follow' });
      clearTimeout(timer);
      if (r.status === 200 || r.status === 206) {
        upstream = r;
        break;
      }
      try {
        r.body && (await r.body.cancel());
      } catch (_) {
        /* ignore */
      }
    } catch (_) {
      clearTimeout(timer);
      if (clientGone) break;
    }
  }

  if (!upstream) {
    res.off('close', onClose);
    if (clientGone || res.writableEnded) return;
    throw new HttpError(502, 'BILI_CDN_FAIL', '视频流加载失败，请稍后重试');
  }

  const out = {
    ...securityHeaders(req),
    'Content-Type': stream.mime || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=600',
  };
  for (const h of ['content-length', 'content-range', 'last-modified', 'etag']) {
    const val = upstream.headers.get(h);
    if (val) out[h] = val;
  }

  res.writeHead(upstream.status, out);
  if (req.method === 'HEAD') {
    try {
      upstream.body && (await upstream.body.cancel());
    } catch (_) {
      /* ignore */
    }
    res.off('close', onClose);
    res.end();
    return;
  }
  if (!upstream.body) {
    res.off('close', onClose);
    res.end();
    return;
  }

  const nodeStream = Readable.fromWeb(upstream.body);
  nodeStream.on('error', () => {
    try {
      res.destroy();
    } catch (_) {
      /* ignore */
    }
  });
  res.on('close', () => {
    try {
      nodeStream.destroy();
    } catch (_) {
      /* ignore */
    }
  });
  nodeStream.pipe(res);
}

/* ------------------------------- YouTube ------------------------------- */

function ytError(res, j) {
  const err = (j && j.error) || {};
  const reason = (err.errors && err.errors[0] && err.errors[0].reason) || err.status || '';
  const msg = String(err.message || '');

  if (res.status === 400 && (/keyInvalid/i.test(reason) || /API key not valid/i.test(msg))) {
    return new HttpError(400, 'YT_KEY_INVALID', 'YouTube API Key 无效，请检查服务器环境变量 YOUTUBE_API_KEY 或管理员后台填写的 Key');
  }
  if (res.status === 403 && /quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(reason)) {
    return new HttpError(429, 'YT_QUOTA', 'YouTube API 今日配额已用完，请明天再试，或换一个 API Key');
  }
  if (res.status === 403 && /accessNotConfigured/i.test(reason)) {
    return new HttpError(403, 'YT_API_DISABLED', '请先在 Google Cloud 项目中启用 YouTube Data API v3');
  }
  if (res.status === 403 && /ipRefererBlocked/i.test(reason)) {
    return new HttpError(
      403,
      'YT_KEY_RESTRICTED',
      'API Key 设置了来源/IP 限制：服务器调用不带 Referer，请在 Google Cloud 中把本站服务器出口 IP 加入允许列表'
    );
  }
  return new HttpError(
    502,
    'YT_ERROR',
    'YouTube 搜索失败' + (msg ? `：${msg.slice(0, 120)}` : `（HTTP ${res.status}）`)
  );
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
    embed: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&modestbranding=1&playsinline=1',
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
  const ids = rawItems
    .map((it) => it && it.id && it.id.videoId)
    .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(String(id || '')));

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

/* --------------------- YouTube 站内播放（Innertube） --------------------- */

const YT_INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const YT_KEY_ANDROID = 'AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w';
const YT_KEY_IOS = 'AIzaSyB-63vPrdThhKuerbB2N_l7Kwwcxj6yUAc';
const YT_EMBED_ORIGIN = 'https://www.youtube.com/';
const YT_PLAYER_CLIENTS = [
  {
    name: 'ANDROID_VR',
    clientName: 'ANDROID_VR',
    clientVersion: '1.60.19',
    clientId: 28,
    ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
    extra: { androidSdkVersion: 30, osName: 'Android', osVersion: '12L', deviceModel: 'eureka-user' },
  },
  {
    name: 'IOS',
    clientName: 'IOS',
    clientVersion: '19.45.4',
    clientId: 5,
    apiKey: YT_KEY_IOS,
    ua: 'com.google.ios.youtube/19.45.4 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)',
    extra: { deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.1.0.22B83' },
  },
  {
    name: 'IOS_MUSIC',
    clientName: 'IOS',
    clientVersion: '7.27.52',
    clientId: 26,
    apiKey: YT_KEY_IOS,
    ua: 'com.google.ios.youtube/7.27.52 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)',
    extra: { deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.1.0.22B83' },
  },
  {
    name: 'ANDROID',
    clientName: 'ANDROID',
    clientVersion: '19.44.38',
    clientId: 3,
    apiKey: YT_KEY_ANDROID,
    ua: 'com.google.android.youtube/19.44.38 (Linux; U; Android 11) gzip',
    extra: { androidSdkVersion: 30, osName: 'Android', osVersion: '11' },
  },
  {
    name: 'ANDROID_MUSIC',
    clientName: 'ANDROID',
    clientVersion: '7.27.52',
    clientId: 21,
    apiKey: YT_KEY_ANDROID,
    ua: 'com.google.android.apps.youtube.music/7.27.52 (Linux; U; Android 11) gzip',
    extra: { androidSdkVersion: 30, osName: 'Android', osVersion: '11' },
  },
  {
    name: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER',
    clientName: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER',
    clientVersion: '2.0',
    clientId: 85,
    ua: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
    thirdParty: true,
    needsPlayback: true,
  },
  {
    name: 'WEB_EMBEDDED_PLAYER',
    clientName: 'WEB_EMBEDDED_PLAYER',
    clientVersion: '1.20241202.07.00',
    clientId: 56,
    ua: UA,
    thirdParty: true,
    needsPlayback: true,
  },
  {
    name: 'VISIONOS',
    clientName: 'VISIONOS',
    clientVersion: '1.0.1',
    clientId: 101,
    apiKey: YT_KEY_IOS,
    ua: 'com.google.ios.youtube/1.0.1 (Apple Vision Pro; U; CPU OS 17_0 like Mac OS X)',
  },
  {
    name: 'TVHTML5',
    clientName: 'TVHTML5',
    clientVersion: '7.20241201.18.00',
    clientId: 7,
    ua: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
    needsPlayback: true,
  },
  {
    name: 'MWEB',
    clientName: 'MWEB',
    clientVersion: '2.20241202.07.00',
    clientId: 2,
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    needsPlayback: true,
  },
  {
    name: 'WEB',
    clientName: 'WEB',
    clientVersion: '1.20241202.07.00',
    clientId: 1,
    ua: UA,
  },
]; 
const ytPlayFailCache = new Map(); // videoId -> { at, reason }
const ytMetaCache = { visitorData: '', visitorAt: 0, sts: 0, stsAt: 0 };

async function ytGetVisitorData() {
  if (ytMetaCache.visitorData && Date.now() - ytMetaCache.visitorAt < 30 * 60 * 1000) return ytMetaCache.visitorData;
  try {
    const r = await fetchWithTimeout('https://www.youtube.com/', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    }, 10000);
    const html = await r.text();
    const m = /"VISITOR_DATA":"([^"]+)"/.exec(html);
    if (m && m[1]) {
      ytMetaCache.visitorData = m[1];
      ytMetaCache.visitorAt = Date.now();
      return m[1];
    }
  } catch (_) {
    /* ignore */
  }
  return '';
}

async function ytGetSignatureTimestamp(id) {
  if (ytMetaCache.sts && Date.now() - ytMetaCache.stsAt < 30 * 60 * 1000) return ytMetaCache.sts;
  try {
    const r = await fetchWithTimeout('https://www.youtube.com/embed/' + encodeURIComponent(id), {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    }, 10000);
    const html = await r.text();
    const m = /"signatureTimestamp":(\d+)/.exec(html);
    if (m && m[1]) {
      ytMetaCache.sts = Number(m[1]);
      ytMetaCache.stsAt = Date.now();
      return ytMetaCache.sts;
    }
  } catch (_) {
    /* ignore */
  }
  return 0;
}

function ytFormatUrl(f) {
  if (f && typeof f.url === 'string' && /^https:\/\//.test(f.url)) return f.url;
  if (f && typeof f.signatureCipher === 'string') {
    try {
      const q = new URLSearchParams(f.signatureCipher);
      const u = q.get('url') || '';
      // 带 s 签名的流需要 player JS 解混淆，此处仅接受无签名混淆的地址
      if (!q.get('s') && /^https:\/\//.test(u)) return u;
    } catch (_) {
      /* ignore */
    }
  }
  return '';
}

function ytRangeStr(r) {
  if (!r) return '';
  if (typeof r === 'string') return r;
  if (typeof r === 'object' && r.start !== undefined && r.end !== undefined) {
    return String(r.start) + '-' + String(r.end);
  }
  return '';
}

function ytParseFormat(f, keyPrefix) {
  const url = ytFormatUrl(f);
  if (!url) return null;
  const mimeFull = String(f.mimeType || f.type || '');
  const mime = mimeFull.split(';')[0].trim();
  const cm = /codecs="([^"]+)"/.exec(mimeFull);
  const codecs = cm ? cm[1] : '';
  const bitrate = Number(f.bitrate) || 0;
  const height = Number(f.height) || 0;
  const width = Number(f.width) || 0;
  const itag = Number(f.itag) || 0;
  return {
    key: keyPrefix + itag + '_' + bitrate,
    baseUrl: url,
    mime,
    codecs,
    bitrate,
    bandwidth: bitrate,
    width,
    height,
    qualityLabel: String(f.qualityLabel || ''),
    initRange: ytRangeStr(f.initRange),
    indexRange: ytRangeStr(f.indexRange),
    contentLength: Number(f.contentLength) || 0,
    isProgressive: /^video\//.test(mime) && (Boolean(f.audioChannels) || /mp4a|opus|vorbis/i.test(codecs) || itag === 18),
    isVideo: /^video\//.test(mime),
    isAudio: /^audio\//.test(mime),
  };
}

async function ytRequestPlayer(id, c) {
  const client = {
    clientName: c.clientName,
    clientVersion: c.clientVersion,
    hl: 'en',
    ...(c.extra || {}),
  };
  const visitor = await ytGetVisitorData();
  if (visitor) client.visitorData = visitor;
  const body = {
    videoId: id,
    context: { client },
    contentCheckOk: true,
    racyCheckOk: true,
  };
  if (c.thirdParty) body.context.thirdParty = { embedUrl: YT_EMBED_ORIGIN };
  if (c.needsPlayback) {
    const sts = await ytGetSignatureTimestamp(id);
    body.playbackContext = {
      contentPlaybackContext: {
        html5Preference: 'HTML5_PREF_WANTS',
        ...(sts ? { signatureTimestamp: sts } : {}),
      },
    };
  }

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': c.ua,
    'X-YouTube-Client-Name': String(c.clientId),
    'X-YouTube-Client-Version': c.clientVersion,
    'X-Goog-Api-Format-Version': '1',
    'Accept-Language': 'en-US,en;q=0.9',
    ...(visitor ? { 'X-Goog-Visitor-Id': visitor } : {}),
  };
  if (c.clientName === 'WEB_EMBEDDED_PLAYER' || c.clientName === 'MWEB' || c.clientName === 'WEB') {
    headers.Origin = 'https://www.youtube.com';
    headers.Referer = 'https://www.youtube.com/';
  }

  const res = await fetchWithTimeout(
    'https://www.youtube.com/youtubei/v1/player?key=' + (c.apiKey || YT_INNERTUBE_KEY) + '&prettyPrint=false',
    {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    },
    10000
  );
  if (!res.ok) {
    let snippet = '';
    try {
      snippet = (await res.text()).replace(/\s+/g, ' ').slice(0, 100);
    } catch (_) {
      /* ignore */
    }
    throw new Error('HTTP ' + res.status + (snippet ? ':' + snippet : ''));
  }
  return res.json();
}

function ytBuildSession(id, j, clientName) {
  const sd = j && j.streamingData;
  if (!sd) return null;
  const raw = [...(sd.formats || []), ...(sd.adaptiveFormats || [])];
  const parsed = raw.map((f) => ytParseFormat(f, 'yt')).filter(Boolean);
  if (!parsed.length) return null;

  const progressive = parsed.find((f) => f.isProgressive && f.mime === 'video/mp4')
    || parsed.find((f) => f.isProgressive);

  const videoMap = new Map();
  for (const f of parsed) {
    if (!f.isVideo || f.isProgressive || !f.initRange || !f.indexRange) continue;
    const q = f.height || (f.qualityLabel ? parseInt(f.qualityLabel, 10) || 0 : 0);
    const prev = videoMap.get(q);
    if (!prev || f.bitrate > prev.bitrate) videoMap.set(q, { ...f, key: 'v' + q });
  }
  const videos = [...videoMap.values()].sort((a, b) => a.height - b.height);
  const audios = parsed
    .filter((f) => f.isAudio && f.initRange && f.indexRange)
    .sort((a, b) => b.bitrate - a.bitrate);
  const audio = audios[0] || null;
  if (videos.length && audio) {
    const token = crypto.randomBytes(16).toString('hex');
    const sess = {
      source: 'youtube',
      token,
      mode: 'dash',
      duration: Number(j.videoDetails && j.videoDetails.lengthSeconds) || 0,
      title: String((j.videoDetails && j.videoDetails.title) || '').slice(0, 200),
      client: clientName,
      video: {},
      audio: { ...audio, key: 'a0' },
      defaultQuality: '',
      lastAccess: Date.now(),
    };
    for (const v of videos) sess.video[v.key] = v;
    sess.defaultQuality = (sess.video.v1080 && 'v1080') || (sess.video.v720 && 'v720')
      || videos[videos.length - 1].key;
    return {
      token,
      mode: 'dash',
      title: sess.title,
      client: clientName,
      defaultQuality: sess.defaultQuality,
      video: videos.map((v) => ({ key: v.key, id: v.height, desc: (v.qualityLabel || (v.height + 'P')) })),
      sess,
    };
  }
  if (progressive) {
    const token = crypto.randomBytes(16).toString('hex');
    const sess = {
      source: 'youtube',
      token,
      mode: 'progressive',
      duration: Number(j.videoDetails && j.videoDetails.lengthSeconds) || 0,
      title: String((j.videoDetails && j.videoDetails.title) || '').slice(0, 200),
      client: clientName,
      progressive: { ...progressive, key: 'p0' },
      video: {},
      audio: null,
      defaultQuality: 'p0',
      lastAccess: Date.now(),
    };
    return {
      token,
      mode: 'progressive',
      title: sess.title,
      client: clientName,
      defaultQuality: 'p0',
      video: [{ key: 'p0', id: 360, desc: progressive.qualityLabel || '360P' }],
      sess,
    };
  }
  return null;
}

async function ytPlay(id) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id || ''))) {
    throw new HttpError(400, 'BAD_VIDEO_ID', '无效的视频 ID');
  }
  const fail = ytPlayFailCache.get(id);
  if (fail && Date.now() - fail.at < 3 * 60 * 1000) {
    const err = new HttpError(502, 'YT_PLAY_BLOCKED', fail.reason || 'YouTube 暂时拒绝提供播放流，请稍后重试');
    err.detail = fail.detail || [];
    throw err;
  }

  const diagnostics = [];
  let lastReason = 'YouTube 未返回可用播放流';
  let loginRequired = false;
  for (const c of YT_PLAYER_CLIENTS) {
    try {
      const j = await ytRequestPlayer(id, c);
      const ps = (j && j.playabilityStatus) || {};
      const built = ps.status === 'OK' ? ytBuildSession(id, j, c.name) : null;
      if (built) {
        playSessions.set(built.token, built.sess);
        prunePlaySessions();
        const out = { ...built };
        delete out.sess;
        return out;
      }
      const st = String(ps.status || 'NO_STATUS');
      const rs = String(ps.reason || '');
      const sd = (j && j.streamingData) || {};
      const nfmt = (sd.formats || []).length + (sd.adaptiveFormats || []).length;
      if (st === 'LOGIN_REQUIRED' || /not a bot|sign in/i.test(rs)) loginRequired = true;
      if (st !== 'OK' || nfmt === 0) {
        lastReason = rs || st || '不可播放';
      } else if (!built) {
        lastReason = '无可直连流（可能为 SABR-only 或需 PO Token）';
      }
      diagnostics.push(c.name + '=' + st + (rs ? ':' + rs.slice(0, 50) : '') + (nfmt ? ' formats=' + nfmt : ''));
    } catch (e) {
      diagnostics.push(c.name + '=ERR:' + String((e && e.message) || 'ERR').slice(0, 140));
    }
  }
  const reason = loginRequired
    ? 'YouTube 当前网络要求登录验证，暂无法获取免登录播放流'
    : 'YouTube 暂未提供可播放的视频流（' + lastReason.slice(0, 80) + '）';
  ytPlayFailCache.set(id, { at: Date.now(), reason, detail: diagnostics });
  if (ytPlayFailCache.size > 200) {
    const now = Date.now();
    for (const [k, v] of ytPlayFailCache) if (now - v.at > 5 * 60 * 1000) ytPlayFailCache.delete(k);
  }
  console.log('[yt-play] ' + id + ' 失败：' + diagnostics.join(' | '));
  const err = new HttpError(502, 'YT_PLAY_BLOCKED', reason);
  err.detail = diagnostics;
  throw err;
}

function serveYtMpd(req, res, url, token) {
  const sess = playSessions.get(token);
  if (!sess || sess.source !== 'youtube' || Date.now() - sess.lastAccess > PLAY_TTL) {
    if (sess) playSessions.delete(token);
    throw new HttpError(404, 'SESSION_EXPIRED', '播放会话已过期，请重新打开视频');
  }
  let q = String(url.searchParams.get('q') || '').trim();
  if (!sess.video[q]) q = sess.defaultQuality;
  const v = sess.video[q];
  const a = sess.audio;
  if (!v || !a) throw new HttpError(404, 'NO_QUALITY', '所选清晰度不可用');
  sess.lastAccess = Date.now();

  const xml = buildMpd(
    token,
    sess,
    v,
    a,
    { indexRange: v.indexRange, initRange: v.initRange },
    { indexRange: a.indexRange, initRange: a.initRange },
    `/api/yt/stream/${token}/`
  );
  res.writeHead(200, {
    ...securityHeaders(req),
    'Content-Type': 'application/dash+xml; charset=utf-8',
    'Content-Length': Buffer.byteLength(xml),
    'Cache-Control': 'no-store',
  });
  res.end(req.method === 'HEAD' ? undefined : xml);
}

/* ------------------------------- API 路由 ------------------------------- */

async function handleApi(req, res, url, ip) {
  const pathname = url.pathname;
  const method = req.method;

  /* -------- 公开接口 -------- */

  if (pathname === '/api/health') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    return sendJson(req, res, 200, { ok: true, time: new Date().toISOString() });
  }

  if (pathname === '/api/auth/status') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    return sendJson(req, res, 200, {
      authed: isAuthed(req),
      bili: biliPublicState(),
      passwordManagedByEnv,
    });
  }

  if (pathname === '/api/auth/login') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    requireSameOrigin(req);
    rateLimit('login', ip, 20, 10 * 60 * 1000);

    const wait = loginLockRemaining(ip);
    if (wait > 0) {
      throw new HttpError(429, 'LOGIN_LOCKED', `密码错误次数过多，请 ${Math.ceil(wait / 60)} 分钟后再试`, {
        'Retry-After': String(wait),
      });
    }

    const body = await readJson(req, 2048);
    const pw = String(body.password || '');
    if (!pw || pw.length > 200 || !verifyPassword(pw)) {
      await sleep(350);
      const f = recordLoginFail(ip);
      audit(req, 'auth.login_failed', { locked: Boolean(f.lockedUntil && f.lockedUntil > Date.now()) });
      if (f.lockedUntil && f.lockedUntil > Date.now()) {
        throw new HttpError(429, 'LOGIN_LOCKED', '密码错误次数过多，请 15 分钟后再试', {
          'Retry-After': String(Math.ceil(FAIL_LOCK / 1000)),
        });
      }
      const left = Math.max(0, FAIL_MAX - f.count);
      throw new HttpError(401, 'BAD_PASSWORD', `访问密码不正确（还可尝试 ${left} 次）`);
    }

    clearLoginFails(ip);
    audit(req, 'auth.login_success');
    const token = signSession(AUTH_TTL_MS, req);
    return sendJson(req, res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, token, Math.floor(AUTH_TTL_MS / 1000)) });
  }

  /* -------- 以下接口均需登录 -------- */

  if (!isAuthed(req)) throw new HttpError(401, 'UNAUTHORIZED', '请先输入访问密码');
  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') {
    throw new HttpError(405, 'METHOD_NOT_ALLOWED', '不支持的请求方法');
  }
  if (method === 'POST') requireSameOrigin(req);

  // 播放流代理（dash.js 会发出较多 Range 请求，单独限速）
  let m;
  if ((m = /^\/api\/(bili|yt)\/stream\/([a-f0-9]{32})\/(v\d{2,4}|a\d{3,6}|yt\d+_\d+|a0|p0)$/.exec(pathname))) {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    rateLimit('stream', ip, 1200, 60 * 1000);
    return proxyBiliStream(req, res, m[2], m[3]);
  }

  if ((m = /^\/api\/bili\/mpd\/([a-f0-9]{32})\.mpd$/.exec(pathname))) {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    rateLimit('mpd', ip, 120, 60 * 1000);
    return serveMpd(req, res, url, m[1]);
  }

  if ((m = /^\/api\/yt\/mpd\/([a-f0-9]{32})\.mpd$/.exec(pathname))) {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    rateLimit('mpd', ip, 120, 60 * 1000);
    return serveYtMpd(req, res, url, m[1]);
  }

  rateLimit('api', ip, 600, 60 * 1000);

  if (pathname === '/api/auth/logout') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    audit(req, 'auth.logout');
    return sendJson(req, res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
  }

  if (pathname === '/api/admin/audit') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    return sendJson(req, res, 200, { events: readAudit(30) });
  }

  if (pathname === '/api/auth/revoke') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    rotateSessionKey();
    audit(req, 'auth.revoke_other_sessions');
    const token = signSession(AUTH_TTL_MS, req);
    return sendJson(req, res, 200, { ok: true, bili: biliPublicState() }, { 'Set-Cookie': sessionCookie(req, token, Math.floor(AUTH_TTL_MS / 1000)) });
  }

  if (pathname === '/api/auth/password') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    if (passwordManagedByEnv) {
      throw new HttpError(403, 'PASSWORD_MANAGED_BY_ENV', '当前访问密码由部署平台环境变量 SITE_PASSWORD 管理，请到平台修改后重新部署');
    }
    rateLimit('password', ip, 5, 15 * 60 * 1000);
    const body = await readJson(req, 2048);
    const oldPw = String(body.oldPassword || '');
    const newPw = String(body.newPassword || '');
    if (!verifyPassword(oldPw)) {
      await sleep(350);
      audit(req, 'auth.password_change_failed');
      throw new HttpError(401, 'BAD_PASSWORD', '当前访问密码不正确');
    }
    if (newPw.length < 8 || newPw.length > 128) {
      throw new HttpError(400, 'WEAK_PASSWORD', '新密码长度需在 8 ~ 128 个字符之间');
    }
    if (newPw === oldPw) throw new HttpError(400, 'SAME_PASSWORD', '新密码不能与当前密码相同');

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPw, salt, 32).toString('hex');
    passwordVerifier = { type: 'scrypt', salt, hash };
    // 先轮换会话密钥（同时用新密钥重新加密 B站登录态），再写入新的密码校验信息
    rotateSessionKey();
    try {
      fs.writeFileSync(
        path.join(DATA_DIR, 'auth.json'),
        JSON.stringify({ salt, hash, sessionSecret, updatedAt: new Date().toISOString() }, null, 2),
        { mode: 0o600 }
      );
    } catch (e) {
      console.error('[auth] 保存新密码失败：', e.message);
      throw new HttpError(500, 'SAVE_FAILED', '保存新密码失败，请检查数据目录权限');
    }
    // 修改密码属于高危操作，同时清空 B站登录态，要求重新扫码确认账号归属
    clearBiliSession();
    clearLoginFails(ip);
    audit(req, 'auth.password_changed');
    const token = signSession(AUTH_TTL_MS, req);
    return sendJson(req, res, 200, { ok: true, bili: biliPublicState() }, { 'Set-Cookie': sessionCookie(req, token, Math.floor(AUTH_TTL_MS / 1000)) });
  }

  if (pathname === '/api/search') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    const q = cleanQuery(url.searchParams.get('q'));
    const source = url.searchParams.get('source') || 'bilibili';
    if (source !== 'bilibili') throw new HttpError(400, 'BAD_SOURCE', '不支持的搜索源');
    const page = Math.min(Math.max(parseInt(url.searchParams.get('page'), 10) || 1, 1), 50);
    const data = await searchBilibili(q, page);
    return sendJson(req, res, 200, data);
  }

  if (pathname === '/api/youtube') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    const q = cleanQuery(url.searchParams.get('q'));
    const token = String(url.searchParams.get('pageToken') || '').slice(0, 512);
    const key = String(req.headers['x-yt-key'] || '').trim().slice(0, 128) || ENV_YT_KEY;
    if (!key) throw new HttpError(400, 'NO_YT_KEY', '未配置 YouTube API Key');
    const data = await searchYoutube(q, token, key);
    return sendJson(req, res, 200, data);
  }

  if (pathname === '/api/bili/qr/start') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    rateLimit('bili-qr', ip, 12, 60 * 1000);
    const data = await biliQrStart();
    audit(req, 'bili.qr_started');
    return sendJson(req, res, 200, data);
  }

  if (pathname === '/api/bili/qr/poll') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    rateLimit('bili-poll', ip, 120, 60 * 1000);
    const key = String(url.searchParams.get('key') || '');
    const data = await biliQrPoll(key);
    if (data.status === 'confirmed') {
      audit(req, 'bili.login_success', { mid: data.user && data.user.mid });
    }
    return sendJson(req, res, 200, data);
  }

  if (pathname === '/api/bili/logout') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    audit(req, 'bili.logout');
    clearBiliSession();
    return sendJson(req, res, 200, { ok: true });
  }

  if (pathname === '/api/bili/play') {
    if (method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 POST 请求');
    rateLimit('bili-play', ip, 60, 60 * 1000);
    const body = await readJson(req, 4096);
    const data = await biliPlay(body.bvid, body.p);
    return sendJson(req, res, 200, data);
  }

  if (pathname === '/api/yt/play') {
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '仅支持 GET 请求');
    rateLimit('yt-play', ip, 30, 60 * 1000);
    const data = await ytPlay(url.searchParams.get('id'));
    return sendJson(req, res, 200, data);
  }

  throw new HttpError(404, 'NOT_FOUND', '接口不存在');
}

/* ------------------------------- 静态资源 ------------------------------- */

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
  '.map': 'application/json; charset=utf-8',
};

const LOGIN_FILES = new Set(['/login.html', '/login.js', '/login.css']);

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      ...securityHeaders(req),
      'Content-Type': 'text/plain; charset=utf-8',
      Allow: 'GET, HEAD',
    });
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
  if (pathname.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  const authed = isAuthed(req);
  if (LOGIN_FILES.has(pathname)) {
    if (authed) {
      redirect(res, '/');
      return;
    }
  } else if (!authed) {
    // 未登录：除登录页资源与 favicon 外，一律跳转到登录页
    if (pathname !== '/favicon.svg') {
      redirect(res, '/login.html');
      return;
    }
  }

  // 禁止访问隐藏文件
  if (pathname.split('/').some((seg) => seg.startsWith('.') && seg.length > 1)) {
    res.writeHead(404, { ...securityHeaders(req), 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { ...securityHeaders(req), 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { ...securityHeaders(req), 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const inVendor = filePath.startsWith(path.join(PUBLIC_DIR, 'vendor') + path.sep);
    const cacheControl = ext === '.html' ? 'no-cache' : inVendor ? 'public, max-age=86400' : 'public, max-age=300';

    res.writeHead(200, {
      ...securityHeaders(req),
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': cacheControl,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      try {
        res.destroy();
      } catch (_) {
        /* ignore */
      }
    });
    stream.pipe(res);
  });
}

/* ------------------------------- 启动 ------------------------------- */

function start() {
  initAuth();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  loadBiliSession();
  setInterval(prunePlaySessions, 10 * 60 * 1000).unref();

  const server = http.createServer(async (req, res) => {
    const ip = clientIp(req);
    try {
      let url;
      try {
        url = new URL(req.url, 'http://localhost');
      } catch (_) {
        throw new HttpError(400, 'BAD_REQUEST', '请求地址无效');
      }
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url, ip);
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
      sendJson(
        req,
        res,
        isHttp ? err.status : 500,
        {
          error: {
            code: isHttp ? err.code : 'INTERNAL',
            message: isHttp ? err.message : '服务器内部错误，请稍后重试',
            ...(isHttp && err.detail ? { detail: err.detail } : {}),
          },
        },
        isHttp && err.headers ? err.headers : undefined
      );
    }
  });

  server.headersTimeout = 20000;
  server.requestTimeout = 60000;
  server.keepAliveTimeout = 65000;

  server.on('clientError', (err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });

  process.on('unhandledRejection', (err) => {
    console.error('[unhandledRejection]', err && err.stack ? err.stack : err);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VidSeek v2 is running at http://localhost:${PORT}`);
  });
  return server;
}

module.exports = {
  initAuth,
  loadBiliSession,
  handleApi,
  serveStatic,
  securityHeaders,
  isAuthed,
  signSession,
  verifyPassword,
  parseSidxInfo,
  buildMpd,
  getSegInfo,
  playSessions,
  setBiliSession: (s) => { biliSession = s; },
  biliPublicState,
  readAudit,
};

if (require.main === module) start();

