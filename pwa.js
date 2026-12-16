/* كشري هند — تثبيت التطبيق + حماية الطلب وقت انقطاع النت */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 1) service worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {});
    });
  }

  /* ---------- 2) offline state ---------- */
  var send = $('oSend');
  var err = $('orderErr');
  var bar = $('netBar');
  var note = $('offNote');
  var sendIcon = send ? send.querySelector('svg') : null;
  var sendLabel = send ? send.textContent.replace(/\s+/g, ' ').trim() : '';

  function setSendLabel(txt) {
    if (!send) return;
    send.textContent = '';
    if (sendIcon) send.appendChild(sendIcon);
    send.appendChild(document.createTextNode(' ' + txt));
  }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(window.__hindToast);
    window.__hindToast = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  function applyNet() {
    var off = navigator.onLine === false;
    if (document.body) document.body.classList.toggle('is-offline', off);
    if (bar) bar.hidden = !off;
    if (note) note.style.display = off ? 'block' : 'none';
    if (send) {
      if (off) {
        send.classList.add('is-blocked');
        send.setAttribute('aria-disabled', 'true');
        setSendLabel('الطلب محتاج إنترنت');
      } else {
        send.classList.remove('is-blocked');
        send.removeAttribute('aria-disabled');
        setSendLabel(sendLabel);
      }
    }
  }

  window.addEventListener('offline', applyNet);
  window.addEventListener('online', function () {
    applyNet();
    if (navigator.onLine !== false) toast('رجعت النت — كمّل أوردرك');
  });
  applyNet();

  /* منع إرسال الأوردر وانت أوفلاين: بيوقف هاندلر الصفحة نفسه (capture + stopImmediatePropagation) */
  document.addEventListener('click', function (e) {
    if (navigator.onLine !== false) return;
    var t = e.target && e.target.closest ? e.target.closest('#oSend') : null;
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (err) {
      err.textContent = 'مفيش إنترنت دلوقتي — الطلب محتاج اتصال عشان يوصل للمحل. الأوردر وبياناتك محفوظين هنا: وصّل النت وادوس «تأكيد الأوردر على واتساب» تاني.';
      err.style.display = 'block';
      try { err.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) { err.scrollIntoView(); }
    }
    toast('الطلب محتاج إنترنت');
  }, true);

  /* ---------- 3) install ---------- */
  var pill = $('installPill');
  var help = $('iosHelp');
  var deferred = null;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  function showPill() { if (pill && !standalone) pill.hidden = false; }
  function hidePill() { if (pill) pill.hidden = true; if (help) help.hidden = true; }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    showPill();
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    hidePill();
    toast('اتثبّت على الموبايل — افتحه من الشاشة الرئيسية');
  });
  if (isIOS && !standalone) showPill();

  if (pill) {
    pill.addEventListener('click', function () {
      if (deferred) {
        var d = deferred;
        deferred = null;
        d.prompt();
        if (d.userChoice && d.userChoice.then) {
          d.userChoice.then(function (res) { if (res && res.outcome === 'accepted') hidePill(); });
        }
        return;
      }
      if (help) help.hidden = !help.hidden;
    });
  }
})();
