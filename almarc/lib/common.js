// Shared backend helpers used by every module.
const db = require('../db');

const SESSION_MS = 8 * 3600 * 1000;

// Numeric fields that can never be negative (checked on every create/update)
const NUM = ['qty', 'amount', 'on_hand', 'reorder_level', 'cost', 'total', 'paid', 'material_qty', 'agreed_price', 'units_per_purchase', 'unit_price', 'qty_per_unit', 'qty_received', 'unit_cost', 'lead_time_days'];

// Which modules each role may use
const ACCESS = {
  // Administrator (owner/manager): everything except Design Approval (done by staff)
  admin: ['orders', 'materials', 'production', 'print_queue', 'payments', 'deliveries', 'reports', 'users', 'logs', 'products', 'product_materials', 'suppliers', 'stock_in', 'usage'],
  // Staff User: the daily work (orders, designs, inventory and stock-in, production, print queue, payments, pickup/delivery)
  staff: ['orders', 'designs', 'materials', 'production', 'print_queue', 'payments', 'deliveries', 'suppliers', 'stock_in', 'usage', 'logs']
};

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

module.exports = { db, SESSION_MS, NUM, ACCESS, nowStr, today, log, label, nextCode, wrap };
