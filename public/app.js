/* VidSeek 前端逻辑 */
(function () {
  'use strict';

  /* ------------------------------ 图标 ------------------------------ */

  var ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="17" r="2"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    'chevron-left': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg>',
    'chevron-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 6 6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.2v13.6a1 1 0 0 0 1.52.85l11.1-6.8a1 1 0 0 0 0-1.7L8.52 4.35A1 1 0 0 0 7 5.2Z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z"/><path d="M12 10v4.2M12 17h.01"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9 12 3.5Z"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v6c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a9 9 0 0 1 9-9h1a8 8 0 0 1 8 8Z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-3.8 3.9-6 8-6s7.2 2.2 8 6"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5"/><path d="M4 4v4.5h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.3L20 15.5"/><path d="M20 20v-4.5h-4.5"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/></svg>'
  };

  function svgIcon(name) {
    var span = document.createElement('span');
    span.className = 'ico';
    span.innerHTML = ICONS[name] || '';
    return span;
  }

  /* ------------------------------ DOM ------------------------------ */

  function $(sel) { return document.querySelector(sel); }

  var searchPanel = $('#search-panel');
  var searchForm = $('#search-form');
  var searchInput = $('#search-input');
  var sourceSeg = $('#source-seg');
  var chipsEl = $('#chips');
  var exploreEl = $('#explore');
  var resultsEl = $('#results');
  var resultsTitle = $('#results-title');
  var resultsSub = $('#results-sub');
  var ytNotice = $('#yt-notice');
  var noticeYtLink = $('#notice-yt-link');
  var sourceErrors = $('#source-errors');
  var grid = $('#grid');
  var gridEmpty = $('#grid-empty');
  var emptyTitle = $('#empty-title');
  var emptyDesc = $('#empty-desc');
  var loadMoreWrap = $('#load-more-wrap');
  var loadMoreBtn = $('#load-more');
  var endNote = $('#end-note');
  var toastEl = $('#toast');

  var theaterEl = $('#theater');
  var theaterPanel = theaterEl.querySelector('.theater-panel');
  var theaterFrame = $('#theater-frame');
  var theaterTitle = $('#theater-title');
  var theaterSrc = $('#theater-src');
  var theaterMeta = $('#theater-meta');
  var theaterQuality = $('#theater-quality');
  var theaterPrev = $('#theater-prev');
  var theaterNext = $('#theater-next');

  var playerNative = $('#player-native');
  var theaterVideo = $('#theater-video');
  var playerStatus = $('#player-status');
  var playerStatusText = $('#player-status-text');
  var qualityBar = $('#quality-bar');
  var qualityOptions = $('#quality-options');
  var qualityTip = $('#quality-tip');

  var collectionEl = $('#collection');
  var collectionToggle = $('#collection-toggle');
  var collectionTitle = $('#collection-title');
  var collectionCount = $('#collection-count');
  var collectionBody = $('#collection-body');
  var collectionAuto = $('#collection-auto');

  var btnAdmin = $('#btn-admin');
  var adminEl = $('#admin');
  var adminTabs = adminEl.querySelectorAll('.admin-tabs [data-tab]');
  var adminSections = adminEl.querySelectorAll('[data-panel]');
  var qrBox = $('#qr-box');
  var qrCode = $('#qr-code');
  var qrMask = $('#qr-mask');
  var qrMaskText = $('#qr-mask-text');
  var qrStatus = $('#qr-status');
  var qrRefresh = $('#qr-refresh');
  var biliLogoutBtn = $('#bili-logout');
  var loginUser = $('#login-user');
  var passwordManagedNotice = $('#password-managed-notice');
  var passwordChangeBox = $('#password-change-box');
  var oldPwInput = $('#old-pw-input');
  var newPwInput = $('#new-pw-input');
  var pwSaveBtn = $('#pw-save-btn');
  var pwStatus = $('#pw-status');
  var btnRevoke = $('#btn-revoke');
  var auditList = $('#audit-list');

  var keyInput = $('#yt-key-input');
  var keyStatus = $('#yt-key-status');
  var keySaveBtn = $('#yt-key-save');
  var keyTestBtn = $('#yt-key-test');
  var keyClearBtn = $('#yt-key-clear');
  var keyToggleBtn = $('#yt-key-toggle');

  /* ------------------------------ 工具 ------------------------------ */

  var LS_KEY = 'vidseek.ytKey';
  var LS_RECENT = 'vidseek.recent';
  var LS_SOURCE = 'vidseek.source';
  var SUGGESTIONS = ['音乐现场', '科技评测', '纪录片', '美食制作', '游戏实况', '旅行 vlog'];

  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* ignore */ } }

  function getYtKey() { return lsGet(LS_KEY).trim(); }
  function setYtKey(k) { lsSet(LS_KEY, String(k || '').trim()); }

  function getRecent() {
    try {
      var arr = JSON.parse(lsGet(LS_RECENT) || '[]');
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 8) : [];
    } catch (e) { return []; }
  }
  function saveRecent(q) {
    var arr = getRecent().filter(function (x) { return x !== q; });
    arr.unshift(q);
    lsSet(LS_RECENT, JSON.stringify(arr.slice(0, 8)));
    renderChips();
  }

  function fmtCount(n) {
    n = Number(n) || 0;
    if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '亿';
    if (n >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
    return String(n);
  }

  function fmtSeconds(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  }

  function parseDurationText(str) {
    var parts = String(str || '').split(':').map(Number);
    if (!parts.length || parts.some(function (x) { return !isFinite(x); })) return 0;
    return parts.reduce(function (a, b) { return a * 60 + b; }, 0);
  }

  function fmtDuration(item) {
    var sec = item.durationText ? parseDurationText(item.durationText) : (Number(item.duration) || 0);
    return sec > 0 ? fmtSeconds(sec) : '';
  }

  function fmtDate(v) {
    if (!v) return '';
    var d = typeof v === 'number' ? new Date(v * 1000) : new Date(v);
    if (isNaN(d.getTime())) return '';
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff >= 0 && diff < 3600) return Math.max(1, Math.floor(diff / 60)) + ' 分钟前';
    if (diff >= 0 && diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    if (diff >= 0 && diff < 86400 * 30) return Math.floor(diff / 86400) + ' 天前';
    var y = d.getFullYear(), now = new Date().getFullYear();
    var md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return y === now ? md : y + '-' + md;
  }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 统一 API 请求：访问会话失效（UNAUTHORIZED）时跳回密码页
  function apiJson(url, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    return fetch(url, opts)
      .then(function (res) {
        return res
          .json()
          .catch(function () { return null; })
          .then(function (data) {
            if (res.status === 401 && data && data.error && data.error.code === 'UNAUTHORIZED') {
              location.href = '/login.html';
              throw new Error('访问会话已失效，请重新输入访问密码');
            }
            return { res: res, data: data };
          });
      });
  }

  /* ------------------------------ 状态 ------------------------------ */

  function emptySource() {
    return { items: [], page: 0, token: '', hasMore: true, total: 0, loaded: false, loading: false, error: null, needKey: false };
  }

  var state = {
    q: '',
    source: 'all',
    bili: emptySource(),
    yt: emptySource(),
    seq: 0
  };

  var theater = { list: [], index: -1, item: null };
  var lastFocus = null;

  // B站登录态与站内播放器状态
  var biliState = { loggedIn: false, user: null };
  var qr = { key: '', timer: null, seq: 0 };
  var player = {
    dash: null, token: '', seq: 0, quality: '', videoList: [],
    item: null, mode: 'embed', source: '', mpdBase: '/api/bili/mpd/', page: 1, playlistId: ''
  };
  // 合集 / 选集（B站分P、B站合集、YouTube 播放列表）
  var collection = {
    source: '', kind: '', title: '', playlistId: '', items: [], current: -1,
    seq: 0, total: 0, truncated: false, collapsed: false
  };
  var ytStarted = false;
  var ytPlPending = null; // 待加载的 YouTube 合集（等视频起播后再请求，避免拖慢起播）
  var LS_AUTO = 'vidseek.autoNext';
  var LS_QUALITY = 'vidseek.quality'; // 记住用户在 B站站内播放时选择的清晰度

  function isBusy() { return state.bili.loading || state.yt.loading; }

  function visibleItems() {
    if (state.source === 'bilibili') return state.bili.items;
    if (state.source === 'youtube') return state.yt.items;
    var out = [], b = state.bili.items, y = state.yt.items;
    var n = Math.max(b.length, y.length);
    for (var i = 0; i < n; i++) {
      if (b[i]) out.push(b[i]);
      if (y[i]) out.push(y[i]);
    }
    return out;
  }

  /* ------------------------------ 数据请求 ------------------------------ */

  function fetchBili(seq) {
    var s = state.bili;
    s.loading = true;
    s.error = null;
    var page = s.page + 1;
    var url = '/api/search?source=bilibili&q=' + encodeURIComponent(state.q) + '&page=' + page;

    return apiJson(url, { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (seq !== state.seq) return;
        if (!r.res.ok || !r.data) {
          throw new Error((r.data && r.data.error && r.data.error.message) || 'Bilibili 搜索失败');
        }
        if (r.data.error) throw new Error(r.data.error.message || 'Bilibili 搜索失败');
        s.items = s.items.concat(r.data.items || []);
        s.page = r.data.page || page;
        s.hasMore = Boolean(r.data.hasMore);
        s.total = r.data.total || 0;
        s.loaded = true;
      })
      .catch(function (err) {
        if (seq !== state.seq) return;
        s.loaded = true;
        s.error = (err && err.name === 'TypeError') ? '网络异常，无法连接服务器' : ((err && err.message) || 'Bilibili 搜索失败');
        if (s.items.length > 0) toast(s.error);
      })
      .then(function () {
        if (seq !== state.seq) return;
        s.loading = false;
        renderResults();
      });
  }

  function fetchYt(seq) {
    var s = state.yt;
    s.loading = true;
    s.error = null;
    var params = new URLSearchParams({ q: state.q });
    if (s.token) params.set('pageToken', s.token);
    var headers = { Accept: 'application/json' };
    var key = getYtKey();
    if (key) headers['x-yt-key'] = key;

    return apiJson('/api/youtube?' + params.toString(), { headers: headers })
      .then(function (r) {
        if (seq !== state.seq) return;
        var code = r.data && r.data.error && r.data.error.code;
        if (code === 'NO_YT_KEY') {
          s.needKey = true;
          s.loaded = true;
          s.hasMore = false;
          return;
        }
        if (!r.res.ok || !r.data) {
          throw new Error((r.data && r.data.error && r.data.error.message) || 'YouTube 搜索失败');
        }
        if (r.data.error) throw new Error(r.data.error.message || 'YouTube 搜索失败');
        var items = r.data.items || [];
        s.items = s.items.concat(items);
        s.token = r.data.nextPageToken || '';
        s.hasMore = Boolean(r.data.hasMore);
        s.total = r.data.total || 0;
        s.loaded = true;
        if (items.length === 0) s.hasMore = false;
      })
      .catch(function (err) {
        if (seq !== state.seq) return;
        s.loaded = true;
        s.error = (err && err.name === 'TypeError') ? '网络异常，无法连接服务器' : ((err && err.message) || 'YouTube 搜索失败');
        if (s.items.length > 0) toast(s.error);
      })
      .then(function () {
        if (seq !== state.seq) return;
        s.loading = false;
        renderResults();
      });
  }

  function loadMore() {
    if (!state.q) return;
    var seq = state.seq;
    var wantBili = state.source !== 'youtube';
    var wantYt = state.source !== 'bilibili';
    var started = false;

    if (wantBili && !state.bili.loading && state.bili.hasMore) {
      fetchBili(seq);
      started = true;
    }
    if (wantYt && !state.yt.loading && state.yt.hasMore) {
      fetchYt(seq);
      started = true;
    }
    if (started) renderResults();
  }

  function retrySource(src) {
    if (!state.q) return;
    var seq = state.seq;
    if (src === 'bilibili') {
      state.bili.error = null;
      fetchBili(seq);
    } else if (src === 'youtube') {
      state.yt.error = null;
      state.yt.needKey = false;
      fetchYt(seq);
    }
    renderResults();
  }

  /* ------------------------------ 搜索控制 ------------------------------ */

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.source && state.source !== 'all') p.set('source', state.source);
    var qs = p.toString();
    try {
      history.replaceState(null, '', qs ? '?' + qs : location.pathname);
    } catch (e) { /* ignore */ }
  }

  function scrollToResults() {
    var top = resultsEl.getBoundingClientRect().top + window.scrollY - 78;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function startSearch(q, source, opts) {
    opts = opts || {};
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if (!q) return;
    source = (source === 'bilibili' || source === 'youtube' || source === 'all') ? source : 'all';

    state.q = q;
    state.source = source;
    state.seq++;
    state.bili = emptySource();
    state.yt = emptySource();

    searchInput.value = q;
    saveRecent(q);
    syncUrl();
    renderSegmented();
    renderResults();
    loadMore();

    if (opts.scroll !== false) scrollToResults();
  }

  function setSource(src) {
    if (src !== 'bilibili' && src !== 'youtube' && src !== 'all') return;
    if (src === state.source) return;
    state.source = src;
    lsSet(LS_SOURCE, src === 'all' ? '' : src);
    if (state.q) {
      startSearch(state.q, src, { scroll: false });
    } else {
      syncUrl();
      renderSegmented();
    }
  }

  /* ------------------------------ 渲染 ------------------------------ */

  function renderSegmented() {
    var btns = sourceSeg.querySelectorAll('button[data-source]');
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute('data-source') === state.source;
      btns[i].classList.toggle('active', active);
      btns[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function makeChip(text, cls, iconName) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (cls ? ' ' + cls : '');
    b.title = text;
    if (iconName) b.appendChild(svgIcon(iconName));
    var span = document.createElement('span');
    span.textContent = text;
    b.appendChild(span);
    b.addEventListener('click', function () { startSearch(text, state.source); });
    return b;
  }

  function renderChips() {
    chipsEl.replaceChildren();
    var recent = getRecent();
    if (recent.length) {
      var lab = document.createElement('span');
      lab.className = 'chips-label';
      lab.textContent = '最近：';
      chipsEl.appendChild(lab);
      recent.slice(0, 5).forEach(function (q) { chipsEl.appendChild(makeChip(q, 'recent', 'clock')); });
    }
    var lab2 = document.createElement('span');
    lab2.className = 'chips-label';
    lab2.textContent = recent.length ? '试试：' : '热门探索：';
    chipsEl.appendChild(lab2);
    SUGGESTIONS.forEach(function (q) { chipsEl.appendChild(makeChip(q, '', 'spark')); });
  }

  function makeSkeleton() {
    var card = document.createElement('div');
    card.className = 'card skeleton';
    var thumb = document.createElement('div');
    thumb.className = 'sk-thumb';
    var body = document.createElement('div');
    body.className = 'sk-body';
    ['sk-line', 'sk-line w80', 'sk-line w50'].forEach(function (cls) {
      var l = document.createElement('div');
      l.className = cls;
      body.appendChild(l);
    });
    card.appendChild(thumb);
    card.appendChild(body);
    return card;
  }

  function makeCard(item, idx) {
    var card = document.createElement('article');
    card.className = 'card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', (item.source === 'bilibili' ? 'B站' : 'YouTube') + '：' + item.title);
    card.style.setProperty('--i', String(Math.min(idx, 11)));
    card.dataset.key = item.key;

    var thumb = document.createElement('div');
    thumb.className = 'card-thumb';
    if (item.cover) {
      var img = document.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.src = item.cover;
      img.addEventListener('error', function () {
        img.remove();
        thumb.classList.add('no-img');
      }, { once: true });
      thumb.appendChild(img);
    } else {
      thumb.classList.add('no-img');
    }

    var badge = document.createElement('span');
    badge.className = 'src-badge ' + (item.source === 'bilibili' ? 'bili' : 'yt');
    badge.textContent = item.source === 'bilibili' ? 'Bilibili' : 'YouTube';
    thumb.appendChild(badge);

    var dur = fmtDuration(item);
    if (dur) {
      var d = document.createElement('span');
      d.className = 'duration';
      d.textContent = dur;
      thumb.appendChild(d);
    }

    var play = document.createElement('span');
    play.className = 'thumb-play';
    play.innerHTML = ICONS.play;
    thumb.appendChild(play);

    var body = document.createElement('div');
    body.className = 'card-body';
    var title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = item.title;
    title.title = item.title;

    var meta = document.createElement('div');
    meta.className = 'card-meta';
    if (item.author) {
      var a = document.createElement('span');
      a.className = 'meta-author';
      a.textContent = item.author;
      meta.appendChild(a);
    }
    var v = document.createElement('span');
    v.className = 'meta-item';
    v.appendChild(svgIcon('eye'));
    var vt = document.createElement('span');
    vt.textContent = fmtCount(item.views);
    v.appendChild(vt);
    meta.appendChild(v);
    var dateText = fmtDate(item.date);
    if (dateText) {
      var dt = document.createElement('span');
      dt.className = 'meta-item';
      dt.textContent = dateText;
      meta.appendChild(dt);
    }

    body.appendChild(title);
    body.appendChild(meta);
    card.appendChild(thumb);
    card.appendChild(body);

    card.addEventListener('click', function () { openTheater(item); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTheater(item);
      }
    });
    return card;
  }

  function makeErrorBlock(d) {
    var box = document.createElement('div');
    box.className = 'source-error';
    box.appendChild(svgIcon('warn'));
    var div = document.createElement('div');
    var strong = document.createElement('strong');
    strong.textContent = d.name + ' 搜索失败';
    var p = document.createElement('p');
    p.textContent = d.msg;
    div.appendChild(strong);
    div.appendChild(p);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-ghost sm';
    btn.dataset.retry = d.src;
    btn.textContent = '重试';
    box.appendChild(div);
    box.appendChild(btn);
    return box;
  }

  function renderResults() {
    var hasQuery = Boolean(state.q);
    resultsEl.hidden = !hasQuery;
    exploreEl.hidden = hasQuery;
    searchPanel.classList.toggle('compact', hasQuery);
    if (!hasQuery) return;

    resultsTitle.textContent = '“' + state.q + '” 的搜索结果';

    var items = visibleItems();
    var busy = isBusy();
    var activeBili = state.source !== 'youtube';
    var activeYt = state.source !== 'bilibili';

    // 副标题
    var parts = [];
    if (activeBili) parts.push('B站 ' + state.bili.items.length + ' 条');
    if (activeYt && !state.yt.needKey) parts.push('YouTube ' + state.yt.items.length + ' 条');
    if (items.length) parts.push('已加载 ' + items.length + ' 个视频');
    else if (busy) parts.push('正在搜索…');
    resultsSub.textContent = parts.join(' · ');

    // YouTube 未配置 Key 提示
    var showYtNotice = activeYt && state.yt.needKey;
    ytNotice.hidden = !showYtNotice;
    if (showYtNotice) {
      noticeYtLink.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(state.q);
    }

    // 错误块
    sourceErrors.replaceChildren();
    var errDefs = [];
    if (activeBili && state.bili.error && state.bili.items.length === 0) {
      errDefs.push({ src: 'bilibili', name: 'Bilibili', msg: state.bili.error });
    }
    if (activeYt && state.yt.error && state.yt.items.length === 0) {
      errDefs.push({ src: 'youtube', name: 'YouTube', msg: state.yt.error });
    }
    errDefs.forEach(function (d) { sourceErrors.appendChild(makeErrorBlock(d)); });
    sourceErrors.hidden = errDefs.length === 0;

    // 网格
    if (items.length === 0 && busy) {
      var sk = [];
      for (var i = 0; i < 8; i++) sk.push(makeSkeleton());
      grid.replaceChildren.apply(grid, sk);
    } else if (items.length === 0) {
      grid.replaceChildren();
    } else {
      grid.replaceChildren.apply(grid, items.map(function (it, i) { return makeCard(it, i); }));
    }

    // 空状态
    var ytOnlyNoKey = state.source === 'youtube' && state.yt.needKey;
    var showEmpty = items.length === 0 && !busy && errDefs.length === 0 && !ytOnlyNoKey;
    gridEmpty.hidden = !showEmpty;
    if (showEmpty) {
      emptyTitle.textContent = '没有找到相关视频';
      emptyDesc.textContent = '换个关键词试试，或切换搜索来源。';
    }

    // 加载更多
    var more = (activeBili && state.bili.hasMore) || (activeYt && state.yt.hasMore);
    var showMoreArea = items.length > 0;
    loadMoreWrap.hidden = !showMoreArea;
    if (showMoreArea) {
      loadMoreBtn.hidden = !more;
      loadMoreBtn.disabled = busy;
      loadMoreBtn.classList.toggle('loading', busy);
      loadMoreBtn.querySelector('.lm-text').textContent = busy ? '正在加载…' : '加载更多';
      endNote.hidden = more || busy;
    }
  }

  /* ------------------------------ 弹层 ------------------------------ */

  function openModal(el) {
    lastFocus = document.activeElement;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    var focusable = el.querySelector('.settings-panel input, .theater-panel .icon-btn:not([disabled]), .settings-panel button:not([disabled]), .login-panel button:not([disabled])');
    if (focusable) {
      setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 80);
    }
  }

  function closeModal(el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.open')) document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- 管理员后台：账号与安全 ---------- */

  var adminTab = 'accounts';

  function setBiliState(b) {
    biliState = { loggedIn: Boolean(b && b.loggedIn), user: (b && b.user) || null };
    renderAdminBili();
  }

  function setQrStatus(text, cls) {
    qrStatus.textContent = text || '';
    qrStatus.className = 'qr-status' + (cls ? ' ' + cls : '');
  }

  function showQrMask(text) {
    qrMaskText.textContent = text || '';
    qrMask.hidden = false;
  }

  function stopQrPolling() {
    clearTimeout(qr.timer);
    qr.timer = null;
    qr.seq++;
    qr.key = '';
  }

  function renderAdminBili() {
    var logged = biliState.loggedIn;
    qrBox.hidden = logged;
    loginUser.hidden = !logged;
    qrRefresh.hidden = logged;
    biliLogoutBtn.hidden = !logged;
    if (logged) {
      var u = biliState.user || {};
      loginUser.replaceChildren();
      if (u.face) {
        var img = document.createElement('img');
        img.className = 'login-user-avatar';
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.src = u.face;
        img.addEventListener('error', function () { img.remove(); }, { once: true });
        loginUser.appendChild(img);
      }
      var info = document.createElement('div');
      info.className = 'login-user-info';
      var name = document.createElement('strong');
      name.textContent = u.uname || 'B站用户';
      var sub = document.createElement('span');
      sub.textContent = '已登录 · 可在站内直接播放账号权限内的高清画质';
      info.appendChild(name);
      info.appendChild(sub);
      loginUser.appendChild(info);
      setQrStatus('已登录 B站账号：' + (u.uname || ''), 'ok');
    }
  }

  function switchAdminTab(tab) {
    if (tab !== 'accounts' && tab !== 'youtube' && tab !== 'audit') tab = 'accounts';
    adminTab = tab;
    Array.prototype.forEach.call(adminTabs, function (b) {
      var active = b.getAttribute('data-tab') === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(adminSections, function (s) {
      s.hidden = s.getAttribute('data-panel') !== tab;
    });
    if (tab !== 'accounts') stopQrPolling();
    else if (adminEl.classList.contains('open') && !biliState.loggedIn) startQr();
    if (tab === 'audit') loadAudit();
  }

  function openAdmin(tab) {
    renderAdminBili();
    switchAdminTab(tab || 'accounts');
    openModal(adminEl);
  }

  function closeAdmin() {
    stopQrPolling();
    closeModal(adminEl);
    if (biliState.loggedIn && theaterEl.classList.contains('open') && player.item && player.item.source === 'bilibili' && player.mode === 'embed') {
      fillTheater();
    }
  }

  function startQr() {
    stopQrPolling();
    var seq = qr.seq;
    qrBox.classList.remove('scanned');
    qrMask.hidden = true;
    qrCode.replaceChildren();
    setQrStatus('正在获取二维码…', '');
    apiJson('/api/bili/qr/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: '{}'
    }).then(function (r) {
      if (seq !== qr.seq) return;
      if (!r.res.ok || !r.data || !r.data.key || !r.data.url) {
        throw new Error((r.data && r.data.error && r.data.error.message) || '获取二维码失败');
      }
      qr.key = r.data.key;
      var q = qrcode(0, 'M');
      q.addData(r.data.url);
      q.make();
      qrCode.innerHTML = q.createSvgTag({ cellSize: 8, margin: 16, scalable: true });
      setQrStatus('请使用 B站手机客户端扫码登录', '');
      scheduleQrPoll(seq, 1500);
    }).catch(function (err) {
      if (seq !== qr.seq) return;
      setQrStatus((err && err.message) || '获取二维码失败', 'err');
      showQrMask('获取失败，点此刷新');
    });
  }

  function scheduleQrPoll(seq, delay) {
    clearTimeout(qr.timer);
    qr.timer = setTimeout(function () { pollQr(seq); }, delay);
  }

  function pollQr(seq) {
    if (seq !== qr.seq || !qr.key || !adminEl.classList.contains('open') || adminTab !== 'accounts') return;
    apiJson('/api/bili/qr/poll?key=' + encodeURIComponent(qr.key), { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (seq !== qr.seq) return;
        if (!r.res.ok || !r.data) {
          throw new Error((r.data && r.data.error && r.data.error.message) || '查询扫码状态失败');
        }
        var d = r.data;
        if (d.status === 'confirmed') {
          stopQrPolling();
          setBiliState({ loggedIn: true, user: d.user });
          renderAdminBili();
          setQrStatus('登录成功，欢迎 ' + ((d.user && d.user.uname) || '') + '！', 'ok');
          toast('B站账号登录成功');
          if (theaterEl.classList.contains('open') && player.item && player.item.source === 'bilibili') fillTheater();
          return;
        }
        if (d.status === 'expired') {
          setQrStatus(d.message || '二维码已过期，请刷新', 'warn');
          showQrMask('二维码已过期，点此刷新');
          return;
        }
        if (d.status === 'error') {
          setQrStatus(d.message || '登录失败，请重试', 'err');
          showQrMask('登录失败，点此刷新');
          return;
        }
        if (d.status === 'scanned') {
          qrBox.classList.add('scanned');
          setQrStatus(d.message || '已扫码，请在手机上确认', 'info');
        }
        scheduleQrPoll(seq, 2000);
      })
      .catch(function (err) {
        if (seq !== qr.seq) return;
        setQrStatus((err && err.message) || '网络异常，稍后重试…', 'err');
        scheduleQrPoll(seq, 4000);
      });
  }

  function doBiliLogout() {
    biliLogoutBtn.disabled = true;
    apiJson('/api/bili/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: '{}'
    }).then(function (r) {
      if (!r.res.ok || (r.data && r.data.error)) {
        throw new Error((r.data && r.data.error && r.data.error.message) || '退出登录失败');
      }
      setBiliState({ loggedIn: false, user: null });
      toast('已退出 B站登录');
      renderAdminBili();
      if (adminTab === 'accounts') startQr();
    }).catch(function (err) {
      toast((err && err.message) || '退出登录失败');
    }).then(function () {
      biliLogoutBtn.disabled = false;
    });
  }

  function setPwStatus(text, cls) {
    pwStatus.textContent = text || '';
    pwStatus.className = 'key-status' + (cls ? ' ' + cls : '');
  }

  function changePassword() {
    var oldPw = oldPwInput.value;
    var newPw = newPwInput.value;
    if (!oldPw) { setPwStatus('请输入当前访问密码', 'err'); oldPwInput.focus(); return; }
    if (newPw.length < 8) { setPwStatus('新密码至少需要 8 个字符', 'err'); newPwInput.focus(); return; }
    pwSaveBtn.disabled = true;
    setPwStatus('正在更新…', 'info');
    apiJson('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw })
    }).then(function (r) {
      if (!r.res.ok || (r.data && r.data.error)) {
        throw new Error((r.data && r.data.error && r.data.error.message) || '修改密码失败');
      }
      oldPwInput.value = '';
      newPwInput.value = '';
      setPwStatus('密码已更新，其他设备的登录已注销，请重新扫码登录 B站', 'ok');
      toast('访问密码已更新');
      setBiliState((r.data && r.data.bili) || { loggedIn: false, user: null });
      renderAdminBili();
    }).catch(function (err) {
      setPwStatus((err && err.message) || '修改密码失败', 'err');
    }).then(function () {
      pwSaveBtn.disabled = false;
    });
  }

  function revokeOtherSessions() {
    if (!window.confirm('将轮换会话密钥并注销其他所有设备的访问会话；当前设备的 B站登录态会保留。确定继续？')) return;
    btnRevoke.disabled = true;
    apiJson('/api/auth/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: '{}'
    }).then(function (r) {
      if (!r.res.ok || (r.data && r.data.error)) {
        throw new Error((r.data && r.data.error && r.data.error.message) || '操作失败');
      }
      toast('已注销其他设备登录');
      setBiliState((r.data && r.data.bili) || { loggedIn: false, user: null });
      renderAdminBili();
    }).catch(function (err) {
      toast((err && err.message) || '操作失败');
    }).then(function () {
      btnRevoke.disabled = false;
    });
  }

  function loadAudit() {
    apiJson('/api/admin/audit', { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.res.ok || !r.data || !Array.isArray(r.data.events)) return;
        auditList.replaceChildren();
        var events = r.data.events;
        if (!events.length) {
          var empty = document.createElement('p');
          empty.className = 'admin-note';
          empty.textContent = '暂无安全日志';
          auditList.appendChild(empty);
          return;
        }
        events.forEach(function (ev) {
          var row = document.createElement('div');
          row.className = 'audit-row';
          var time = document.createElement('span');
          time.className = 'audit-time';
          try { time.textContent = new Date(ev.at).toLocaleString('zh-CN', { hour12: false }); } catch (e) { time.textContent = ev.at || ''; }
          var label = document.createElement('span');
          label.className = 'audit-event';
          label.textContent = ev.event || '';
          var ip = document.createElement('span');
          ip.className = 'audit-ip';
          ip.textContent = ev.ip || '';
          row.appendChild(time);
          row.appendChild(label);
          row.appendChild(ip);
          auditList.appendChild(row);
        });
      })
      .catch(function () { /* ignore */ });
  }

  /* ---------- 播放器 ---------- */

  function setQualityHint(html) { theaterQuality.innerHTML = html; }
  function biliLoginButtonHtml() { return '<button type="button" class="link-btn" data-action="admin-bili">在管理员后台扫码登录</button>'; }

  function showPlayerStatus(text, withSpinner) {
    playerStatusText.textContent = text || '';
    playerStatus.classList.toggle('with-spinner', Boolean(withSpinner));
    playerStatus.hidden = false;
  }
  function hidePlayerStatus() { playerStatus.hidden = true; }

  function destroyDash() {
    var old = player.dash;
    player.dash = null;
    if (old) {
      try { old.reset(); } catch (e) { /* ignore */ }
    }
    try { theaterVideo.pause(); } catch (e) { /* ignore */ }
    theaterVideo.removeAttribute('src');
    while (theaterVideo.firstChild) theaterVideo.removeChild(theaterVideo.firstChild);
    try { theaterVideo.load(); } catch (e) { /* ignore */ }
  }

  function teardownPlayer() {
    player.seq++;
    destroyDash();
    playerNative.hidden = true;
    theaterFrame.hidden = false;
    theaterFrame.src = 'about:blank';
    qualityBar.hidden = true;
    qualityOptions.replaceChildren();
    qualityTip.textContent = '';
    hidePlayerStatus();
    player.token = '';
    player.quality = '';
    player.videoList = [];
    player.mode = 'embed';
    player.source = '';
    player.mpdBase = '/api/bili/mpd/';
    player.page = 1;
    player.playlistId = '';
    ytStarted = false;
    if (ytPlPending) {
      clearTimeout(ytPlPending.timer);
      ytPlPending = null;
    }
  }

  function showEmbed(item, hintHtml) {
    player.mode = 'embed';
    qualityBar.hidden = true;
    playerNative.hidden = true;
    theaterFrame.hidden = false;
    var src = item.embed;
    if (item.source === 'youtube') {
      src += '&origin=' + encodeURIComponent(location.origin) + '&enablejsapi=1';
    }
    ytStarted = false;
    theaterFrame.src = src;
    if (item.source === 'youtube') renderYtQualityBar();
    setQualityHint(hintHtml);
    setTimeout(ytHandshake, 900);
  }

  // YouTube 嵌入播放器的清晰度由播放器内部设置控制，这里只展示当前清晰度与切换提示
  function renderYtQualityBar() {
    qualityBar.hidden = false;
    qualityOptions.replaceChildren();
    var chip = document.createElement('span');
    chip.className = 'quality-only';
    chip.textContent = '自动';
    qualityOptions.appendChild(chip);
    qualityTip.textContent = '清晰度可在播放器右下角齿轮设置中切换（嵌入播放器最高 1080P）';
  }

  function ytQualityLabel(q) {
    var map = {
      highres: '4K', hd2160: '2160P', hd1440: '1440P', hd1080: '1080P', hd720: '720P',
      large: '480P', medium: '360P', small: '240P', tiny: '144P'
    };
    return map[String(q || '')] || '';
  }

  function setYtQualityChip(q) {
    var label = ytQualityLabel(q);
    if (!label) return;
    var chip = qualityOptions.querySelector('.quality-only');
    if (chip) chip.textContent = label;
  }

  // 通知 YouTube 嵌入播放器开始上报状态（用于自动连播与同步合集高亮）
  function ytHandshake() {
    if (player.mode !== 'embed' || !player.item || player.item.source !== 'youtube') return;
    if (theaterFrame.hidden || !theaterFrame.src || theaterFrame.src === 'about:blank') return;
    try {
      theaterFrame.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 'vidseek', channel: 'widget' }),
        'https://www.youtube.com'
      );
    } catch (e) { /* ignore */ }
  }

  /* ---------- 合集 / 选集 ---------- */

  function resetCollection() {
    collection.seq++;
    collection.source = '';
    collection.kind = '';
    collection.title = '';
    collection.playlistId = '';
    collection.items = [];
    collection.current = -1;
    collection.total = 0;
    collection.truncated = false;
    player.playlistId = '';
    collectionEl.hidden = true;
    theaterPanel.classList.remove('has-collection');
    collectionBody.replaceChildren();
    collectionTitle.textContent = '';
    collectionCount.textContent = '';
  }

  function collectionDuration(it) {
    if (it.durationText) return it.durationText;
    return it.duration ? fmtSeconds(it.duration) : '';
  }

  function renderCollection() {
    if (!collection.items.length) {
      collectionEl.hidden = true;
      return;
    }
    collectionEl.hidden = false;
    theaterPanel.classList.add('has-collection');
    collectionEl.classList.toggle('collapsed', collection.collapsed);
    collectionToggle.setAttribute('aria-expanded', collection.collapsed ? 'false' : 'true');
    collectionTitle.textContent = collection.title || '合集';
    collectionTitle.title = collection.title || '';
    var unit = collection.kind === 'pages' ? ' P' : ' 集';
    var countText = '共 ' + (collection.total || collection.items.length) + unit;
    if (collection.truncated) countText += ' · 仅显示前 ' + collection.items.length + ' 集';
    collectionCount.textContent = countText;

    var frag = document.createDocumentFragment();
    var lastGroup = null;
    collection.items.forEach(function (it, idx) {
      var group = it.group || '';
      if (group && group !== lastGroup) {
        var gh = document.createElement('div');
        gh.className = 'collection-group';
        gh.textContent = group;
        frag.appendChild(gh);
      }
      if (group) lastGroup = group;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'collection-item' + (idx === collection.current ? ' active' : '');
      btn.dataset.idx = String(idx);
      btn.title = it.title || '';
      if (idx === collection.current) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', function () { selectCollectionItem(idx); });

      var num = document.createElement('span');
      num.className = 'ci-num';
      num.textContent = it.num != null ? String(it.num) : String(idx + 1);
      btn.appendChild(num);

      var main = document.createElement('span');
      main.className = 'ci-main';
      var t = document.createElement('span');
      t.className = 'ci-title';
      t.textContent = it.title || '（无标题）';
      main.appendChild(t);
      var sub = [];
      if (it.author) sub.push(it.author);
      if (sub.length) {
        var m = document.createElement('span');
        m.className = 'ci-meta';
        m.textContent = sub.join(' · ');
        main.appendChild(m);
      }
      btn.appendChild(main);

      if (idx === collection.current) {
        var playing = document.createElement('span');
        playing.className = 'ci-playing';
        playing.textContent = '播放中';
        btn.appendChild(playing);
      }
      var dur = collectionDuration(it);
      if (dur) {
        var d = document.createElement('span');
        d.className = 'ci-dur';
        d.textContent = dur;
        btn.appendChild(d);
      }
      frag.appendChild(btn);
    });
    collectionBody.replaceChildren(frag);

    // 将当前项滚动到列表可见区域（不影响外层弹层滚动）
    var active = collectionBody.querySelector('.collection-item.active');
    if (active) {
      var top = active.offsetTop - 34;
      var bottom = active.offsetTop + active.offsetHeight + 8;
      if (top < collectionBody.scrollTop) collectionBody.scrollTop = Math.max(0, top);
      else if (bottom > collectionBody.scrollTop + collectionBody.clientHeight) {
        collectionBody.scrollTop = bottom - collectionBody.clientHeight;
      }
    }
  }

  // B站：由 /api/bili/play 返回的 pages（分P）与 season（合集）构建选集面板
  function applyBiliCollection(data) {
    var curBvid = String(data.bvid || '');
    var curPage = Number(data.page) || 1;
    var pages = Array.isArray(data.pages) ? data.pages : [];
    var season = data.season && Array.isArray(data.season.items) && data.season.items.length > 1 ? data.season : null;
    var items = [];
    var kind = '';
    var title = '';
    var total = 0;
    var truncated = false;

    if (season) {
      kind = 'season';
      title = season.title || '合集';
      total = Number(season.total) || season.items.length;
      truncated = Boolean(season.truncated);
      var secs = {};
      season.items.forEach(function (ep) { if (ep.section) secs[ep.section] = 1; });
      var multiSec = Object.keys(secs).length > 1;
      var hasPages = pages.length > 1;
      if (hasPages) {
        pages.forEach(function (p) {
          items.push({
            bvid: curBvid, page: Number(p.page) || 1, num: Number(p.page) || 1,
            title: p.part || ('第 ' + p.page + ' P'), duration: Number(p.duration) || 0,
            group: '当前视频分P（共 ' + pages.length + ' P）'
          });
        });
      }
      var fallbackGroup = hasPages ? (season.title || '合集') : '';
      season.items.forEach(function (ep, i) {
        items.push({
          bvid: ep.bvid,
          page: 1,
          num: i + 1,
          title: ep.title || '（无标题）',
          duration: Number(ep.duration) || 0,
          cover: ep.cover || '',
          views: Number(ep.views) || 0,
          group: multiSec ? (ep.section || fallbackGroup) : fallbackGroup
        });
      });
    } else if (pages.length > 1) {
      kind = 'pages';
      title = '选集';
      total = pages.length;
      pages.forEach(function (p) {
        items.push({
          bvid: curBvid, page: Number(p.page) || 1, num: Number(p.page) || 1,
          title: p.part || ('第 ' + p.page + ' P'), duration: Number(p.duration) || 0
        });
      });
    }

    if (!items.length) {
      resetCollection();
      return;
    }

    var cur = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].bvid === curBvid && (items[i].page || 1) === curPage) { cur = i; break; }
    }
    if (cur < 0) {
      for (var j = 0; j < items.length; j++) {
        if (items[j].bvid === curBvid) { cur = j; break; }
      }
    }

    collection.source = 'bilibili';
    collection.kind = kind;
    collection.title = title;
    collection.playlistId = '';
    collection.items = items;
    collection.current = cur;
    collection.total = total;
    collection.truncated = truncated;
    renderCollection();
  }

  // YouTube：异步获取视频所属合集（播放列表）
  function loadYtCollection(item, seq) {
    var cseq = ++collection.seq;
    apiJson('/api/yt/playlist?id=' + encodeURIComponent(item.id), { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (seq !== player.seq || cseq !== collection.seq) return;
        if (player.item !== item) return;
        if (!r.res.ok || !r.data || !r.data.found) return;
        var d = r.data;
        if (!Array.isArray(d.items) || d.items.length < 2) return;
        var items = d.items.map(function (x) {
          return {
            source: 'youtube',
            id: x.id,
            key: 'youtube:' + x.id,
            title: x.title || '（无标题）',
            author: x.author || item.author || '',
            cover: x.cover || '',
            durationText: x.durationText || '',
            embed: 'https://www.youtube.com/embed/' + x.id + '?rel=0&modestbranding=1&playsinline=1'
          };
        });
        var cur = -1;
        items.forEach(function (x, i) { if (x.id === item.id) cur = i; });
        collection.source = 'youtube';
        collection.kind = 'yt';
        collection.title = d.title || '合集';
        collection.playlistId = d.playlistId || '';
        collection.items = items;
        collection.current = cur;
        collection.total = Number(d.total) || items.length;
        collection.truncated = Boolean(d.truncated);
        renderCollection();
      })
      .catch(function () { /* 无合集或获取失败不影响播放 */ });
  }

  // 等视频起播后再请求合集，避免与首帧加载争抢资源；2.5 秒兜底防止播放器不回报状态
  function scheduleYtCollection(item, seq) {
    if (ytPlPending) clearTimeout(ytPlPending.timer);
    var p = { item: item, seq: seq, done: false, timer: 0 };
    ytPlPending = p;
    p.timer = setTimeout(function () {
      if (p.done) return;
      p.done = true;
      if (ytPlPending === p) ytPlPending = null;
      if (seq === player.seq && player.item === item) loadYtCollection(item, seq);
    }, 2500);
  }

  function maybeStartYtCollection() {
    var p = ytPlPending;
    if (!p || p.done || !ytStarted) return;
    p.done = true;
    clearTimeout(p.timer);
    if (ytPlPending === p) ytPlPending = null;
    if (p.seq === player.seq && player.item === p.item) loadYtCollection(p.item, p.seq);
  }

  function selectCollectionItem(idx) {
    var it = collection.items[idx];
    if (!it || idx === collection.current) return;
    if (collection.kind === 'bilibili' || collection.kind === 'season' || collection.kind === 'pages') {
      if (player.item && it.bvid === player.item.id) {
        collection.current = idx;
        renderCollection();
        startNativePlay(player.item, it.page || 1);
      } else {
        collection.current = idx;
        renderCollection();
        playTheaterItem({
          source: 'bilibili',
          id: it.bvid,
          key: 'bilibili:' + it.bvid,
          title: it.title || '（无标题）',
          author: (player.item && player.item.author) || '',
          cover: it.cover || '',
          views: Number(it.views) || 0,
          duration: Number(it.duration) || 0,
          date: '',
          danmaku: 0
        });
      }
      return;
    }
    if (collection.kind === 'yt') {
      collection.current = idx;
      renderCollection();
      playTheaterItem(it);
    }
  }

  function playCollectionNext() {
    if (!collectionAuto.checked) return;
    if (!collection.items.length) return;
    if (collection.current < 0 || collection.current + 1 >= collection.items.length) return;
    selectCollectionItem(collection.current + 1);
  }

  function onTheaterVideoEnded() {
    if (player.mode !== 'native') return;
    if (collection.kind !== 'bilibili' && collection.kind !== 'season' && collection.kind !== 'pages') return;
    playCollectionNext();
  }

  // 接收 YouTube 嵌入播放器上报的播放状态
  function onYoutubeMessage(e) {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(String(e.origin || ''))) return;
    if (player.mode !== 'embed' || !player.item || player.item.source !== 'youtube') return;
    var d = e.data;
    if (typeof d === 'string') {
      try { d = JSON.parse(d); } catch (err) { return; }
    }
    if (!d || typeof d !== 'object') return;
    if (d.event === 'onStateChange') {
      var st = d.info;
      if (st === 1 || st === 2 || st === 3) { ytStarted = true; maybeStartYtCollection(); }
      if (st === 0) {
        ytStarted = false;
        playCollectionNext();
      }
      return;
    }
    if (d.event === 'infoDelivery' && d.info && typeof d.info === 'object') {
      var info = d.info;
      if (info.playerState === 1 || (Number(info.currentTime) || 0) > 0.5) {
        ytStarted = true;
        maybeStartYtCollection();
      }
      var qNow = info.playbackQuality || info.quality || '';
      if (qNow) setYtQualityChip(qNow);
      var vid = info.videoData && info.videoData.video_id;
      if (vid && collection.kind === 'yt' && player.item && vid !== player.item.id) {
        var idx = -1;
        collection.items.forEach(function (x, i) { if (x.id === vid) idx = i; });
        if (idx >= 0) {
          collection.current = idx;
          var ni = collection.items[idx];
          player.item = ni;
          theater.item = ni;
          renderTheaterHead(ni);
          renderCollection();
        }
      }
    }
  }

  function isMobileClient() {
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua)) return true;
    return !!(window.matchMedia && window.matchMedia('(max-width: 640px)').matches && (navigator.maxTouchPoints || 0) > 1);
  }

  function ytEmbedHint() {
    if (isMobileClient()) {
      return '<strong>手机端站内播放：</strong>YouTube 嵌入播放器使用手机浏览器里的 Google 登录态。请先在本手机浏览器打开 youtube.com 登录 Google 账号（并保持手机网络能访问 YouTube），再回来播放；若仍提示登录，多为手机浏览器拦截了第三方 Cookie：iPhone 请在 设置 → Safari 浏览器 关闭「阻止跨网站跟踪」，安卓请改用 Chrome 并允许第三方 Cookie，不要用微信/QQ 内置浏览器打开。';
    }
    return '<strong>站内播放：</strong>使用 YouTube 官方嵌入播放器，沿用浏览器中的 YouTube 登录态，无需跳转即可在站内直接观看。';
  }

  function handlePlayError(seq, err) {
    if (seq !== player.seq) return;
    var item = player.item;
    var msg = esc((err && err.message) || '播放失败');
    teardownPlayer();
    if (!item) return;
    if (item.source === 'youtube') {
      showEmbed(item, '<strong>YouTube 站内播放失败：</strong>' + msg + '，已切换为官方嵌入播放器。');
    } else {
      showEmbed(item, '<strong>站内播放失败：</strong>' + msg + '，已切换为官方嵌入播放器。如需站内 1080P，请 ' + biliLoginButtonHtml() + ' 后重试。');
    }
  }

  function renderQualityOptions() {
    qualityOptions.replaceChildren();
    var list = player.videoList || [];
    if (!list.length) {
      qualityBar.hidden = true;
      return;
    }
    qualityBar.hidden = false;
    if (list.length === 1) {
      var only = document.createElement('span');
      only.className = 'quality-only';
      only.textContent = list[0].desc || String(list[0].id);
      qualityOptions.appendChild(only);
    } else {
      list.forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'quality-btn' + (v.key === player.quality ? ' active' : '');
        b.dataset.q = v.key;
        b.textContent = v.desc || String(v.id);
        b.title = (v.width && v.height ? v.width + '×' + v.height + ' · ' : '') + Math.round((v.bandwidth || 0) / 1000) + ' kbps';
        b.addEventListener('click', function () { switchQuality(v.key); });
        qualityOptions.appendChild(b);
      });
    }
    qualityTip.textContent = player.source === 'youtube'
      ? '清晰度由 YouTube 公开视频流决定，无需登录'
      : '清晰度由 B站账号权限决定，会自动记住你的选择';
  }

  function initDash(seq, qKey, startTime, stayPaused) {
    if (seq !== player.seq) return;
    if (!window.dashjs || !window.dashjs.MediaPlayer) {
      handlePlayError(seq, new Error('播放组件加载失败，请刷新页面重试'));
      return;
    }
    destroyDash();
    player.quality = qKey;
    showPlayerStatus('正在缓冲视频…', true);
    var url = player.mpdBase + encodeURIComponent(player.token) + '.mpd?q=' + encodeURIComponent(qKey);
    var p = null;
    try {
      p = dashjs.MediaPlayer().create();
      try {
        p.updateSettings({
          debug: { logLevel: dashjs.Debug ? dashjs.Debug.LOG_LEVEL_NONE : 0 },
          streaming: {
            buffer: { fastSwitchEnabled: true, stableBufferTime: 12, bufferTimeAtTopQuality: 30 },
            abr: { initialBitrate: { audio: -1, video: -1 } }
          }
        });
      } catch (e) { /* 忽略不支持的设置项 */ }
      player.dash = p;
      p.on('canPlay', function () { if (player.dash === p) hidePlayerStatus(); });
      p.on('playbackStarted', function () { if (player.dash === p) hidePlayerStatus(); });
      p.on('playbackWaiting', function () { if (player.dash === p) showPlayerStatus('缓冲中…', true); });
      p.on('playbackStalled', function () { if (player.dash === p) showPlayerStatus('缓冲中…', true); });
      p.on('playbackError', function (e) {
        if (player.dash !== p) return;
        handlePlayError(seq, new Error((e && e.error && e.error.message) || '视频播放失败'));
      });
      p.on('error', function (e) {
        if (player.dash !== p) return;
        var msg = '';
        try {
          if (e && e.error) msg = typeof e.error === 'string' ? e.error : (e.error.message || String(e.error));
        } catch (err) { /* ignore */ }
        handlePlayError(seq, new Error(msg || '视频流加载失败'));
      });
      if (startTime > 0) {
        p.on('streamInitialized', function () {
          if (player.dash !== p) return;
          try { theaterVideo.currentTime = startTime; } catch (e) { /* ignore */ }
        });
      }
      p.initialize(theaterVideo, url, false);
    } catch (err) {
      handlePlayError(seq, err);
      return;
    }
    if (!stayPaused) {
      try {
        var pr = theaterVideo.play();
        if (pr && typeof pr.catch === 'function') pr.catch(function () { hidePlayerStatus(); });
      } catch (e) { hidePlayerStatus(); }
    }
  }

  function switchQuality(key) {
    if (!player.token || key === player.quality || player.mode !== 'native') return;
    var seq = player.seq;
    var t = 0, wasPaused = true;
    try { t = theaterVideo.currentTime || 0; } catch (e) { /* ignore */ }
    try { wasPaused = theaterVideo.paused; } catch (e) { /* ignore */ }
    var desc = '';
    (player.videoList || []).forEach(function (v) { if (v.key === key) desc = v.desc || String(v.id); });
    Array.prototype.forEach.call(qualityOptions.querySelectorAll('.quality-btn'), function (b) {
      b.classList.toggle('active', b.dataset.q === key);
    });
    initDash(seq, key, t, wasPaused);
    lsSet(LS_QUALITY, key);
    toast('已切换至 ' + (desc || key));
  }

  function startNativePlay(item, page) {
    var seq = ++player.seq;
    var p = Math.max(1, parseInt(page, 10) || 1);
    player.mode = 'native';
    player.source = 'bilibili';
    player.item = item;
    player.page = p;
    theaterFrame.hidden = true;
    theaterFrame.src = 'about:blank';
    playerNative.hidden = false;
    qualityBar.hidden = true;
    qualityOptions.replaceChildren();
    showPlayerStatus('正在获取高清视频流…', true);
    setQualityHint('<strong>站内高清播放：</strong>正在通过 B站账号获取播放地址…');

    apiJson('/api/bili/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ bvid: item.id, p: p })
    }).then(function (r) {
      if (seq !== player.seq) return;
      var code = r.data && r.data.error && r.data.error.code;
      if (!r.res.ok || !r.data || r.data.error) {
        var err = new Error((r.data && r.data.error && r.data.error.message) || '获取播放地址失败');
        err.code = code || '';
        throw err;
      }
      player.token = r.data.token;
      player.page = Number(r.data.page) || p;
      player.videoList = r.data.video || [];
      var keys = player.videoList.map(function (v) { return v.key; });
      var savedQ = lsGet(LS_QUALITY);
      var qKey = (savedQ && keys.indexOf(savedQ) >= 0) ? savedQ
        : (r.data.defaultQuality || (player.videoList[0] && player.videoList[0].key));
      if (!qKey) throw new Error('没有可用的清晰度');
      player.quality = qKey;
      renderQualityOptions();
      setQualityHint('<strong>站内高清播放：</strong>正在加载视频，可在上方切换清晰度。画质取决于 B站账号权限（1080P+ / 4K 等可能需要大会员）。');
      initDash(seq, qKey, 0, false);
      // 合集列表可能多达上千项，延后到起播后再渲染，避免阻塞首帧
      setTimeout(function () {
        if (seq === player.seq) applyBiliCollection(r.data);
      }, 0);
    }).catch(function (err) {
      if (seq !== player.seq) return;
      if (err && err.code === 'BILI_NOT_LOGGED_IN') {
        setBiliState({ loggedIn: false, user: null });
        teardownPlayer();
        resetCollection();
        showEmbed(item, '<strong>B站登录已失效：</strong>请 ' + biliLoginButtonHtml() + ' 后，在站内播放 1080P 高清画质。');
        openAdmin('accounts');
        return;
      }
      handlePlayError(seq, err);
    });
  }

  function openTheater(item) {
    theater.list = visibleItems();
    theater.index = theater.list.findIndex(function (x) { return x.key === item.key; });
    if (theater.index < 0) {
      theater.list = [item];
      theater.index = 0;
    }
    resetCollection();
    theater.item = item;
    fillTheater();
    openModal(theaterEl);
  }

  function playTheaterItem(item) {
    if (!item) return;
    theater.item = item;
    fillTheater();
  }

  function renderTheaterHead(item) {
    theaterTitle.textContent = item.title || '（无标题）';
    theaterTitle.title = item.title || '';
    theaterSrc.textContent = item.source === 'bilibili' ? 'Bilibili' : 'YouTube';
    theaterSrc.className = 'src-badge ' + (item.source === 'bilibili' ? 'bili' : 'yt');

    theaterMeta.replaceChildren();
    if (item.author) {
      var a = document.createElement('span');
      a.className = 'meta-author';
      a.textContent = item.author;
      theaterMeta.appendChild(a);
    }
    var v = document.createElement('span');
    v.className = 'meta-item';
    v.appendChild(svgIcon('eye'));
    var vt = document.createElement('span');
    vt.textContent = fmtCount(item.views) + ' 播放';
    v.appendChild(vt);
    theaterMeta.appendChild(v);

    if (item.source === 'bilibili' && item.danmaku) {
      var dm = document.createElement('span');
      dm.className = 'meta-item';
      dm.appendChild(svgIcon('message'));
      var dmt = document.createElement('span');
      dmt.textContent = fmtCount(item.danmaku) + ' 弹幕';
      dm.appendChild(dmt);
      theaterMeta.appendChild(dm);
    }
    var dateText = fmtDate(item.date);
    if (dateText) {
      var dt = document.createElement('span');
      dt.className = 'meta-item';
      dt.appendChild(svgIcon('clock'));
      var dtt = document.createElement('span');
      dtt.textContent = dateText;
      dt.appendChild(dtt);
      theaterMeta.appendChild(dt);
    }
  }

  function fillTheater() {
    var item = theater.item || theater.list[theater.index];
    if (!item) return;
    theater.item = item;

    // 若切换的是当前合集内的条目，保留合集面板与列表参数
    var keepCollection = collection.items.length > 0 && collection.items.some(function (x) {
      return x.bvid ? (x.bvid === item.id && (x.page || 1) === 1) : (x.id === item.id);
    });
    var keepPid = keepCollection && collection.kind === 'yt' ? (collection.playlistId || '') : '';

    teardownPlayer();
    if (!keepCollection) resetCollection();
    player.playlistId = keepPid;
    player.item = item;
    renderTheaterHead(item);

    if (item.source === 'bilibili') {
      if (biliState.loggedIn) {
        startNativePlay(item, 1);
      } else {
        showEmbed(item, '<strong>站内 1080P 高清：</strong>请 ' + biliLoginButtonHtml() + '（扫码确认），无需跳转 B站即可在站内播放高清画质。未登录时使用官方嵌入播放器。');
      }
    } else {
      if (keepCollection && collection.kind === 'yt') {
        // 同一合集内切换：更新高亮，嵌入地址带上 list 参数
        collection.current = -1;
        collection.items.forEach(function (x, i) { if (x.id === item.id) collection.current = i; });
        renderCollection();
        showEmbed(item, ytEmbedHint());
      } else {
        showEmbed(item, ytEmbedHint());
        scheduleYtCollection(item, player.seq);
      }
    }

    var multi = theater.list.length > 1;
    theaterPrev.disabled = !multi;
    theaterNext.disabled = !multi;
  }

  function stepTheater(delta) {
    var n = theater.list.length;
    if (n < 2) return;
    theater.index = (theater.index + delta + n) % n;
    theater.item = theater.list[theater.index];
    fillTheater();
  }

  function closeTheater() {
    teardownPlayer();
    resetCollection();
    closeModal(theaterEl);
  }

  /* ---------- YouTube API Key 设置 ---------- */

  function setKeyStatus(text, type) {
    keyStatus.textContent = text || '';
    keyStatus.className = 'key-status' + (type ? ' ' + type : '');
  }

  function openYtSettings() {
    var saved = getYtKey();
    keyInput.value = saved;
    keyInput.type = 'password';
    setKeyStatus(saved ? '已保存一个 Key（仅存于本浏览器）' : '', saved ? 'info' : '');
    openAdmin('youtube');
  }

  function applyKeyChange() {
    if (state.q) startSearch(state.q, state.source, { scroll: false });
  }

  function saveKey() {
    var key = keyInput.value.trim();
    if (key && !/^[A-Za-z0-9_-]{20,}$/.test(key)) {
      setKeyStatus('Key 格式看起来不太对，请检查是否复制完整', 'err');
      return;
    }
    setYtKey(key);
    if (key) {
      setKeyStatus('已保存到本浏览器', 'ok');
      toast('已保存 YouTube API Key');
    } else {
      setKeyStatus('已清除', 'info');
      toast('已清除 YouTube API Key');
    }
    applyKeyChange();
  }

  function clearKey() {
    setYtKey('');
    keyInput.value = '';
    setKeyStatus('已清除', 'info');
    toast('已清除 YouTube API Key');
    applyKeyChange();
  }

  function testKey() {
    var key = keyInput.value.trim() || getYtKey();
    if (!key) {
      setKeyStatus('请先填入 API Key', 'err');
      return;
    }
    keyTestBtn.disabled = true;
    setKeyStatus('正在测试连接…', 'info');
    apiJson('/api/youtube?q=' + encodeURIComponent('test'), { headers: { 'x-yt-key': key } })
      .then(function (r) {
        if (r.res.ok && r.data && Array.isArray(r.data.items)) {
          setKeyStatus('连接成功，Key 可用 ✓（本次测试消耗约 101 单位配额）', 'ok');
        } else {
          var code = r.data && r.data.error && r.data.error.code;
          var msg = (r.data && r.data.error && r.data.error.message) || '测试失败';
          if (code === 'YT_QUOTA') setKeyStatus('Key 有效，但今日配额已用完', 'info');
          else setKeyStatus(msg, 'err');
        }
      })
      .catch(function () { setKeyStatus('网络异常，无法连接服务器', 'err'); })
      .then(function () { keyTestBtn.disabled = false; });
  }

  /* ------------------------------ 事件绑定 ------------------------------ */

  function bindEvents() {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = searchInput.value.trim();
      if (!q) {
        searchInput.focus();
        return;
      }
      startSearch(q, state.source);
    });

    sourceSeg.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-source]');
      if (btn) setSource(btn.getAttribute('data-source'));
    });

    loadMoreBtn.addEventListener('click', function () { loadMore(); });

    sourceErrors.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-retry]');
      if (btn) retrySource(btn.getAttribute('data-retry'));
    });

    btnAdmin.addEventListener('click', function () { openAdmin('accounts'); });
    $('#notice-config-key').addEventListener('click', openYtSettings);
    Array.prototype.forEach.call(adminTabs, function (b) {
      b.addEventListener('click', function () { switchAdminTab(b.getAttribute('data-tab')); });
    });
    qrRefresh.addEventListener('click', startQr);
    qrMask.addEventListener('click', startQr);
    biliLogoutBtn.addEventListener('click', doBiliLogout);
    pwSaveBtn.addEventListener('click', changePassword);
    btnRevoke.addEventListener('click', revokeOtherSessions);
    theaterQuality.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (btn && btn.getAttribute('data-action') === 'admin-bili') openAdmin('accounts');
    });

    keySaveBtn.addEventListener('click', saveKey);
    keyClearBtn.addEventListener('click', clearKey);
    keyTestBtn.addEventListener('click', testKey);
    keyToggleBtn.addEventListener('click', function () {
      keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
      keyInput.focus();
    });
    keyInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveKey();
      }
    });

    theaterPrev.addEventListener('click', function () { stepTheater(-1); });
    theaterNext.addEventListener('click', function () { stepTheater(1); });

    collectionToggle.addEventListener('click', function () {
      collection.collapsed = !collection.collapsed;
      collectionEl.classList.toggle('collapsed', collection.collapsed);
      collectionToggle.setAttribute('aria-expanded', collection.collapsed ? 'false' : 'true');
    });
    collectionAuto.checked = lsGet(LS_AUTO) !== '0';
    collectionAuto.addEventListener('change', function () {
      lsSet(LS_AUTO, collectionAuto.checked ? '' : '0');
      toast(collectionAuto.checked ? '已开启自动连播' : '已关闭自动连播');
    });
    theaterVideo.addEventListener('ended', onTheaterVideoEnded);
    window.addEventListener('message', onYoutubeMessage);
    theaterFrame.addEventListener('load', ytHandshake);

    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        var modal = el.closest('.modal');
        if (modal === theaterEl) closeTheater();
        else if (modal === adminEl) closeAdmin();
        else if (modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', function (e) {
      var theaterOpen = theaterEl.classList.contains('open');
      var adminOpen = adminEl.classList.contains('open');

      if (e.key === 'Escape') {
        if (adminOpen) closeAdmin();
        else if (theaterOpen) closeTheater();
        return;
      }
      if (theaterOpen && !adminOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (theater.list.length > 1) {
          e.preventDefault();
          stepTheater(e.key === 'ArrowLeft' ? -1 : 1);
        }
        return;
      }
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (e.key === '/' && !theaterOpen && !adminOpen && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });
  }

  /* ------------------------------ 初始化 ------------------------------ */

  function loadAuthStatus() {
    return fetch('/api/auth/status', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) { return { res: res, data: data }; });
      })
      .then(function (r) {
        if (!r.res.ok || !r.data) return;
        if (!r.data.authed) {
          location.href = '/login.html';
          return;
        }
        setBiliState(r.data.bili || {});
        var managed = Boolean(r.data.passwordManagedByEnv);
        passwordManagedNotice.hidden = !managed;
        passwordChangeBox.hidden = managed;
      })
      .catch(function () { /* ignore */ });
  }

  function init() {
    // 静态图标水合
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = ICONS[el.getAttribute('data-icon')] || '';
    });

    var params = new URLSearchParams(location.search);
    var initQ = (params.get('q') || '').trim();
    var srcParam = params.get('source');
    var storedSource = lsGet(LS_SOURCE);
    var initSource = (srcParam === 'bilibili' || srcParam === 'youtube' || srcParam === 'all')
      ? srcParam
      : (storedSource === 'bilibili' || storedSource === 'youtube' ? storedSource : 'all');

    state.source = initSource;
    renderSegmented();
    renderChips();
    bindEvents();
    renderAdminBili();
    loadAuthStatus();

    if (initQ) {
      startSearch(initQ, initSource, { scroll: false });
    } else {
      renderResults();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
