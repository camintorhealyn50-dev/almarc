// Shared frontend code: helpers, state, api(), and the generic table / form engine
// that every list-style module (Orders, Payments, Inventory, ...) uses.
// Each module file in js/modules/ registers itself in MODULES.

const ROLE = { admin: 'Administrator', staff: 'Staff User' };
const ICON = { dashboard:'📊', orders:'🧾', designs:'🎨', materials:'📦', production:'⚙️', print_queue:'🖨️', payments:'💵', deliveries:'🚚', reports:'📈', users:'👥', logs:'🕵️' };
const MODULE_ORDER = ['dashboard','orders','designs','materials','production','print_queue','payments','deliveries','reports','users','logs'];
const MODULES = {};
const PRETTY = { per_sqft: 'Per sq ft', per_piece: 'Per piece' };
const PER = 10;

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
const can = k => k === 'dashboard' || me.allowed.includes(k);
const canEdit = k => me.allowed.includes(k);
// Columns shown in the table (a module may list "cols"; the form still shows every field)
const vf = m => m.fields.filter(x => x[2] !== 'password' && x[2] !== 'items' && (!m.cols || m.cols.includes(x[0])));
const unitName = v => PRETTY[v] || v;
const clk = (k, js) => can(k) ? `class="click" onclick="${js}"` : '';
function badge(v) {
  const t = String(v);
  const c = /Completed|Approved|Paid|Done|Ready|Active|In Stock|Verified/.test(t) ? 'b-green' : /Pending|For Review|Revision|Unpaid|Low|Out of Stock|Inactive|Rush/.test(t) ? 'b-red'
    : /Partial|Approval|Queued|Preparing/.test(t) ? 'b-orange' : /Production|Printing|Scheduled|Awaiting|Design Prep|Finishing|Out/.test(t) ? 'b-blue' : '';
  return `<span class="badge ${c}">${esc(t)}</span>`;
}

// ---- state ----
let LK = { orders: [], materials: [], products: [], suppliers: [], customers: [] }, token = localStorage.getItem('t'), me = JSON.parse(localStorage.getItem('me') || 'null');
let cur = 'dashboard', rows = [], shown = [], pg = 0, editId = null, statIdx = -1, sortKey = null, sortDir = 1;

async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json();
  if (r.status === 401 && path !== 'login' && path !== 'logout') { hardLogout(); throw new Error('Session expired'); }
  if (!r.ok) throw new Error(d.error || 'Error');
  return d;
}

// ---- open a module ----
// A module is { label, sub, fields, stats, extra, toolbar, render, board, drawBoard, onOrderPick, readOnly }.
// Modules with their own page (Dashboard, Reports) define render(); the rest use the table below.
function go(k) {
  cur = k; pg = 0; statIdx = -1; sortKey = null; $('#search').value = ''; $('#notes').hidden = true;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === (MODULES[k].parent || k)));
  return (MODULES[k].render || table)(k);
}
async function quick(k) { await go(k); openModal(); }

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
  const m = MODULES[k], w = canEdit(k) && !m.readOnly, a = w || (canEdit(k) && m.addOnly && !m.readOnly);
  try { LK = await api('lookup'); rows = await api(k); } catch (e) { $('#view').innerHTML = `<p class="err">${e.message}</p>`; return; }
  const sf = m.fields.find(x => (x[0] === 'status' || x[0] === 'stage') && x[3]);
  $('#view').innerHTML = `<div class="top"><div><h2>${m.label}</h2><p class="sub">${m.sub}</p></div>
    <div class="tools">${sf && !m.board ? `<select id="sf" onchange="pg=0;filter()"><option value="">All statuses</option>${sf[3].map(o => `<option>${o}</option>`).join('')}</select>` : ''}
    ${(typeof m.toolbar === 'function' ? m.toolbar() : m.toolbar) || ''}${!m.board ? '<button class="btn ghost" onclick="exportCSV()">⬇ Export</button>' : ''}${a ? '<button class="btn" onclick="openModal()">+ Add New</button>' : ''}</div></div>
    ${m.stats ? `<div class="stats">${m.stats.map(([l, fn, pred], i) => statCard(l, fn(rows), pred ? `pickStat(${i})` : '')).join('')}</div>` : ''}
    ${m.board ? '<div id="board" class="board"></div>' : '<div class="card"><div class="tablewrap"><table id="tbl"></table></div><div id="pager" class="pager"></div></div>'}`;
  draw(rows);
}
function cell(x, r) {
  const [key, , type] = x, v = r[key];
  if (type === 'file') { const u = r[key === 'file' ? 'file_url' : key + '_url']; if (!(v && u)) return esc(v || '—'); const href = `${esc(u)}?t=${token}`, img = /\.(png|jpe?g|gif|webp)$/i.test(u); return `<a href="${href}" target="_blank" onclick="event.stopPropagation()">${img ? `<img class="thumb" src="${href}" alt=""><br>` : '📄 '}${esc(v)}</a>`; }
  if (type === 'material') return esc((LK.materials.find(m => m.id === v) || {}).name || '—');
  if (type === 'product') return esc((LK.products.find(m => m.id === v) || {}).name || '—');
  if (type === 'supplier') return esc((LK.suppliers.find(m => m.id === v) || {}).name || r.supplier || '—');
  if (v === 'per_sqft' || v === 'per_piece') return unitName(v);
  if (/status|stage/i.test(key)) return badge(v);
  if (/amount|total|paid|cost|price/.test(key)) return peso(v);
  if (key === 'order_code' && v && can('orders')) return `<span class="ref lnk" title="Open this order" onclick="event.stopPropagation();openOrder('${esc(v)}')">#${esc(v)}</span>`;
  if (key === 'code' || key === 'order_code') return `<span class="ref">#${esc(v)}</span>`;
  if (key === 'role') return esc(ROLE[v] || v);
  return esc(v);
}
function draw(list) {
  shown = list;
  const k = cur, m = MODULES[k];
  if (m.board) return m.drawBoard(list);
  const f = vf(m), w = canEdit(k) && !m.readOnly && !m.addOnly, extra = m.extra || [];
  const pages = Math.max(1, Math.ceil(list.length / PER)); if (pg >= pages) pg = pages - 1; if (pg < 0) pg = 0;
  const part = list.slice(pg * PER, pg * PER + PER);
  $('#tbl').innerHTML = `<tr>${f.map(x => `<th class="sort" title="Sort" onclick="sortBy('${x[0]}')">${x[1].replace(/ \(.*\)/, '')}${sortKey === x[0] ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}${extra.map(e => `<th>${e.head}</th>`).join('')}${w ? '<th></th>' : ''}</tr>` +
    part.map(r => `<tr ${w ? `class="click" title="Click to edit" onclick="openModal(${r.id})"` : ''}>${f.map(x => `<td>${cell(x, r)}</td>`).join('')}` + extra.map(e => `<td>${e.cell(r)}</td>`).join('') +
      (w ? `<td><button class="link" onclick="event.stopPropagation();openModal(${r.id})">Edit</button><button class="link" onclick="event.stopPropagation();del(${r.id})">Delete</button></td>` : '') + '</tr>').join('');
  $('#pager').innerHTML = list.length ? `<span>Showing ${pg * PER + 1}–${pg * PER + part.length} of ${list.length}</span><span><button class="link" onclick="pg--;draw(shown)" ${pg ? '' : 'disabled'}>‹ Prev</button><button class="link" onclick="pg++;draw(shown)" ${pg < pages - 1 ? '' : 'disabled'}>Next ›</button></span>` : '<span>No records found.</span>';
}
function filter() {
  const m = MODULES[cur]; if (!m.fields) return;
  const q = $('#search').value.toLowerCase(), sf = $('#sf') ? $('#sf').value : '';
  const key = (m.fields.find(x => x[0] === 'status' || x[0] === 'stage') || [])[0];
  const pred = statIdx >= 0 && m.stats && m.stats[statIdx] ? m.stats[statIdx][2] : null;
  let list = rows.filter(r => (!sf || r[key] === sf) && (!pred || pred(r)) && JSON.stringify(Object.values(r)).toLowerCase().includes(q));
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

// ---- add / edit form ----
async function openModal(id) {
  LK = await api('lookup'); editId = id || null;
  const r = rows.find(x => x.id === id) || {};
  $('#mtitle').textContent = (id ? 'Edit ' : 'Add ') + MODULES[cur].label;
  $('#modal .card').classList.toggle('wide', MODULES[cur].fields.some(x => x[2] === 'items'));
  $('#mform').innerHTML = MODULES[cur].fields.filter(x => x[2] !== 'hidden').map(([key, label, type, opts]) => `<div class="f ${type === 'items' ? 'full' : ''}"><label>${label}</label>` +
    (type === 'items' ? `<div id="f_${key}" class="items"></div><button type="button" class="btn ghost" onclick="addItem()">+ Add item</button> <b id="itotal" class="itotal"></b>`
      : type === 'file' ? `<input id="f_${key}" type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.ai,.psd">${r[key] ? `<small>Current: ${esc(r[key])}</small>` : ''}`
      : type === 'order' ? `<select id="f_${key}" onchange="fillFromOrder(this.value)"><option value="">— select order —</option>${LK.orders.map(o => `<option value="${esc(o.code)}" ${r[key] === o.code ? 'selected' : ''}>${esc(o.code)} · ${esc(o.customer)}</option>`).join('')}</select>`
      : type === 'material' ? `<select id="f_${key}"><option value="">— none —</option>${LK.materials.map(m => `<option value="${m.id}" ${r[key] === m.id ? 'selected' : ''}>${esc(m.name)} (${m.on_hand} ${esc(m.unit)} left)</option>`).join('')}</select>`
      : type === 'product' ? `<select id="f_${key}"><option value="">— select product —</option>${LK.products.map(m => `<option value="${m.id}" ${r[key] === m.id ? 'selected' : ''}>${esc(m.name)}${m.size ? ' · ' + esc(m.size) : ''} (${unitName(m.unit)})</option>`).join('')}</select>`
      : type === 'supplier' ? `<select id="f_${key}"><option value="">— none —</option>${LK.suppliers.map(m => `<option value="${m.id}" ${r[key] === m.id ? 'selected' : ''}>${esc(m.name)} (lead time ${m.lead_time_days || 0} days)</option>`).join('')}</select>`
      : type === 'select' ? `<select id="f_${key}">${opts.map(o => `<option value="${o}" ${(r[key] || (key === 'status' && !id ? opts[0] : '')) === o ? 'selected' : ''}>${key === 'role' ? ROLE[o] : unitName(o)}</option>`).join('')}</select>`
      : `<input id="f_${key}" type="${type}" value="${type === 'password' ? '' : esc(r[key])}">`) + '</div>').join('');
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
  for (const x of MODULES[cur].fields.filter(x => x[2] === 'items')) {          // order items: existing ones, or one row built from an old order
    const list = r[x[0]] && r[x[0]].length ? r[x[0]] : (id && r.product ? [{ product: r.product, qty: r.qty || 1, unit_price: r.qty ? r.amount / r.qty : r.amount }] : [{}]);
    list.forEach(i => addItem(i));
  }
  $('#modal').hidden = false;
}
// One row of the order items editor: product/service, size, quantity, unit price, specifications.
// The line total is the automatic quotation: price x width x height x quantity for "per sq ft" products, otherwise price x quantity.
const findProduct = name => LK.products.find(p => p.name.toLowerCase() === String(name || '').trim().toLowerCase() && p.status === 'Active');
const lineTotal = (p, w, h, q, price) => (p && p.unit === 'per_sqft' ? w * h * q * price : q * price);
function addItem(i = {}) {
  const d = document.createElement('div'); d.className = 'irow';
  const v = x => esc(i[x] ?? '');
  d.innerHTML = `<input class="i_product" list="plist" placeholder="Product / service" value="${v('product')}">
    <input class="i_w" type="number" min="0" step="any" placeholder="Width ft" value="${v('width_ft')}">
    <input class="i_h" type="number" min="0" step="any" placeholder="Height ft" value="${v('height_ft')}">
    <input class="i_size" placeholder="Size (e.g. 2x3 in)" value="${v('size')}">
    <input class="i_q" type="number" min="1" step="1" placeholder="Qty" value="${v('qty') || 1}">
    <input class="i_p" type="number" min="0" step="any" placeholder="Unit price ₱" value="${v('unit_price')}">
    <input class="i_s" placeholder="Specifications" value="${v('specs')}">
    <span class="i_t"></span>
    <button type="button" class="link" title="Remove item" onclick="this.parentNode.remove();itemTotal()">✕</button>`;
  d.oninput = e => {
    if (e.target.classList.contains('i_product')) {                      // choosing a product fills in its listed price and size
      const p = findProduct(e.target.value);
      if (p) {
        d.querySelector('.i_p').value = p.unit_price;
        if (!d.querySelector('.i_size').value) d.querySelector('.i_size').value = p.size || '';
      }
    }
    itemTotal();
  };
  $('.items').appendChild(d);
  if (!$('#plist')) $('.items').insertAdjacentHTML('afterend', `<datalist id="plist">${LK.products.filter(p => p.status === 'Active').map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>`);
  itemTotal();
}
function itemRows() {
  return [...document.querySelectorAll('.items .irow')].map(d => {
    const name = d.querySelector('.i_product').value.trim(), p = findProduct(name);
    return { product: name, product_id: p ? p.id : null, size: d.querySelector('.i_size').value.trim(),
      width_ft: Number(d.querySelector('.i_w').value) || 0, height_ft: Number(d.querySelector('.i_h').value) || 0,
      qty: Number(d.querySelector('.i_q').value) || 0, unit_price: Number(d.querySelector('.i_p').value) || 0, specs: d.querySelector('.i_s').value.trim() };
  }).filter(i => i.product);
}
function itemTotal() {
  let total = 0;
  document.querySelectorAll('.items .irow').forEach(d => {
    const p = findProduct(d.querySelector('.i_product').value), n = c => Number(d.querySelector(c).value) || 0;
    const t = lineTotal(p, n('.i_w'), n('.i_h'), n('.i_q'), n('.i_p')); total += t;
    d.querySelector('.i_t').textContent = p ? `${unitName(p.unit)} · ${peso(Math.round(t * 100) / 100)}` : peso(Math.round(t * 100) / 100);
  });
  const el = $('#itotal'); if (el) el.textContent = 'Total: ' + peso(Math.round(total * 100) / 100);
}
// Picking an order fills in the matching fields; each module says which ones (onOrderPick)
function fillFromOrder(code) {
  const o = LK.orders.find(x => x.code === code), m = MODULES[cur]; if (!o || editId || !m.onOrderPick) return;
  m.onOrderPick(o, (id, v) => { const el = $('#f_' + id); if (el && !el.value) el.value = v; });
}
function closeModal() { $('#modal').hidden = true; }
async function save() {
  const body = {}, r = rows.find(x => x.id === editId) || {};
  try {
    for (const [key, , type] of MODULES[cur].fields) {
      const el = $('#f_' + key);
      if (type === 'items') { body[key] = itemRows(); continue; }
      if (type === 'hidden') continue;                                   // worked out by the server (e.g. order total)
      if (type === 'file') {
        const uk = key === 'file' ? 'file_url' : key + '_url';
        body[key] = r[key] || ''; body[uk] = r[uk] || null;
        const f = el.files[0];
        if (f) {
          if (f.size > 10 * 1024 * 1024) throw new Error('File too large (max 10 MB)');
          const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(f); });
          const u = await api('upload', 'POST', { name: f.name, data });
          body[key] = f.name; body[uk] = u.url;
        }
      } else { const v = el.value; body[key] = type === 'number' ? Number(v) : ['material', 'product', 'supplier'].includes(type) ? (v ? Number(v) : null) : v; }
    }
    const d = await api(editId ? `${cur}/${editId}` : cur, editId ? 'PUT' : 'POST', body);
    closeModal(); if (d.warning) alert(d.warning); table(cur); notes();
  } catch (e) { alert(e.message); }
}
async function del(id) {
  if (!confirm('Delete this record?')) return;
  try { await api(`${cur}/${id}`, 'DELETE'); table(cur); notes(); } catch (e) { alert(e.message); }
}
