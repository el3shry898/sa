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
          ${n.decision_note ? `<p style="margin:.2rem 0 0"><small><b>${t('notif.reason')}</b> ${esc(n.decision_note)}</small></p>` : ''}
          <small class="muted">${fmtDate(n.created_at)}</small></div>`).join('')
      : `<p class="muted">${t('notif.empty')}</p>`;
    const mark = notes.unread ? `<p><button class="btn sm" data-act="notif-read">${t('notif.markRead')} (${notes.unread})</button></p>` : '';
    return head('dash.student') +
      `<section class="panel"><h2>${t('notif.title')}</h2>${mark}${items}</section>` +
      `<section class="panel"><h2>${t('dash.myRequests')}</h2>` +
      table([t('nav.opps'), t('common.gov'), t('dash.docs'), t('common.date'), t('common.status')],
        rows.map((r) => `<tr><td>${esc(pick(r, 'title'))}</td><td>${govName(r.governorate)}</td><td>${docLinks(r.docs)}</td><td>${fmtDate(r.created_at)}</td><td>${badge(r.status)}${r.decision_note ? `<br><small class="muted">${t('notif.reason')} ${esc(r.decision_note)}</small>` : ''}</td></tr>`)) +
      `<p><a class="btn primary" href="opportunities.html">${t('dash.browse')}</a></p></section>`;
  },

  // ----- المستعلم الميداني: يسجل الزيارة فقط، والقرار للإدارة -----
  async investigator() {
    const rows = await api('/api/investigator/requests');
    const pending = rows.filter((r) => r.status === 'pending');
    const done = rows.filter((r) => r.status !== 'pending');
    const today = new Date().toISOString().slice(0, 10);
    const opts = pending.map((r) => `<option value="${r.id}">#${r.id} — ${esc(r.full_name || r.student_name)} — ${esc(pick(r, 'title'))}</option>`).join('');
    return head('dash.investigator') +
      `<section class="panel"><h2>${t('dash.toVerify')}</h2>` +
      table([t('dash.studentCol'), t('nav.opps'), t('dash.reason'), t('dash.docs')],
        pending.map((r) => `<tr><td>${personCell(r)}</td><td>${esc(pick(r, 'title'))}</td><td>${esc(r.note || '')}</td><td>${docLinks(r.docs)}</td></tr>`)) +
      `</section>` +
      `<section class="panel"><h2>${t('dash.visitForm')}</h2>` +
      (pending.length
        ? `<form id="visit-form" class="stack">
        <label>${t('dash.pickRequest')}<select id="v-req">${opts}</select></label>
        <div class="grid2"><label>${t('dash.visitDate')}<input id="v-date" type="date" value="${today}"></label>
        <label>${t('dash.visitDoc')}<input id="v-doc" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"></label></div>
        <label>${t('dash.visitNotes')}<textarea id="v-notes" rows="3"></textarea></label>
        <button class="btn primary">${t('dash.saveVisit')}</button><p class="msg" id="msg" hidden></p></form>`
        : `<p class="muted">${t('dash.noPending')}</p>`) +
      `</section>` +
      `<section class="panel"><h2>${t('dash.myVisits')}</h2>` +
      table([t('dash.studentCol'), t('nav.opps'), t('dash.visitDate'), t('dash.notes'), t('dash.visitDoc'), t('common.status')],
        done.map((r) => `<tr><td>${personCell(r)}</td><td>${esc(pick(r, 'title'))}</td><td>${esc(r.visit_date || '')}</td><td>${esc(r.notes || '')}</td>
          <td>${r.has_doc ? `<a class="ulink" href="api/index.php/visit-documents/${r.visit_id}" target="_blank" rel="noopener">${t('dash.openDoc')}</a>` : `<span class="muted">${t('dash.noDocs')}</span>`}</td><td>${badge(r.status)}</td></tr>`)) +
      `</section>`;
  },

  // ----- الجهة الداعمة: تضيف الفرص فقط، والقرار للإدارة -----
  async sponsor() {
    const opps = await api('/api/sponsor/opportunities');
    return head('dash.sponsor') +
      `<section class="panel"><h2>${t('dash.myOpps')}</h2>` +
      table([t('common.name'), t('common.type'), t('common.gov'), t('dash.oppStatus')], opps.map((o) => `<tr><td>${esc(pick(o, 'title'))}</td><td>${t('type.' + o.type)}</td><td>${govName(o.governorate)}</td><td><span class="badge ${o.status}">${t('opp.' + o.status)}</span></td></tr>`)) +
      `<p class="hint">${t('dash.oppPendingNote')}</p></section>` +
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
    if (e.target.id === 'visit-form') {
      const fd = new FormData();
      fd.append('visit_date', v('v-date'));
      fd.append('notes', v('v-notes'));
      const file = document.getElementById('v-doc').files[0];
      if (file) fd.append('documents[]', file);
      await apiForm(`/api/requests/${v('v-req')}/visit`, fd);
      await render(); showMsg(document.getElementById('msg'), 'dash.visitSaved', true);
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
