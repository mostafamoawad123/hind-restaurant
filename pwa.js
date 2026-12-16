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

  /* ---------- 3) install banner ---------- */
  var banner = $('pwab');
  var goBtn = $('pwabGo');
  var txt = $('pwabTxt');
  var TXT_HTML = txt ? txt.innerHTML : '';
  var GO_TEXT = goBtn ? goBtn.textContent : 'تثبيت';

  var K_OLD = 'hindPwaDismissed';           /* النسخة القديمة: كانت علامة قفل دايمة */

  var deferred = null;
  var step = 0;

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isIOSSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  var isAndroid = /Android/i.test(ua);
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* الشريط مش بيتقفل خلاص ومفيش أي ذاكرة: بنمسح علامة القفل القديمة بس */
  if (lsGet(K_OLD) !== null) lsDel(K_OLD);

  /* الشريط بيظهر في أي متصفح، والاستثناء الوحيد إن الموقع شغال كتطبيق متثبت */
  function canInstall() { return !standalone; }

  /* المساحة بتتحجز مرة واحدة (--pwab-h) عشان الصفحة ما تنطشش، والشريط نفسه بيطلع وينزل لوحده */
  function reserveSpace() {
    if (!banner || !document.body) return;
    document.body.classList.add('pwab-open');
    document.body.style.setProperty('--pwab-h', banner.offsetHeight + 'px');
  }

  /* ارتفاع الشريط بيتقاس تاني بعد ما الخطوط تحمّل، عشان المساحة المحجوزة تفضل مظبوطة */
  function remeasure() {
    if (banner && !banner.hidden) document.body.style.setProperty('--pwab-h', banner.offsetHeight + 'px');
  }
  window.addEventListener('load', remeasure);
  window.addEventListener('resize', remeasure);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(remeasure).catch(function () {});
  }
  setTimeout(remeasure, 700);

  function showBanner() {
    if (!banner || !canInstall() || banner.classList.contains('on')) return;
    banner.hidden = false;
    reserveSpace();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { banner.classList.add('on'); });
    });
  }

  function killBanner() {
    if (!banner) return;
    banner.classList.remove('on');
    if (document.body) {
      document.body.classList.remove('pwab-open');
      document.body.style.setProperty('--pwab-h', '0px');
    }
    setTimeout(function () { banner.hidden = true; }, 340);
  }

  function showSteps(html) {
    if (txt) txt.innerHTML = html;
    if (goBtn) goBtn.textContent = 'تمام';
    step = 1;
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    showBanner();
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    killBanner();
    toast('اتثبّت على الموبايل — افتحه من الشاشة الرئيسية');
  });

  /* الشريط ظاهر على طول أول ما الصفحة تفتح، طول ما التطبيق مش متثبت */
  showBanner();

  if (goBtn) {
    goBtn.addEventListener('click', function () {
      if (deferred) {
        var d = deferred;
        deferred = null;
        d.prompt();
        if (d.userChoice && d.userChoice.then) {
          d.userChoice.then(function (res) {
            if (res && res.outcome === 'accepted') killBanner();
          });
        }
        return;
      }
      if (step === 1) {
        if (txt) txt.innerHTML = TXT_HTML;
        if (goBtn) goBtn.textContent = GO_TEXT;
        step = 0;
        return;
      }
      if (isIOSSafari) {
        showSteps('<b>من سفاري</b><span>زرار المشاركة ← «إضافة إلى الشاشة الرئيسية» ← «إضافة»</span>');
        return;
      }
      if (isAndroid) {
        showSteps('<b>من كروم</b><span>قائمة التلات نقط فوق ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ← «تثبيت»</span>');
        return;
      }
      showSteps('<b>من المتصفح</b><span>قائمة المتصفح ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</span>');
    });
  }
})();
