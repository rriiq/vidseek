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
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a9 9 0 0 1 9-9h1a8 8 0 0 1 8 8Z"/></svg>'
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
  var theaterFrame = $('#theater-frame');
  var theaterTitle = $('#theater-title');
  var theaterSrc = $('#theater-src');
  var theaterMeta = $('#theater-meta');
  var theaterOpen = $('#theater-open');
  var theaterQuality = $('#theater-quality');
  var theaterPrev = $('#theater-prev');
  var theaterNext = $('#theater-next');
  var theaterCopy = $('#theater-copy');

  var settingsEl = $('#settings');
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

  var theater = { list: [], index: -1 };
  var lastFocus = null;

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

    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { res: res, data: data };
        });
      })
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

    return fetch('/api/youtube?' + params.toString(), { headers: headers })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { res: res, data: data };
        });
      })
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
    var focusable = el.querySelector('.settings-panel input, .theater-panel .icon-btn:not([disabled]), .settings-panel button:not([disabled])');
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

  /* ---------- 播放器 ---------- */

  function openTheater(item) {
    theater.list = visibleItems();
    theater.index = theater.list.findIndex(function (x) { return x.key === item.key; });
    if (theater.index < 0) {
      theater.list = [item];
      theater.index = 0;
    }
    fillTheater();
    openModal(theaterEl);
  }

  function fillTheater() {
    var item = theater.list[theater.index];
    if (!item) return;

    theaterFrame.src = item.embed;
    theaterTitle.textContent = item.title;
    theaterTitle.title = item.title;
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

    theaterOpen.href = item.url;

    if (item.source === 'bilibili') {
      theaterQuality.innerHTML =
        '<strong>高清画质：</strong>播放器已开启官方高清参数（high_quality=1）。未登录时通常最高 480P/720P；' +
        '<strong>登录 B站账号后可选 1080P</strong>（部分 1080P+ / 4K 需大会员）。' +
        '<a href="https://passport.bilibili.com/login" target="_blank" rel="noopener">去登录 B站 ↗</a>';
    } else {
      theaterQuality.innerHTML =
        '<strong>高清画质：</strong>播放器会使用你浏览器中的 YouTube 登录状态，' +
        '<strong>登录后点播放器右下角齿轮即可选择 1080P / 4K</strong>。若视频禁止嵌入或无法播放，请点「在原站打开」。' +
        '<a href="https://www.youtube.com/" target="_blank" rel="noopener">打开 YouTube ↗</a>';
    }

    var multi = theater.list.length > 1;
    theaterPrev.disabled = !multi;
    theaterNext.disabled = !multi;
  }

  function stepTheater(delta) {
    var n = theater.list.length;
    if (n < 2) return;
    theater.index = (theater.index + delta + n) % n;
    fillTheater();
  }

  function closeTheater() {
    theaterFrame.src = 'about:blank';
    closeModal(theaterEl);
  }

  function copyLink() {
    var item = theater.list[theater.index];
    if (!item) return;
    var done = function () { toast('视频链接已复制'); };
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = item.url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        done();
      } catch (e) {
        toast('复制失败，请手动复制');
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(item.url).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- 设置 ---------- */

  function setKeyStatus(text, type) {
    keyStatus.textContent = text || '';
    keyStatus.className = 'key-status' + (type ? ' ' + type : '');
  }

  function openSettings() {
    var saved = getYtKey();
    keyInput.value = saved;
    keyInput.type = 'password';
    setKeyStatus(saved ? '已保存一个 Key（仅存于本浏览器）' : '', saved ? 'info' : '');
    openModal(settingsEl);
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
    fetch('/api/youtube?q=' + encodeURIComponent('test'), { headers: { 'x-yt-key': key } })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { res: res, data: data };
        });
      })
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

    $('#btn-settings').addEventListener('click', openSettings);
    $('#notice-config-key').addEventListener('click', openSettings);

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
    theaterCopy.addEventListener('click', copyLink);

    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        var modal = el.closest('.modal');
        if (modal === theaterEl) closeTheater();
        else if (modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', function (e) {
      var theaterOpen = theaterEl.classList.contains('open');
      var settingsOpen = settingsEl.classList.contains('open');

      if (e.key === 'Escape') {
        if (theaterOpen) closeTheater();
        else if (settingsOpen) closeModal(settingsEl);
        return;
      }
      if (theaterOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (theater.list.length > 1) {
          e.preventDefault();
          stepTheater(e.key === 'ArrowLeft' ? -1 : 1);
        }
        return;
      }
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (e.key === '/' && !theaterOpen && !settingsOpen && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });
  }

  /* ------------------------------ 初始化 ------------------------------ */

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

    if (initQ) {
      startSearch(initQ, initSource, { scroll: false });
    } else {
      renderResults();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
