// Shared frontend code: helpers, state, api(), and the generic table / form engine
// that every list-style module (Orders, Payments, Inventory, ...) uses.
// Each module file in js/modules/ registers itself in MODULES.

const ROLE = { admin: 'Administrator', staff: 'Staff User' };
const ICON = { dashboard:'📊', orders:'🧾', designs:'🎨', materials:'📦', production:'⚙️', print_queue:'🖨', payments:'💵', deliveries:'🚚', reports:'📈', users:'👥', logs:'🕵️' };
const MODULE_ORDER = ['dashboard','orders','designs','materials','production','print_queue','payments','deliveries','reports','users','logs'];
const MODULES = {};
const PRETTY = { per_sqft: 'Per sq ft', per_piece: 'Per piece' };
const PER = 10;
const LIVE = ['dashboard', 'production', 'print_queue'];     // pages that refresh by themselves every few seconds

// ---- helpers ----
const cnt = (R, fn) => R.filter(fn).length, sum = (R, fn) => R.reduce((s, r) => s + fn(r), 0);
// A stat is [label, count function, optional filter]. With a filter, clicking the card filters the table.
const by = (label, key, v) => [label, R => cnt(R, r => r[key] === v), r => r[key] === v];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso = n => '₱' + Number(n || 0).toLocaleString();
const initials = n => String(n).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const statCard = (l, v, click) => `<div class="stat ${click ? 'click' : ''}" ${click ? `onclick="${click}"` : ''}><small>${l}</small><b>${v}</b></div>`;
// Can this user open that module?  clk() makes an element clickable only if they can.
// RBAC: me.perms[module] = { v: view, c: create, e: edit, d: delete } (decided by the Administrator in Users > Roles & Permissions)
const P = k => ((me && me.perms) || {})[k] || {};
const can = k => k === 'dashboard' || !!P(k).v;
const canCreate = k => !!P(k).c, canEdit = k => !!P(k).e, canDelete = k => !!P(k).d;
// Columns shown in the table (a module may list "cols"; the form still shows every field)
const vf = m => { const f = m.fields.filter(x => x[2] !== 'password' && x[2] !== 'items' && (!m.cols || m.cols.includes(x[0]))); return m.cols ? m.cols.map(c => f.find(x => x[0] === c)).filter(Boolean) : f; };
const unitName = v => PRETTY[v] || v;
const clk = (k, js) => can(k) ? `class="click" onclick="${js}"` : '';
function badge(v) {
  const t = String(v);
  const c = /Completed|Approved|Paid|Done|Ready|Active|In Stock|Verified/.test(t) ? 'b-green' : /Pending|For Review|Revision|Unpaid|Low|Out of Stock|Inactive|Rush/.test(t) ? 'b-red'
    : /Partial|Approval|Queued|Preparing/.test(t) ? 'b-orange' : /Production|Printing|Scheduled|Awaiting|Design Prep|Finishing|Out/.test(t) ? 'b-blue' : '';
  return `<span class="badge ${c}">${esc(t)}</span>`;
}

// ---- state ----
let LK = { orders: [], materials: [], products: [], suppliers: [], customers: [], options: {} }, token = localStorage.getItem('t'), me = JSON.parse(localStorage.getItem('me') || 'null');
let cur = 'dashboard', rows = [], shown = [], pg = 0, editId = null, statIdx = -1, sortKey = null, sortDir = 1, ITEMS = [];

async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 401 && path !== 'login' && path !== 'logout') { hardLogout(); throw new Error('Session expired'); }
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
  return d;
}

// ---- messages and dialogs (the system never uses the browser's alert / confirm boxes) ----
function toast(msg, type = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span><button aria-label="Close" onclick="this.parentNode.remove()">✕</button>`;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), type === 'err' ? 7000 : 4500);
}
let dlgClose = null;
// dialog({ title, html, ok, cancel, danger, wide, onOk, onOpen }) -> Promise.  onOk may throw an Error: its message is shown inside the dialog.
function dialog(o) {
  return new Promise(res => {
    $('#dlg_t').textContent = o.title || ''; $('#dlg_b').innerHTML = o.html || ''; $('#dlg_e').textContent = '';
    const ok = $('#dlg_ok'), cb = $('#dlg_c');
    ok.textContent = o.ok || 'OK'; ok.className = 'btn' + (o.danger ? ' danger' : ''); ok.disabled = false;
    cb.hidden = o.cancel === null; cb.textContent = o.cancel || 'Cancel';
    $('#dlg .card').classList.toggle('wide', !!o.wide);
    const close = v => { $('#dlg').hidden = true; dlgClose = null; res(v); };
    dlgClose = () => close(null); cb.onclick = () => close(null);
    ok.onclick = async () => {
      if (!o.onOk) return close(true);
      ok.disabled = true; $('#dlg_e').textContent = '';
      try { const v = await o.onOk(); close(v === undefined ? true : v); } catch (e) { $('#dlg_e').textContent = e.message; ok.disabled = false; }
    };
    $('#dlg').hidden = false; if (o.onOpen) o.onOpen();
    const f = $('#dlg_b input:not([type=hidden]),#dlg_b select,#dlg_b textarea'); if (f) f.focus(); else ok.focus();
  });
}
const confirmBox = (msg, ok = 'Yes', danger = false) => dialog({ title: 'Please confirm', html: `<p class="dmsg">${esc(msg)}</p>`, ok, danger }).then(v => !!v);

// ---- dropdown lists (Users > Dropdown Lists) ----
const optList = (name, cur) => { const l = [...((LK.options || {})[name] || [])]; if (cur && !l.includes(cur)) l.push(cur); return l; };

// ---- open a module ----
// A module is { label, sub, fields, stats, extra, toolbar, render, board, drawBoard, onOrderPick, readOnly }.
// Modules with their own page (Dashboard, Reports) define render(); the rest use the table below.
function go(k) {
  cur = k; pg = 0; statIdx = -1; sortKey = null; $('#search').value = ''; $('#notes').hidden = true; closeModal(); if (dlgClose) dlgClose();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === (MODULES[k].parent || k)));
  return (MODULES[k].render || table)(k);
}
async function quick(k) { await go(k); openModal(); }
const live = () => LIVE.includes(cur) ? '<span class="livebadge" title="This page refreshes by itself every few seconds"><i></i> Live</span>' : '';

// ---- shortcuts used by clickable cards and links ----
async function goStat(k, i) { if (!can(k)) return; await go(k); pickStat(i); }            // open module, filter by stat card i
async function goStatus(k, status) { if (!can(k)) return; await go(k); const s = $('#sf'); if (s) { s.value = status; filter(); } }
async function goSearch(k, text) { if (!can(k)) return; await go(k); $('#search').value = text; filter(); }
async function viewOrder(id) { if (!can('orders')) return; await go('orders'); openModal(id); }
const openOrder = code => goSearch('orders', code);
function pickStat(i) {                                                                    // click a stat card = filter, click again = clear
  const s = (MODULES[cur].stats || [])[i]; if (!s || !s[2]) return;
  statIdx = statIdx === i ? -1 : i;
  document.querySelectorAll('#view .stat').forEach((el, j) => el.classList.toggle('on', j === statIdx));
  pg = 0; filter();
}
function sortBy(key) { sortDir = sortKey === key ? -sortDir : 1; sortKey = key; pg = 0; filter(); }

// ---- generic table ----
async function table(k) {
  const m = MODULES[k], add = canCreate(k) && !m.readOnly;
  try { LK = await api('lookup'); rows = await api(k); } catch (e) { $('#view').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const sf = m.fields.find(x => (x[0] === 'status' || x[0] === 'stage') && Array.isArray(x[3]));
  $('#view').innerHTML = `<div class="top"><div><h2>${m.label} ${live()}</h2><p class="sub">${m.sub}</p></div>
    <div class="tools"><input id="psearch" class="psearch" type="search" placeholder="🔍 Search ${esc(m.label.toLowerCase())}..." aria-label="Search" oninput="$('#search').value=this.value;pg=0;filter()">
    ${sf && !m.board ? `<select id="sf" onchange="pg=0;filter()"><option value="">All statuses</option>${(m.filterOpts || sf[3]).map(o => `<option>${o}</option>`).join('')}</select>` : ''}
    ${(typeof m.toolbar === 'function' ? m.toolbar() : m.toolbar) || ''}${!m.board ? '<button class="btn ghost" onclick="exportCSV()">⬇ Export</button>' : ''}${add ? '<button class="btn" onclick="openModal()">+ Add New</button>' : ''}</div></div>
    ${m.stats ? `<div class="stats">${m.stats.map(([l, fn, pred], i) => statCard(l, fn(rows), pred ? `pickStat(${i})` : '')).join('')}</div>` : ''}
    ${m.board ? '<div id="board" class="board"></div>' : '<div class="card"><div class="tablewrap"><table id="tbl"></table></div><div id="pager" class="pager"></div></div>'}`;
  filter();
}
function cell(x, r) {
  const [key, , type] = x, v = r[key];
  if (type === 'file') { const u = r[key === 'file' ? 'file_url' : key + '_url']; if (!(v && u)) return esc(v || '—'); const href = `${esc(u)}?t=${token}`, img = /\.(png|jpe?g|gif|webp)$/i.test(u); return `<a href="${href}" target="_blank" onclick="event.stopPropagation()">${img ? `<img class="thumb" src="${href}" alt=""><br>` : '📄 '}${esc(v)}</a>`; }
  if (type === 'material') return esc((LK.materials.find(m => m.id === v) || {}).name || '—');
  if (type === 'product') return esc((LK.products.find(m => m.id === v) || {}).name || '—');
  if (type === 'supplier') return esc((LK.suppliers.find(m => m.id === v) || {}).name || r.supplier || '—');
  if (v === 'per_sqft' || v === 'per_piece') return unitName(v);
  if (/status|stage/i.test(key)) return v ? badge(v) : '—';
  if (/amount|total|paid|cost|price/.test(key)) return peso(v);
  if (key === 'track_code') return v ? `<span class="ref">${esc(v)}</span>` : '—';
  if (key === 'order_code' && v && can('orders')) return `<span class="ref lnk" title="Open this order" onclick="event.stopPropagation();openOrder('${esc(v)}')">#${esc(v)}</span>`;
  if (key === 'code' || key === 'order_code') return `<span class="ref">#${esc(v)}</span>`;
  if (key === 'role') return esc(ROLE[v] || v);
  return esc(v);
}
function draw(list) {
  shown = list;
  const k = cur, m = MODULES[k];
  if (m.board) return m.drawBoard(list);
  const f = vf(m), edit = canEdit(k) && !m.readOnly && !m.addOnly, del = canDelete(k) && !m.readOnly && !m.addOnly, extra = m.extra || [], act = m.actions;
  const pages = Math.max(1, Math.ceil(list.length / PER)); if (pg >= pages) pg = pages - 1; if (pg < 0) pg = 0;
  const part = list.slice(pg * PER, pg * PER + PER), lockedRow = r => m.locked && m.locked(r);
  $('#tbl').innerHTML = `<tr>${f.map(x => `<th class="sort" title="Sort" onclick="sortBy('${x[0]}')">${x[1].replace(/ \(.*\)/, '')}${sortKey === x[0] ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}${extra.map(e => `<th>${e.head}</th>`).join('')}${edit || del || act ? '<th>Actions</th>' : ''}</tr>` +
    part.map(r => `<tr class="${edit && !lockedRow(r) ? 'click' : ''} ${m.rowClass ? m.rowClass(r) : ''}" ${edit && !lockedRow(r) ? `title="Click to edit" onclick="openModal(${r.id})"` : ''}>${f.map(x => `<td>${cell(x, r)}</td>`).join('')}` + extra.map(e => `<td>${e.cell(r)}</td>`).join('') +
      (edit || del || act ? `<td class="acts" onclick="event.stopPropagation()">${act ? act(r) : ''}${edit && !lockedRow(r) ? `<button class="link" onclick="openModal(${r.id})">Edit</button>` : ''}${del ? `<button class="link dng" onclick="del(${r.id})">Delete</button>` : ''}</td>` : '') + '</tr>').join('');
  $('#pager').innerHTML = list.length ? `<span>Showing ${pg * PER + 1}–${pg * PER + part.length} of ${list.length}</span><span><button class="link" onclick="pg--;draw(shown)" ${pg ? '' : 'disabled'}>‹ Prev</button><button class="link" onclick="pg++;draw(shown)" ${pg < pages - 1 ? '' : 'disabled'}>Next ›</button></span>` : '<span>No records found.</span>';
}
function filter() {
  const m = MODULES[cur]; if (!m.fields) return;
  const q = $('#search').value.toLowerCase().trim(), sf = $('#sf') ? $('#sf').value : '', ps = $('#psearch');
  if (ps && ps.value !== $('#search').value && document.activeElement !== ps) ps.value = $('#search').value;
  const key = (m.fields.find(x => x[0] === 'status' || x[0] === 'stage') || [])[0];
  const pred = statIdx >= 0 && m.stats && m.stats[statIdx] ? m.stats[statIdx][2] : null;
  let list = rows.filter(r => (!sf || r[key] === sf) && (!pred || pred(r)) && (!q || JSON.stringify(Object.values(r)).toLowerCase().includes(q)));
  if (sortKey) list = [...list].sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x == null || x === '') return 1; if (y == null || y === '') return -1;       // empty values last
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sortDir;
  });
  draw(list);
}
function exportCSV() {
  const f = vf(MODULES[cur]);
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const csv = [f.map(x => q(x[1])).join(',')].concat(shown.map(r => f.map(x => q(x[2] === 'material' ? (LK.materials.find(m => m.id === r[x[0]]) || {}).name : r[x[0]])).join(','))).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `almarc-${cur}.csv`; a.click();
}
// Refresh the live pages (Dashboard, Production, Print Queue) without closing anything the user is working in
let liveTick = 0;
setInterval(async () => {
  if (!token || !me || document.hidden || !$('#modal') || !$('#modal').hidden || !$('#dlg').hidden || !LIVE.includes(cur)) return;
  const k = cur;
  try {
    if (k === 'production') { const r = await api('production'); if (cur === k && $('#modal').hidden) { rows = r; filter(); } }
    else if (MODULES[k].render) await MODULES[k].render(k);
    if (++liveTick % 3 === 0) notes();
  } catch (e) {}
}, 4000);

// ---- add / edit form ----
const fieldOf = (m, key) => m.fields.find(x => x[0] === key);
function fieldHtml([key, label, type, opts], r, m, id) {
  const req = (m.required || []).includes(key), lab = `<label for="f_${key}">${label}${req ? ' <i class="req">*</i>' : ''}</label>`, err = `<small class="ferr" id="e_${key}"></small>`;
  const cls = `f ${type === 'items' ? 'full' : ''}`; if (type === 'items') return `<div class="f full" id="fw_items"><div id="items_box"></div><small class="ferr" id="e_items"></small></div>`;
  const sel = (list, curv, blank) => `<select id="f_${key}">${blank ? '<option value="">— none —</option>' : ''}${list}</select>`;
  let inner;
  if (type === 'items') inner = '<div id="items_box"></div>';
  else if (type === 'file') inner = `<input id="f_${key}" type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.ai,.psd">${r[key] ? `<small>Current: ${esc(r[key])}</small>` : ''}`;
  else if (type === 'order') inner = `<select id="f_${key}" onchange="fillFromOrder(this.value)"><option value="">— select order —</option>${LK.orders.map(o => `<option value="${esc(o.code)}" ${r[key] === o.code ? 'selected' : ''}>${esc(o.code)} · ${esc(o.customer)}</option>`).join('')}</select>`;
  else if (type === 'material') inner = `<select id="f_${key}"><option value="">— ${req ? 'select material' : 'none'} —</option>${LK.materials.map(x => `<option value="${x.id}" ${r[key] === x.id ? 'selected' : ''}>${esc(x.name)} (${x.on_hand} ${esc(x.unit)} left)</option>`).join('')}</select>`;
  else if (type === 'product') inner = `<select id="f_${key}"><option value="">— select product —</option>${LK.products.map(x => `<option value="${x.id}" ${r[key] === x.id ? 'selected' : ''}>${esc(x.name)} (${unitName(x.unit)})</option>`).join('')}</select>`;
  else if (type === 'supplier') inner = `<select id="f_${key}"><option value="">— none —</option>${LK.suppliers.map(x => `<option value="${x.id}" ${r[key] === x.id ? 'selected' : ''}>${esc(x.name)} (lead time ${x.lead_time_days || 0} days)</option>`).join('')}</select>`;
  else if (type === 'select') {
    const list = typeof opts === 'string' ? optList(opts.slice(4), r[key]) : opts, dflt = r[key] || (!id && (key === 'status' || req) ? list[0] : '');
    inner = `<select id="f_${key}">${typeof opts === 'string' && !req ? '<option value="">— none —</option>' : ''}${list.map(o => `<option value="${esc(o)}" ${dflt === o ? 'selected' : ''}>${esc(key === 'role' ? ROLE[o] : unitName(o))}</option>`).join('')}</select>`;
  } else inner = `<input id="f_${key}" type="${type === 'number' ? 'number' : type}" ${type === 'number' ? 'min="0" step="any"' : ''} value="${type === 'password' ? '' : esc(r[key] ?? '')}" ${type === 'password' ? 'autocomplete="new-password"' : ''}>`;
  return `<div class="${cls}">${lab}${inner}${err}</div>`;
}
async function openModal(id) {
  LK = await api('lookup'); editId = id || null;
  const m = MODULES[cur], r = rows.find(x => x.id === id) || {};
  $('#mtitle').textContent = (id ? 'Edit ' : 'Add ') + m.label; $('#ferr_top').textContent = '';
  $('#modal .card').classList.toggle('wide', m.fields.some(x => x[2] === 'items'));
  const flds = m.fields.filter(x => x[2] !== 'hidden');
  let html;
  if (m.sections) {
    const used = new Set(); html = m.sections.map(([title, keys]) => {
      const fs = flds.filter(x => keys.includes(x[0])); fs.forEach(x => used.add(x[0]));
      return fs.length ? `<fieldset><legend>${title}</legend><div class="fgrid">${fs.map(x => fieldHtml(x, r, m, id)).join('')}</div></fieldset>` : '';
    }).join('');
    const rest = flds.filter(x => !used.has(x[0])); if (rest.length) html += `<div class="fgrid">${rest.map(x => fieldHtml(x, r, m, id)).join('')}</div>`;
  } else html = `<div class="fgrid">${flds.map(x => fieldHtml(x, r, m, id)).join('')}</div>`;
  $('#mform').innerHTML = html;
  // Stock quantity of an existing material is not typed in: it changes only through Stock-in and production usage
  if (cur === 'materials' && id && $('#f_on_hand')) { $('#f_on_hand').disabled = true; $('#f_on_hand').title = 'Use Stock-in to add stock'; }
  // Typing the name of a known customer fills in the saved contact details
  if (cur === 'orders' && $('#f_customer')) {
    $('#f_customer').setAttribute('list', 'clist'); $('#f_customer').insertAdjacentHTML('afterend', `<datalist id="clist">${LK.customers.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist>`);
    $('#f_customer').addEventListener('change', e => {
      const c = LK.customers.find(x => x.name.toLowerCase() === e.target.value.trim().toLowerCase()); if (!c || editId) return;
      for (const [f, v] of [['contact', c.contact_no], ['messenger_name', c.messenger_name], ['email', c.email], ['organization', c.organization], ['address', c.address]]) if ($('#f_' + f) && !$('#f_' + f).value) $('#f_' + f).value = v || '';
    });
  }
  if (m.fields.some(x => x[2] === 'items')) {                                   // order items: existing ones, or one built from an old order
    ITEMS = (r.items && r.items.length ? r.items : (id && r.product ? [{ product: r.product, qty: r.qty || 1, unit_price: r.qty ? r.amount / r.qty : r.amount, line_total: r.amount }] : [])).map(i => ({ ...i }));
    renderItems();
  }
  if (m.onOpen) m.onOpen(r, id);
  $('#modal').hidden = false;
  const f = $('#mform input:not([disabled]),#mform select'); if (f) f.focus();
}

// ---- order items: a table in the order form; "Add item" / "Edit" open a small window ----
const findProduct = x => LK.products.find(p => typeof x === 'number' ? p.id === x : p.name.toLowerCase() === String(x || '').trim().toLowerCase());
const lineTotal = (p, w, h, q, price) => Math.round((p && p.unit === 'per_sqft' ? w * h * q * price : q * price) * 100) / 100;
const sizeText = i => i.size || (i.width_ft > 0 && i.height_ft > 0 ? `${i.width_ft}x${i.height_ft} ft` : '—');
function renderItems() {
  const box = $('#items_box'); if (!box) return;
  let total = 0;
  const body = ITEMS.map((i, n) => {
    const p = findProduct(i.product_id || i.product), t = i.line_total != null && !('_new' in i) ? i.line_total : lineTotal(p, i.width_ft, i.height_ft, i.qty, i.unit_price); total += t;
    return `<tr><td>${esc(i.product)}${i.specs ? `<br><small>${esc(i.specs)}</small>` : ''}</td><td>${esc(sizeText(i))}</td><td>${i.qty}</td><td>${peso(i.unit_price)}</td><td>${peso(t)}</td>
      <td class="acts"><button type="button" class="link" onclick="itemDialog(${n})">Edit</button><button type="button" class="link dng" onclick="ITEMS.splice(${n},1);renderItems()">Remove</button></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="empty">No items yet. Click "+ Add item".</td></tr>';
  box.innerHTML = `<table class="itbl"><tr><th>Product</th><th>Size</th><th>Qty</th><th>Unit price</th><th>Total</th><th></th></tr>${body}</table>
    <div class="itfoot"><button type="button" class="btn ghost" onclick="itemDialog()">+ Add item</button><b>Order total: ${peso(Math.round(total * 100) / 100)}</b></div>`;
  const e = $('#e_items'); if (e && ITEMS.length) e.textContent = '';
}
function itemDialog(n) {
  const it = n == null ? {} : ITEMS[n], prods = LK.products.filter(p => p.status === 'Active' || p.id === it.product_id);
  const html = `<div class="fgrid">
    <div class="f full"><label for="i_prod">Product / service <i class="req">*</i></label><select id="i_prod"><option value="">— select from the price list —</option>${prods.map(p => `<option value="${p.id}" ${it.product_id === p.id ? 'selected' : ''}>${esc(p.name)}${p.size ? ' ' + esc(p.size) : ''} (${unitName(p.unit)} ₱${p.unit_price})</option>`).join('')}</select></div>
    <div class="f" id="i_sq"><label for="i_w">Width (ft) <i class="req">*</i></label><input id="i_w" type="number" min="0" step="any" value="${esc(it.width_ft || '')}"></div>
    <div class="f" id="i_sq2"><label for="i_h">Height (ft) <i class="req">*</i></label><input id="i_h" type="number" min="0" step="any" value="${esc(it.height_ft || '')}"></div>
    <div class="f" id="i_tx"><label for="i_size">Size (e.g. 2x3 in)</label><input id="i_size" value="${esc(it.size || '')}"></div>
    <div class="f"><label for="i_q">Quantity <i class="req">*</i></label><input id="i_q" type="number" min="1" step="1" value="${esc(it.qty || 1)}"></div>
    <div class="f"><label for="i_p">Unit price (₱) <i class="req">*</i></label><input id="i_p" type="number" min="0" step="any" value="${esc(it.unit_price ?? '')}"></div>
    <div class="f full"><label for="i_s">Specifications</label><input id="i_s" value="${esc(it.specs || '')}" placeholder="Laminated, with eyelets, colors..."></div>
    <div class="f full"><b id="i_tot"></b></div></div>`;
  const sync = fromProduct => {
    const p = findProduct(Number($('#i_prod').value)), sq = !!p && p.unit === 'per_sqft';
    $('#i_sq').hidden = $('#i_sq2').hidden = !sq; $('#i_tx').hidden = sq;
    if (fromProduct && p) { $('#i_p').value = p.unit_price; if (!sq && !$('#i_size').value) $('#i_size').value = p.size || ''; }
    const q = Number($('#i_q').value) || 0, pr = Number($('#i_p').value) || 0;
    $('#i_tot').textContent = 'Total: ' + peso(lineTotal(p, Number($('#i_w').value) || 0, Number($('#i_h').value) || 0, q, pr)) + (sq ? '  (price × width × height × quantity)' : '  (price × quantity)');
  };
  return dialog({ title: n == null ? 'Add order item' : 'Edit order item', html, ok: n == null ? 'Add item' : 'Save item', wide: false,
    onOpen() { $('#i_prod').onchange = () => sync(true); ['#i_w', '#i_h', '#i_q', '#i_p'].forEach(s => $(s).oninput = () => sync(false)); sync(false); },
    onOk() {
      const p = findProduct(Number($('#i_prod').value)); if (!p) throw new Error('Select a product from the price list.');
      const w = Number($('#i_w').value) || 0, h = Number($('#i_h').value) || 0, q = Number($('#i_q').value), pr = Number($('#i_p').value);
      if (p.unit === 'per_sqft' && !(w > 0 && h > 0)) throw new Error('Enter the width and height in feet (more than 0).');
      if (!Number.isInteger(q) || q < 1) throw new Error('Quantity must be a whole number, at least 1.');
      if ($('#i_p').value === '' || !(pr >= 0)) throw new Error('Enter the unit price (0 or more).');
      const item = { product_id: p.id, product: p.name, width_ft: p.unit === 'per_sqft' ? w : 0, height_ft: p.unit === 'per_sqft' ? h : 0, size: p.unit === 'per_sqft' ? '' : $('#i_size').value.trim(), qty: q, unit_price: pr, specs: $('#i_s').value.trim(), _new: 1 };
      item.line_total = lineTotal(p, w, h, q, pr); delete item._new;
      if (n == null) ITEMS.push(item); else ITEMS[n] = { ...ITEMS[n], ...item };
      renderItems();
    } });
}
// Picking an order fills in the matching fields; each module says which ones (onOrderPick)
function fillFromOrder(code) {
  const o = LK.orders.find(x => x.code === code), m = MODULES[cur]; if (!o || editId || !m.onOrderPick) return;
  m.onOrderPick(o, (id, v) => { const el = $('#f_' + id); if (el && !el.value) el.value = v; });
}
function closeModal() { $('#modal').hidden = true; }

// ---- validation: every message appears under its own field ----
const RE_PHONE = /^[0-9+\-() ]{7,20}$/, RE_MAIL = /^\S+@\S+\.\S+$/;
function validateForm(m, vals) {
  const E = {};
  const label = k => (fieldOf(m, k) || [k, k])[1].replace(/ \(.*\)/, '');
  for (const k of m.required || []) { const f = fieldOf(m, k); if (f && f[2] !== 'file' && String(vals[k] ?? '').trim() === '') E[k] = `${label(k)} is required.`; }
  for (const [k, , type] of m.fields) {
    const v = vals[k]; if (E[k] || v == null || v === '') continue;
    if (type === 'number' && (isNaN(v) || v < 0)) E[k] = `${label(k)} must be a number, 0 or more.`;
    if (/^(contact|contact_no)$/.test(k) && !RE_PHONE.test(String(v).trim())) E[k] = 'Enter a valid contact number (digits only, 7 to 20 characters).';
    if (k === 'email' && !RE_MAIL.test(String(v).trim())) E[k] = 'Enter a valid email address, e.g. name@example.com.';
  }
  for (const k of m.positive || []) if (!E[k] && !(Number(vals[k]) > 0)) E[k] = `${label(k)} must be more than 0.`;
  if (m.validate) Object.assign(E, m.validate(vals) || {});
  return E;
}
function showErrors(E) {
  document.querySelectorAll('.ferr').forEach(e => e.textContent = ''); document.querySelectorAll('.bad').forEach(e => e.classList.remove('bad'));
  let first = null;
  for (const [k, msg] of Object.entries(E)) { const e = $('#e_' + k); if (e) { e.textContent = msg; const el = $('#f_' + k); if (el) { el.classList.add('bad'); if (!first) first = el; } } else $('#ferr_top').textContent = msg; }
  if (first) first.focus();
}
async function save() {
  const m = MODULES[cur], body = {}, r = rows.find(x => x.id === editId) || {};
  $('#ferr_top').textContent = '';
  for (const [key, , type] of m.fields) {
    const el = $('#f_' + key);
    if (type === 'items') { body[key] = ITEMS.map(i => ({ ...i })); continue; }
    if (type === 'hidden' || !el) continue;
    if (type === 'file') continue;
    if (el.disabled) { body[key] = r[key]; continue; }
    const v = el.value; body[key] = type === 'number' ? (v === '' ? '' : Number(v)) : ['material', 'product', 'supplier'].includes(type) ? (v ? Number(v) : null) : v.trim ? (type === 'password' ? v : v.trim()) : v;
  }
  const E = validateForm(m, body);
  if (m.fields.some(x => x[2] === 'items') && !ITEMS.length) E.items = 'Add at least one order item.';
  if (Object.keys(E).length) { showErrors(E); return; }
  showErrors({});
  const btn = $('#msave'); btn.disabled = true;
  try {
    for (const [key, , type] of m.fields) {
      if (type !== 'file') continue;
      const uk = key === 'file' ? 'file_url' : key + '_url', f = $('#f_' + key).files[0];
      body[key] = r[key] || ''; body[uk] = r[uk] || null;
      if (f) {
        if (f.size > 10 * 1024 * 1024) throw new Error('File too large (max 10 MB).');
        const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(f); });
        const u = await api('upload', 'POST', { name: f.name, data });
        body[key] = f.name; body[uk] = u.url;
      }
    }
    const d = await api(editId ? `${cur}/${editId}` : cur, editId ? 'PUT' : 'POST', body);
    closeModal(); toast(editId ? 'Changes saved.' : `${m.label} record added.`); if (d.warning) toast(d.warning, 'warn');
    await table(cur); notes();
  } catch (e) { $('#ferr_top').textContent = e.message; }
  btn.disabled = false;
}
async function del(id) {
  if (!(await confirmBox('Delete this record? This cannot be undone.', 'Delete', true))) return;
  try { await api(`${cur}/${id}`, 'DELETE'); toast('Record deleted.'); table(cur); notes(); } catch (e) { toast(e.message, 'err'); }
}
