// لوحة تحكم الأدمن: نظرة عامة، طلبات، فرص، مستخدمين، عروض تبادل، رسائل
const TABS = ['overview', 'requests', 'opportunities', 'users', 'exchange', 'messages'];
const STATUSES = ['pending', 'visited', 'approved', 'declined'];
const $ = (id) => document.getElementById(id);
let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
let editing = null;      // الفرصة اللي بتتعدّل دلوقتي
let oppCache = [];

const badge = (s) => `<span class="badge ${s}">${t('status.' + s)}</span>`;
const table = (heads, rows) => rows.length
  ? `<div class="table-wrap"><table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : `<p class="muted">${t('common.empty')}</p>`;
const govOpts = (sel) => GOVS.map((g) => `<option value="${g[0]}" ${g[0] === sel ? 'selected' : ''}>${g[LANG === 'ar' ? 1 : 2]}</option>`).join('');
const roleOpts = (sel) => ['student', 'sponsor', 'investigator', 'admin'].map((r) => `<option value="${r}" ${r === sel ? 'selected' : ''}>${t('role.' + r)}</option>`).join('');
const btn = (act, id, label, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
const docLinks = (v) => (v ? String(v).split('|').map((x) => { const i = x.indexOf(':'); return `<a class="ulink" href="api/index.php/documents/${x.slice(0, i)}" target="_blank" rel="noopener">${esc(x.slice(i + 1))}</a>`; }).join('<br>') : `<span class="muted">${t('dash.noDocs')}</span>`);
const delBtn = (act, id) => btn(act, id, t('common.delete'), 'danger');

const VIEWS = {
  async overview(s) {
    const keys = ['students', 'sponsors', 'investigators', 'opportunities', 'pendingOpps', 'requests', 'pending', 'visited', 'approved', 'offers', 'messages', 'unread'];
    return `<div class="panel"><h2>${t('dash.stats')}</h2><div class="stats">${keys.map((k) => `<div class="stat"><b>${s[k] ?? 0}</b><span>${t('stat.' + k)}</span></div>`).join('')}</div></div>`;
  },

  async requests() {
    const rows = await api('/api/admin/requests');
    return `<div class="panel"><h2>${t('adm.tab.requests')}</h2>` + table([t('dash.studentCol'), t('nav.opps'), t('dash.docs'), t('dash.visitCol'), t('common.date'), t('common.status'), ''],
      rows.map((r) => {
        const visit = r.visit_date
          ? `${esc(r.visit_date)}<br><small class="muted">${esc(r.notes || '')}</small>${r.investigator_name ? `<br><small class="muted">${esc(r.investigator_name)}</small>` : ''}${r.visit_doc_id ? `<br><a class="ulink" href="api/index.php/visit-documents/${r.visit_doc_id}" target="_blank" rel="noopener">${t('dash.openDoc')}</a>` : ''}`
          : `<span class="muted">${t('dash.awaitVisit')}</span>`;
        const statuses = STATUSES.includes(r.status) ? STATUSES : STATUSES.concat([r.status]);
        const decide = (r.status === 'visited' || r.status === 'pending')
          ? `<div class="row-actions"><button class="btn primary sm" data-act="decide" data-id="${r.id}" data-r="approved">${t('dash.approve')}</button><button class="btn danger sm" data-act="decide" data-id="${r.id}" data-r="declined">${t('dash.decline')}</button></div>`
          : '';
        const noteText = r.decision_note ? `<div><small class="muted">${t('notif.reason')} ${esc(r.decision_note)}</small></div>` : '';
        return `<tr><td>${esc(r.full_name || r.student_name)}${r.birth_date ? `<br><small class="muted">${esc(r.birth_date)}</small>` : ''}</td><td>${esc(pick(r, 'title'))}</td><td>${docLinks(r.docs)}</td><td>${visit}</td><td>${fmtDate(r.created_at)}</td>
          <td>${badge(r.status)}<br><select class="sm" data-act="status" data-id="${r.id}" data-cur="${r.status}">${statuses.map((x) => `<option value="${x}" ${x === r.status ? 'selected' : ''}>${t('status.' + x)}</option>`).join('')}</select>${noteText}</td>
          <td>${decide}${delBtn('del-req', r.id)}</td></tr>`;
      })) + '</div>';
  },

  async opportunities() {
    oppCache = await api('/api/admin/opportunities');
    const e = editing || {};
    return `<div class="panel"><h2>${editing ? t('adm.editOpp') : t('dash.newOpp')}</h2><form id="opp-form" class="stack">
        <div class="grid2"><label>${t('dash.titleAr')}<input id="t-ar" value="${esc(e.title_ar || '')}"></label><label>${t('dash.titleEn')}<input id="t-en" value="${esc(e.title_en || '')}"></label></div>
        <div class="grid2"><label>${t('opps.type')}<select id="t-type">${['scholarship', 'expenses', 'books'].map((x) => `<option value="${x}" ${x === e.type ? 'selected' : ''}>${t('type.' + x)}</option>`).join('')}</select></label>
        <label>${t('common.gov')}<select id="t-gov">${govOpts(e.governorate || 'cairo')}</select></label></div>
        <div class="grid2"><label>${t('dash.descAr')}<textarea id="d-ar" rows="3">${esc(e.desc_ar || '')}</textarea></label><label>${t('dash.descEn')}<textarea id="d-en" rows="3">${esc(e.desc_en || '')}</textarea></label></div>
        <button class="btn primary">${editing ? t('adm.update') : t('dash.addOpp')}</button>
        ${editing ? `<button type="button" class="btn" data-act="cancel-edit">${t('adm.cancel')}</button>` : ''}</form></div>` +
      `<div class="panel"><h2>${t('adm.tab.opportunities')}</h2>` + table([t('common.name'), t('common.type'), t('common.gov'), t('common.sponsor'), t('dash.oppStatus'), ''],
        oppCache.map((o) => `<tr><td>${esc(pick(o, 'title'))}</td><td>${t('type.' + o.type)}</td><td>${govName(o.governorate)}</td><td>${esc(o.sponsor_name || '—')}</td>
          <td><span class="badge ${o.status}">${t('opp.' + o.status)}</span></td>
          <td><div class="row-actions">${o.status === 'pending' ? btn('opp-approve', o.id, t('adm.approveOpp'), 'primary') + btn('opp-reject', o.id, t('adm.rejectOpp'), 'danger') : ''}${btn('edit-opp', o.id, t('adm.edit'))}${delBtn('del-opp', o.id)}</div></td></tr>`)) + '</div>';
  },

  async users() {
    const users = await api('/api/admin/users');
    return `<div class="panel"><h2>${t('dash.newUser')}</h2><form id="user-form" class="stack">
        <div class="grid2"><label>${t('common.name')}<input id="u-name"></label><label>${t('common.email')}<input id="u-email" type="email"></label></div>
        <div class="grid2"><label>${t('dash.password')}<input id="u-pass" type="password" autocomplete="new-password"></label><label>${t('login.role')}<select id="u-role">${roleOpts('investigator')}</select></label></div>
        <button class="btn primary">${t('dash.newUser')}</button></form></div>` +
      `<div class="panel"><h2>${t('dash.users')}</h2>` + table([t('common.name'), t('common.email'), t('login.role'), t('common.date'), ''],
        users.map((u) => { const me = u.id == ME.id; return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
          <td><select class="sm" data-act="role" data-id="${u.id}" ${me ? 'disabled' : ''}>${roleOpts(u.role)}</select></td><td>${fmtDate(u.created_at)}</td>
          <td><div class="row-actions">${btn('reset-pw', u.id, t('adm.resetPw'))}${me ? '' : delBtn('del-user', u.id)}</div></td></tr>`; })) + '</div>';
  },

  async exchange() {
    const rows = await api('/api/exchange');
    return `<div class="panel"><h2>${t('adm.tab.exchange')}</h2>` + table([t('ex.itemName'), t('common.type'), t('common.gov'), t('adm.owner'), t('common.date'), ''],
      rows.map((o) => `<tr><td>${esc(o.title)}</td><td>${t('ex.' + o.type)}</td><td>${govName(o.governorate)}</td><td>${esc(o.owner_name)}</td><td>${fmtDate(o.created_at)}</td><td>${delBtn('del-offer', o.id)}</td></tr>`)) + '</div>';
  },

  async messages() {
    const rows = await api('/api/admin/messages');
    return `<div class="panel"><h2>${t('adm.tab.messages')}</h2>` + table([t('common.name'), t('common.email'), t('contact.subject'), t('common.message'), t('common.date'), ''],
      rows.map((m) => `<tr class="${m.is_read == 0 ? 'unread' : ''}"><td>${esc(m.name)} ${m.is_read == 0 ? `<span class="badge new">${t('adm.unread')}</span>` : ''}</td><td>${esc(m.email)}</td><td>${esc(m.subject)}</td><td>${esc(m.message)}</td><td>${fmtDate(m.created_at)}</td>
        <td><div class="row-actions">${m.is_read == 0 ? btn('read-msg', m.id, t('adm.markRead')) : ''}${delBtn('del-msg', m.id)}</div></td></tr>`)) + '</div>';
  },
};

async function render(noteKey) {
  let stats = {};
  try { stats = await api('/api/admin/stats'); }
  catch (e) { if (e.key === 'login_required' || e.key === 'forbidden') { location.href = 'login.html'; return; } }
  $('tabs').innerHTML = TABS.map((k) => {
    const n = k === 'messages' ? stats.unread : k === 'requests' ? (stats.visited || 0) : 0;
    return `<button class="tab ${k === tab ? 'active' : ''}" data-tab="${k}"><span>${t('adm.tab.' + k)}</span>${n ? `<span class="count">${n}</span>` : ''}</button>`;
  }).join('');
  try { $('panel').innerHTML = await VIEWS[tab](stats); }
  catch (e) { $('panel').innerHTML = `<p class="msg err">${t('err.' + (e.key || 'server'))}</p>`; }
  if (noteKey) { $('panel').insertAdjacentHTML('afterbegin', `<p class="msg ok" id="flash">${t(noteKey)}</p>`); setTimeout(() => { const f = $('flash'); if (f) f.remove(); }, 3000); }
}

// نافذة سبب الرفض
function reasonDialog(onSubmit, onCancel) {
  const old = document.getElementById('reason-modal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.id = 'reason-modal';
  wrap.setAttribute('style', 'position:fixed;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;z-index:60;padding:1rem');
  wrap.innerHTML = `<form class="card" id="reason-form" style="max-width:520px;width:100%;display:block">
    <h2>${t('adm.reasonTitle')}</h2>
    <p class="muted">${t('adm.reasonHint')}</p>
    <label><span>${t('adm.reasonLabel')}</span><textarea id="rd-note" rows="3"></textarea></label>
    <p class="msg err" id="rd-msg" hidden></p>
    <div class="row-actions"><button class="btn primary" type="submit">${t('adm.reasonSend')}</button><button class="btn" type="button" id="rd-cancel">${t('common.cancel')}</button></div>
  </form>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('#rd-cancel').onclick = () => { close(); if (onCancel) onCancel(); };
  wrap.querySelector('#reason-form').onsubmit = async (e) => {
    e.preventDefault();
    const note = wrap.querySelector('#rd-note').value.trim();
    const msg = wrap.querySelector('#rd-msg');
    if (note.length < 5) { msg.textContent = t('adm.reasonRequired'); msg.hidden = false; return; }
    try { await onSubmit(note); close(); render('adm.saved'); }
    catch (er) { msg.textContent = t('err.' + (er.key || 'server')); msg.hidden = false; }
  };
  setTimeout(() => { const ta = wrap.querySelector('#rd-note'); if (ta) ta.focus(); }, 50);
}

async function act(el) {
  const id = el.dataset.id, a = el.dataset.act;
  const sure = () => confirm(t('adm.confirmDel'));
  try {
    if (a === 'status') {
      const st = el.value, cur = el.dataset.cur || '';
      if (st === 'declined' || st === 'rejected') {
        reasonDialog(async (note) => { await api(`/api/admin/requests/${id}/status`, 'POST', { status: st, note: note }); }, () => { el.value = cur; });
        return;
      }
      await api(`/api/admin/requests/${id}/status`, 'POST', { status: st });
    }
    else if (a === 'decide') {
      if (el.dataset.r === 'approved') { await api(`/api/admin/requests/${id}/status`, 'POST', { status: 'approved' }); render('adm.saved'); return; }
      reasonDialog(async (note) => { await api(`/api/admin/requests/${id}/status`, 'POST', { status: el.dataset.r, note: note }); });
      return;
    }
    else if (a === 'role') await api(`/api/admin/users/${id}`, 'POST', { role: el.value });
    else if (a === 'reset-pw') { const pw = prompt(t('adm.newPw')); if (!pw) return; await api(`/api/admin/users/${id}`, 'POST', { password: pw }); }
    else if (a === 'del-user') { if (!sure()) return; await api(`/api/admin/users/${id}`, 'DELETE'); }
    else if (a === 'del-req') { if (!sure()) return; await api(`/api/admin/requests/${id}`, 'DELETE'); }
    else if (a === 'del-opp') { if (!sure()) return; await api(`/api/admin/opportunities/${id}`, 'DELETE'); }
    else if (a === 'del-offer') { if (!sure()) return; await api(`/api/exchange/${id}`, 'DELETE'); }
    else if (a === 'del-msg') { if (!sure()) return; await api(`/api/admin/messages/${id}`, 'DELETE'); }
    else if (a === 'read-msg') await api(`/api/admin/messages/${id}/read`, 'POST');
    else if (a === 'opp-approve') await api(`/api/admin/opportunities/${id}/status`, 'POST', { status: 'approved' });
    else if (a === 'opp-reject') await api(`/api/admin/opportunities/${id}/status`, 'POST', { status: 'rejected' });
    else if (a === 'edit-opp') { editing = oppCache.find((o) => o.id == id) || null; window.scrollTo({ top: 0, behavior: 'smooth' }); return render(); }
    else if (a === 'cancel-edit') { editing = null; return render(); }
    render(a.startsWith('del') ? 'adm.deleted' : 'adm.saved');
  } catch (er) { alert(t('err.' + (er.key || 'server'))); render(); }
}

document.addEventListener('click', (e) => {
  const tb = e.target.closest('[data-tab]');
  if (tb) { tab = tb.dataset.tab; editing = null; location.hash = tab; return render(); }
  const b = e.target.closest('button[data-act]'); if (b) act(b);
});
document.addEventListener('change', (e) => { if (e.target.matches('select[data-act]')) act(e.target); });
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = (id) => $(id).value;
  try {
    if (e.target.id === 'opp-form') {
      const body = { title_ar: v('t-ar'), title_en: v('t-en'), type: v('t-type'), governorate: v('t-gov'), desc_ar: v('d-ar'), desc_en: v('d-en') };
      if (editing) { await api(`/api/admin/opportunities/${editing.id}`, 'POST', body); editing = null; } else await api('/api/opportunities', 'POST', body);
      render('adm.saved');
    }
    if (e.target.id === 'user-form') {
      await api('/api/admin/users', 'POST', { name: v('u-name'), email: v('u-email'), password: v('u-pass'), role: v('u-role') });
      render('dash.userAdded');
    }
  } catch (er) { alert(t('err.' + (er.key || 'server'))); }
});
document.addEventListener('langchange', () => { if (ME) render(); });
document.addEventListener('ready', () => {
  if (!ME || ME.role !== 'admin') { location.href = 'login.html'; return; }
  render();
});
