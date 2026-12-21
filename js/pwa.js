// سَنَد — تسجيل الـservice worker + زرار «تحميل تطبيق سند» في الناف بار
(function () {
  if ('serviceWorker' in navigator) {
    // إعادة محاولة: بعض الاستضافات بترد على أول طلب للـsw.js بصفحة تحدي بدل الملف
    window.addEventListener('load', function () {
      var n = 0;
      (function go() {
        navigator.serviceWorker.register('sw.js').catch(function () {
          if (++n < 5) setTimeout(go, n * 2000);
        });
      })();
    });
  }

  var deferred = null;

  // فحص نسخة البناء: لو السيرفر عنده نسخة أحدث من اللي في الصفحة، نعمل ريفريش واحد بس
  (function () {
    var BUILD = '20261221c';
    try {
      fetch('build.txt?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) {
          t = (t || '').trim();
          if (!t || t === BUILD) return;
          var key = 'sanad-build-' + t;
          try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) { return; }
          location.reload();
        })
        .catch(function () {});
    } catch (e) {}
  })();

  function hideInstall() {
    var btns = document.querySelectorAll('[data-install]');
    for (var i = 0; i < btns.length; i++) btns[i].style.display = 'none';
  }

  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) hideInstall();
  } catch (e) {}

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    try { document.documentElement.setAttribute('data-pwa-ready', '1'); } catch (err) {}
  });
  window.addEventListener('appinstalled', function () { deferred = null; hideInstall(); });

  function hintText() {
    try { if (typeof t === 'function') { var s = t('nav.installHint'); if (s && s !== 'nav.installHint') return s; } } catch (e) {}
    return 'التثبيت من قايمة المتصفح: افتح ⋮ فوق يمين ← «تثبيت التطبيق»، ولو مش موجودة اختار «إضافة إلى الشاشة الرئيسية».';
  }

  function showHint(btn) {
    var box = document.getElementById('sanad-install-hint');
    if (!box) {
      box = document.createElement('div');
      box.id = 'sanad-install-hint';
      document.body.appendChild(box);
    }
    box.textContent = hintText();
    box.className = 'sanad-install-hint show';
    var r = btn.getBoundingClientRect();
    var top = Math.min(window.innerHeight - 120, r.bottom + 8);
    box.style.top = Math.max(8, top) + 'px';
    clearTimeout(window.__sanadHintT);
    window.__sanadHintT = setTimeout(function () { box.className = 'sanad-install-hint'; }, 14000);
  }

  var iv = null;

  function doPrompt() {
    var d = deferred;
    deferred = null;
    if (!d) return;
    d.prompt();
    if (d.userChoice) d.userChoice.then(function () { hideInstall(); }).catch(function () {});
  }

  function labelOf(btn, text) {
    var span = btn.querySelector('span[data-label]');
    if (span) span.textContent = text;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-install]') : null;
    if (!btn) return;
    e.preventDefault();
    if (deferred) { doPrompt(); return; }
    if (iv) return;
    // مفيش حدث تثبيت لسه: بنستنى ٤ ثواني — كروم كتير بيبعت الحدث بعد الدوسة نفسها
    var original = btn.textContent;
    btn.textContent = (function () { try { if (typeof t === 'function') { var w = t('nav.installWait'); if (w && w !== 'nav.installWait') return w; } } catch (err) {} return 'بنجهّز التثبيت…'; })();
    var t0 = Date.now();
    iv = setInterval(function () {
      if (deferred) { clearInterval(iv); iv = null; btn.textContent = original; doPrompt(); return; }
      if (Date.now() - t0 > 4000) {
        clearInterval(iv); iv = null; btn.textContent = original;
        showHint(btn);
      }
    }, 150);
  });

  // ستايل التلميح بيتحقن من هنا عشان ملف الستايل ميتلمسش تاني
  var st = document.createElement('style');
  st.textContent = '.sanad-install-hint{position:fixed;left:50%;transform:translateX(-50%);z-index:9999;'
    + 'max-width:min(340px,calc(100vw - 24px));background:#fff;color:#14264b;border:1px solid #d6e0f0;'
    + 'border-radius:12px;padding:10px 14px;font-family:Cairo,system-ui,sans-serif;font-size:.85rem;'
    + 'line-height:1.75;box-shadow:0 10px 26px rgba(20,38,75,.18);display:none}.sanad-install-hint.show{display:block}';
  document.head.appendChild(st);
})();
