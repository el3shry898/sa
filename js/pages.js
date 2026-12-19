// منطق الصفحات العامة (الرئيسية، فرص الدعم، التبادل، التواصل، الدخول، التسجيل)
const P = document.body.dataset.page;
const $ = (id) => document.getElementById(id);
const errKey = (e) => 'err.' + (e.key || 'server');

document.addEventListener('ready', () => {
  document.querySelectorAll('.pw .eye').forEach((b) => { b.onclick = () => { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; }; });
  if (P === 'opps') initOpps();
  if (P === 'exchange') initExchange();
  if (P === 'login') initLogin();
  if (P === 'register') initRegister();
  if (document.querySelector('form.contact-form')) initContact();
  applyLang();
});

// ---------- فرص الدعم ----------
function initOpps() {
  let list = [];
  const draw = () => {
    $('count').textContent = list.length;
    $('list').innerHTML = list.length ? list.map((o) => `<article class="card item">
      <div class="tags"><span class="tag">${t('type.' + o.type)}</span><span class="tag">${govName(o.governorate)}</span></div>
      <h3>${esc(pick(o, 'title'))}</h3><p>${esc(pick(o, 'desc'))}</p>
      <button class="link" data-id="${o.id}">${t('opps.apply')}</button></article>`).join('') : `<p class="muted">${t('common.empty')}</p>`;
  };
  const load = async () => { list = await api(`/api/opportunities?type=${$('f-type').value}&gov=${$('f-gov').value}`); draw(); };
  document.addEventListener('langchange', draw);
  $('f-type').onchange = $('f-gov').onchange = load;
  $('reset').onclick = () => { $('f-type').value = ''; $('f-gov').value = ''; load(); };
  $('list').onclick = (e) => {
    const id = e.target.dataset.id; if (!id) return;
    if (!ME || ME.role !== 'student') return showMsg($('msg'), 'opps.needStudent', false);
    openApply(id, e.target.closest('article'));
  };
  $('a-cancel').onclick = () => { $('apply-modal').hidden = true; };
  $('apply-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('opportunity_id', $('apply-form').dataset.opp);
    fd.append('full_name', $('a-name').value);
    fd.append('birth_date', $('a-dob').value);
    fd.append('note', $('a-reason').value);
    [...$('a-docs').files].forEach((f) => fd.append('documents[]', f));
    try {
      await apiForm('/api/requests', fd);
      $('apply-form').reset();
      $('apply-modal').hidden = true;
      showMsg($('msg'), 'opps.applied', true);
    } catch (er) { showMsg($('a-msg'), errKey(er), false); }
  };
  load();
}

function openApply(id, card) {
  const m = $('apply-modal');
  $('a-opp').textContent = card ? card.querySelector('h3').textContent : '';
  $('apply-form').dataset.opp = id;
  if (!$('a-name').value) $('a-name').value = (ME && ME.name) || '';
  $('a-msg').hidden = true;
  m.hidden = false;
  applyLang();
}

// ---------- التبادل ----------
function initExchange() {
  let list = [];
  const draw = () => {
    $('count').textContent = list.length;
    $('list').innerHTML = list.length ? list.map((o) => `<article class="card item">
      <div class="tags"><span class="tag">${t('ex.' + o.type)}</span><span class="tag">${govName(o.governorate)}</span></div>
      <h3>${esc(o.title)}</h3><p>${esc(o.description)}</p><small class="muted">${t('ex.by')} ${esc(o.owner_name)}</small>
      ${ME && (ME.id === o.user_id || ME.role === 'admin') ? `<button class="link" data-del="${o.id}">${t('common.delete')}</button>` : ''}</article>`).join('') : `<p class="muted">${t('common.empty')}</p>`;
  };
  const load = async () => { list = await api(`/api/exchange?type=${$('f-type').value}&gov=${$('f-gov').value}`); draw(); };
  document.addEventListener('langchange', draw);
  $('f-type').onchange = $('f-gov').onchange = load;
  $('reset').onclick = () => { $('f-type').value = ''; $('f-gov').value = ''; load(); };
  $('add-btn').onclick = () => $('offer-form').scrollIntoView({ behavior: 'smooth' });
  $('list').onclick = async (e) => { if (e.target.dataset.del) { await api('/api/exchange/' + e.target.dataset.del, 'DELETE'); load(); } };
  $('offer-form').onsubmit = async (e) => {
    e.preventDefault();
    if (!ME) return showMsg($('msg'), 'ex.needLogin', false);
    try {
      await api('/api/exchange', 'POST', { title: $('o-title').value, type: $('o-type').value, governorate: $('o-gov').value, description: $('o-desc').value });
      e.target.reset(); showMsg($('msg'), 'ex.added', true); load();
    } catch (er) { showMsg($('msg'), errKey(er), false); }
  };
  load();
}

// ---------- تواصل معنا ----------
function initContact() {
  document.querySelectorAll('form.contact-form').forEach((f) => {
    f.onsubmit = async (e) => {
      e.preventDefault();
      const msg = f.querySelector('.msg');
      try {
        await api('/api/contact', 'POST', { name: f.elements.name.value, email: f.elements.email.value, subject: f.elements.subject ? f.elements.subject.value : '', message: f.elements.message.value });
        f.reset(); showMsg(msg, 'common.sent', true);
      } catch (er) { showMsg(msg, errKey(er), false); }
    };
  });
}

// ---------- الدخول ----------
const DEMO = { student: 'student@sanad.test', sponsor: 'sponsor@sanad.test', investigator: 'investigator@sanad.test', admin: 'admin@sanad.test' };
function initLogin() {
  if (ME) location.href = 'dashboard.html';
  const go = async (email, password, role) => {
    try { await api('/api/login', 'POST', { email, password, role }); location.href = 'dashboard.html'; }
    catch (er) { showMsg($('msg'), errKey(er), false); }
  };
  $('login-form').onsubmit = (e) => { e.preventDefault(); go($('email').value, $('password').value, $('role').value); };
  // أزرار استكشاف اللوحات (حسابات تجريبية) — امسح الـ div#demo من login.html قبل النشر الحقيقي
  document.querySelectorAll('[data-demo]').forEach((b) => { b.onclick = () => go(DEMO[b.dataset.demo], 'Sanad@1234'); });
}

// ---------- إنشاء حساب ----------
function initRegister() {
  if (ME) location.href = 'dashboard.html';
  $('reg-form').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('/api/register', 'POST', { name: $('name').value, email: $('email').value, password: $('password').value, role: $('role').value }); location.href = 'dashboard.html'; }
    catch (er) { showMsg($('msg'), errKey(er), false); }
  };
}
