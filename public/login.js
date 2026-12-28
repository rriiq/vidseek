/* VidSeek 访问密码登录页逻辑 */
(function () {
  'use strict';

  var form = document.getElementById('login-form');
  var input = document.getElementById('password');
  var btn = document.getElementById('login-btn');
  var errEl = document.getElementById('login-error');
  var toggle = document.getElementById('toggle-pw');

  function showError(msg) {
    errEl.textContent = msg || '';
    errEl.hidden = !msg;
  }

  function setBusy(busy) {
    btn.disabled = Boolean(busy);
    btn.textContent = busy ? '验证中…' : '进入 VidSeek';
  }

  // 已登录则直接进入首页
  fetch('/api/auth/status', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.authed) location.replace('/');
    })
    .catch(function () { /* ignore */ });

  toggle.addEventListener('click', function () {
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.textContent = show ? '隐藏' : '显示';
    toggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    input.focus();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = input.value;
    if (!pw) {
      showError('请输入访问密码');
      input.focus();
      return;
    }
    showError('');
    setBusy(true);

    fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ password: pw })
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () { return null; })
          .then(function (d) { return { res: res, data: d }; });
      })
      .then(function (r) {
        if (r.res.ok && r.data && r.data.ok) {
          btn.textContent = '验证成功，正在进入…';
          location.replace('/');
          return;
        }
        var msg = (r.data && r.data.error && r.data.error.message) || '登录失败，请稍后重试';
        showError(msg);
        input.select();
        setBusy(false);
      })
      .catch(function () {
        showError('网络异常，无法连接服务器，请稍后重试');
        setBusy(false);
      });
  });
})();
