// Shared backend helpers used by every module.
const db = require('../db');

const SESSION_MS = 8 * 3600 * 1000;

// Numeric fields that can never be negative (checked on every create/update)
const NUM = ['qty', 'amount', 'on_hand', 'reorder_level', 'cost', 'total', 'paid', 'material_qty', 'agreed_price', 'units_per_purchase', 'unit_price', 'qty_per_unit', 'qty_received', 'unit_cost', 'lead_time_days', 'width_ft', 'height_ft'];

// Role permissions (RBAC). The matrix lives in the table role_permissions: per role, per module -> view / create / edit / delete.
// ACCESS[role] is the list of modules a role may open (view); it is rebuilt every time the permissions change.
const ACCESS = { admin: [], staff: [] };
const PERM = {};                                               // PERM[role][module] = { v, c, e, d }
async function loadPerms() {
  for (const k of Object.keys(PERM)) delete PERM[k];
  for (const r of await db.all('SELECT role,module,can_view,can_create,can_edit,can_delete FROM role_permissions'))
    (PERM[r.role] = PERM[r.role] || {})[r.module] = { v: !!r.can_view, c: !!r.can_create, e: !!r.can_edit, d: !!r.can_delete };
  for (const role of Object.keys(ACCESS)) { ACCESS[role].length = 0; for (const [m, p] of Object.entries(PERM[role] || {})) if (p.v) ACCESS[role].push(m); }
}
// allow('staff', 'orders', 'e') -> may this role edit orders?   (act: v = view, c = create, e = edit, d = delete)
const allow = (role, mod, act) => !!(PERM[role] && PERM[role][mod] && PERM[role][mod][act]);

const nowStr = () => new Date(Date.now() + 288e5).toISOString().slice(0, 16).replace('T', ' ');
const today = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10);

const log = (user, action, module, detail) =>
  db.run('INSERT INTO logs(`at`,`user`,action,module,detail) VALUES(?,?,?,?,?)',
    [nowStr(), user, action, module, String(detail || '').slice(0, 200)]);

const label = (b, id) => b.code || b.ref || b.name || b.order_code || b.recipient || ('#' + id);

// Next running number, e.g. await nextCode('orders', 'code', 'AL-', 4) -> AL-0249
async function nextCode(table, col, prefix, width) {
  let max = 0;
  (await db.all(`SELECT ${col} c FROM ${table} WHERE ${col} LIKE ?`, [prefix + '%'])).forEach(x => {
    const n = parseInt(String(x.c).slice(prefix.length), 10);
    if (n > max) max = n;
  });
  return prefix + String(max + 1).padStart(width, '0');
}

// Wraps an async route so a database error becomes a JSON error instead of a crash
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(e => {
  console.error(e);
  if (!res.headersSent) res.status(500).json({ error: 'Server error: ' + e.message });
});

module.exports = { db, SESSION_MS, NUM, ACCESS, PERM, loadPerms, allow, nowStr, today, log, label, nextCode, wrap };
