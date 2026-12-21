// الهيدر والفوتر المشتركين + مساعدات الـ API
async function api(url, method = 'GET', body) {
  url = url.replace(/^\/?api\//, 'api/index.php/');
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'server'); e.key = data.error || 'server'; throw e; }
  return data;
}
async function apiForm(url, form) {
  url = url.replace(/^\/?api\//, 'api/index.php/');
  const res = await fetch(url, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'server'); e.key = data.error || 'server'; throw e; }
  return data;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function showMsg(el, key, ok) { el.textContent = t(key); el.className = 'msg ' + (ok ? 'ok' : 'err'); el.hidden = false; }
let ME = null;

const NAV = [['home', 'index.html', 'nav.home'], ['about', 'about.html', 'nav.about'], ['opps', 'opportunities.html', 'nav.opps'],
  ['exchange', 'exchange.html', 'nav.exchange'], ['contact', 'contact.html', 'nav.contact']];

function renderChrome() {
  const page = document.body.dataset.page;
  const links = NAV.map(([k, href, key]) => `<a href="${href}" class="${page === k ? 'active' : ''}" data-i18n="${key}"></a>`).join('');
  const auth = ME
    ? `<a href="dashboard.html" data-i18n="nav.dashboard"></a><button class="btn ghost" id="logout" data-i18n="nav.logout"></button>`
    : `<a href="login.html" class="${page === 'login' ? 'active' : ''}" data-i18n="nav.login"></a><a href="register.html" class="btn primary" data-i18n="nav.register"></a>`;
  document.getElementById('site-header').innerHTML = `<header class="site-header"><div class="wrap bar">
    <a href="index.html" class="brand"><img src="img/logo.png" alt="" onerror="this.remove()"><span class="brand-name" data-i18n="brand.name"></span></a>
    <button class="btn sm bar-install" type="button" data-install data-i18n="nav.install"></button>
    <button class="burger" id="burger" aria-label="menu">☰</button>
    <nav class="nav" id="nav">${links}<span class="spacer"></span>${auth}<button class="btn ghost" type="button" data-install data-i18n="nav.install"></button><button class="btn" id="lang" data-i18n="nav.lang"></button></nav></div></header>`;
  document.getElementById('site-footer').innerHTML = `<footer class="site-footer"><div class="wrap">
    <div class="foot-top"><div class="foot-brand"><span class="logo-circle"><img src="img/logo.png" alt="" onerror="this.remove()"></span><span class="brand-name" data-i18n="brand.name"></span></div>
    <div class="foot-links"><a href="about.html" data-i18n="footer.about"></a><a href="contact.html" data-i18n="footer.contact"></a></div></div>
    <p class="muted" data-i18n="brand.tagline"></p><hr><div class="foot-bottom"><span data-i18n="footer.project"></span><span data-i18n="footer.privacy"></span></div></div></footer>`;
  document.getElementById('lang').onclick = () => setLang(LANG === 'ar' ? 'en' : 'ar');
  document.getElementById('burger').onclick = () => document.getElementById('nav').classList.toggle('open');
  const lo = document.getElementById('logout');
  if (lo) lo.onclick = async () => { await api('/api/logout', 'POST'); location.href = 'index.html'; };
  applyLang();
}

(async function boot() {
  try { ME = await api('/api/me'); } catch { ME = null; }
  renderChrome();
  document.dispatchEvent(new Event('ready'));
})();
