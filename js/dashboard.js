// لوحات الأدوار الأربعة (طالب / جهة داعمة / مستعلم ميداني / إدارة) — صفحة واحدة بتتغير حسب دور المستخدم
const D = document.getElementById('dash');
const badge = (s) => `<span class="badge ${s}">${t('status.' + s)}</span>`;
const table = (heads, rows) => rows.length
  ? `<div class="table-wrap"><table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : `<p class="muted">${t('common.empty')}</p>`;
const govOptions = () => GOVS.map((g) => `<option value="${g[0]}">${g[LANG === 'ar' ? 1 : 2]}</option>`).join('');
const docLinks = (s) => (s ? String(s).split('|').map((x) => {
  const i = x.indexOf(':'); const id = x.slice(0, i); const name = x.slice(i + 1);
  return `<a class="ulink" href="api/index.php/documents/${id}" target="_blank" rel="noopener">${esc(name)}</a>`;
}).join('<br>') : `<span class="muted">${t('dash.noDocs')}</span>`);
const personCell = (r) => `${esc(r.full_name || r.student_name)}${r.student_email ? `<br><small class="muted">${esc(r.student_email)}</small>` : ''}${r.birth_date ? `<br><small class="muted">${t('dash.dob')}: ${esc(r.birth_date)}</small>` : ''}`;
const head = (titleKey) => `<div class="dash-head"><p class="muted">${t('dash.hello')} ${esc(ME.name)}</p><h1>${t(titleKey)}</h1></div>`;

const VIEWS = {
  // ----- الطالب -----
  async student() {
    const [rows, notes] = await Promise.all([api('/api/requests/mine'), api('/api/notifications')]);
    const items = notes.items.length
      ? notes.items.map((n) => `<div class="card" style="padding:.6rem .9rem;margin-bottom:.5rem;${n.is_read ? '' : 'border-inline-start:4px solid #2563eb'}">
          <p style="margin:0">${t('notif.' + n.kind)} <b>${esc(pick(n, 'title'))}</b>${n.is_read ? '' : ` <span class="tag">${t('notif.unread')}</span>`}</p>
          <small class="muted">${fmtDate(n.created_at)}</small></div>`).join('')
      : `<p class="muted">${t('notif.empty')}</p>`;
    const mark = notes.unread ? `<p><button class="btn sm" data-act="notif-read">${t('notif.markRead')} (${notes.unread})</button></p>` : '';
    return head('dash.student') +
      `<section class="panel"><h2>${t('notif.title')}</h2>${mark}${items}</section>` +
      `<section class="panel"><h2>${t('dash.myRequests')}</h2>` +
      table([t('nav.opps'), t('common.gov'), t('dash.docs'), t('common.date'), t('common.status')],
        rows.map((r) => `<tr><td>${esc(pick(r, 'title'))}</td><td>${govName(r.governorate)}</td><td>${docLinks(r.docs)}</td><td>${fmtDate(r.created_at)}</td><td>${badge(r.status)}</td></tr>`)) +
      `<p><a class="btn primary" href="opportunities.html">${t('dash.browse')}</a></p></section>`;
  },

  // ----- المستعلم الميداني -----
  async investigator() {
    const rows = await api('/api/investigator/requests');
    return head('dash.investigator') + `<section class="panel"><h2>${t('dash.toVerify')}</h2>` +
      table([t('dash.studentCol'), t('nav.opps'), t('dash.reason'), t('dash.docs'), t('common.status'), t('common.notes')],
        rows.map((r) => `<tr><td>${personCell(r)}</td><td>${esc(pick(r, 'title'))}</td><td>${esc(r.note || '')}</td><td>${docLinks(r.docs)}</td><td>${badge(r.status)}</td>
          <td>${r.status === 'pending'
            ? `<input class="note" id="n${r.id}" placeholder="${t('dash.verifyNotes')}"><div class="row-actions"><button class="btn primary sm" data-act="verify" data-id="${r.id}" data-r="verified">${t('dash.verify')}</button><button class="btn danger sm" data-act="verify" data-id="${r.id}" data-r="rejected">${t('dash.reject')}</button></div>`
            : esc(r.notes || '')}</td></tr>`)) + `</section>`;
  },

  // ----- الجهة الداعمة -----
  async sponsor() {
    const [reqs, opps] = await Promise.all([api('/api/sponsor/requests'), api('/api/sponsor/opportunities')]);
    return head('dash.sponsor') +
      `<section class="panel"><h2>${t('dash.toDecide')}</h2>` +
      table([t('dash.studentCol'), t('nav.opps'), t('dash.reason'), t('dash.docs'), t('common.status'), ''],
        reqs.map((r) => `<tr><td>${personCell(r)}</td><td>${esc(pick(r, 'title'))}</td><td>${esc(r.note || '')}<br><small class="muted">${esc(r.notes || '')}</small></td><td>${docLinks(r.docs)}</td><td>${badge(r.status)}</td>
          <td>${r.status === 'verified' ? `<div class="row-actions"><button class="btn primary sm" data-act="decide" data-id="${r.id}" data-r="approved">${t('dash.approve')}</button><button class="btn danger sm" data-act="decide" data-id="${r.id}" data-r="declined">${t('dash.decline')}</button></div>` : ''}</td></tr>`)) + `</section>` +
      `<section class="panel"><h2>${t('dash.myOpps')}</h2>` +
      table([t('common.name'), t('common.type'), t('common.gov')], opps.map((o) => `<tr><td>${esc(pick(o, 'title'))}</td><td>${t('type.' + o.type)}</td><td>${govName(o.governorate)}</td></tr>`)) + `</section>` +
      `<section class="panel"><h2>${t('dash.newOpp')}</h2><form id="opp-form" class="stack">
        <div class="grid2"><label>${t('dash.titleAr')}<input id="t-ar"></label><label>${t('dash.titleEn')}<input id="t-en"></label></div>
        <div class="grid2"><label>${t('opps.type')}<select id="t-type"><option value="scholarship">${t('type.scholarship')}</option><option value="expenses">${t('type.expenses')}</option><option value="books">${t('type.books')}</option></select></label>
        <label>${t('common.gov')}<select id="t-gov">${govOptions()}</select></label></div>
        <div class="grid2"><label>${t('dash.descAr')}<textarea id="d-ar" rows="3"></textarea></label><label>${t('dash.descEn')}<textarea id="d-en" rows="3"></textarea></label></div>
        <button class="btn primary">${t('dash.addOpp')}</button><p class="msg" id="msg" hidden></p></form></section>`;
  },

  // ----- الإدارة -----
  async admin() {
    const [s, users, reqs, msgs] = await Promise.all([api('/api/admin/stats'), api('/api/admin/users'), api('/api/admin/requests'), api('/api/admin/messages')]);
    const stats = ['students', 'sponsors', 'investigators', 'opportunities', 'requests', 'pending', 'approved', 'messages']
      .map((k) => `<div class="stat"><b>${s[k]}</b><span>${t('stat.' + k)}</span></div>`).join('');
    return head('dash.admin') + `<section class="panel"><h2>${t('dash.stats')}</h2><div class="stats">${stats}</div></section>` +
      `<section class="panel"><h2>${t('dash.requests')}</h2>` + table([t('dash.studentCol'), t('nav.opps'), t('common.date'), t('common.status')],
        reqs.map((r) => `<tr><td>${esc(r.student_name)}</td><td>${esc(pick(r, 'title'))}</td><td>${fmtDate(r.created_at)}</td><td>${badge(r.status)}</td></tr>`)) + `</section>` +
      `<section class="panel"><h2>${t('dash.users')}</h2>` + table([t('common.name'), t('common.email'), t('login.role'), t('common.date')],
        users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${t('role.' + u.role)}</td><td>${fmtDate(u.created_at)}</td></tr>`)) +
      `<h3>${t('dash.newUser')}</h3><form id="user-form" class="stack"><div class="grid2"><label>${t('common.name')}<input id="u-name"></label><label>${t('common.email')}<input id="u-email" type="email"></label></div>
        <div class="grid2"><label>${t('dash.password')}<input id="u-pass" type="password"></label><label>${t('login.role')}<select id="u-role">${['investigator', 'admin', 'sponsor', 'student'].map((r) => `<option value="${r}">${t('role.' + r)}</option>`).join('')}</select></label></div>
        <button class="btn primary">${t('dash.newUser')}</button><p class="msg" id="msg" hidden></p></form></section>` +
      `<section class="panel"><h2>${t('dash.messages')}</h2>` + table([t('common.name'), t('common.email'), t('contact.subject'), t('common.message'), t('common.date')],
        msgs.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.email)}</td><td>${esc(m.subject)}</td><td>${esc(m.message)}</td><td>${fmtDate(m.created_at)}</td></tr>`)) + `</section>`;
  },
};

async function render() {
  try { D.innerHTML = await VIEWS[ME.role](); } catch (e) { D.innerHTML = `<p class="msg err">${t('err.' + (e.key || 'server'))}</p>`; }
}

// أزرار الإجراءات (التحقق / القرار)
D.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  try {
    if (b.dataset.act === 'notif-read') { await api('/api/notifications/read', 'POST'); render(); return; }
    if (b.dataset.act === 'verify') await api(`/api/requests/${b.dataset.id}/verify`, 'POST', { result: b.dataset.r, notes: document.getElementById('n' + b.dataset.id).value });
    if (b.dataset.act === 'decide') await api(`/api/requests/${b.dataset.id}/decision`, 'POST', { decision: b.dataset.r });
    render();
  } catch (er) { alert(t('err.' + (er.key || 'server'))); }
});

// النماذج (إضافة فرصة / إضافة مستخدم)
D.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('msg'), v = (id) => document.getElementById(id).value;
  try {
    if (e.target.id === 'opp-form') {
      await api('/api/opportunities', 'POST', { title_ar: v('t-ar'), title_en: v('t-en'), type: v('t-type'), governorate: v('t-gov'), desc_ar: v('d-ar'), desc_en: v('d-en') });
      await render(); showMsg(document.getElementById('msg'), 'dash.oppAdded', true);
    }
    if (e.target.id === 'user-form') {
      await api('/api/admin/users', 'POST', { name: v('u-name'), email: v('u-email'), password: v('u-pass'), role: v('u-role') });
      await render(); showMsg(document.getElementById('msg'), 'dash.userAdded', true);
    }
  } catch (er) { showMsg(msg, 'err.' + (er.key || 'server'), false); }
});

document.addEventListener('ready', () => {
  if (!ME) { location.href = 'login.html'; return; }
  if (ME.role === 'admin') { location.href = 'admin.html'; return; }
  render();
});
document.addEventListener('langchange', () => { if (ME) render(); });
