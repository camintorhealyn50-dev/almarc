// Public order tracking: a customer enters the order number and the last 4 digits of the contact number.
// Returns status only (no prices of other orders, no personal data). Registered BEFORE the login check.
const { db, wrap } = require('../lib/common');
const tries = new Map();
const digits = s => String(s || '').replace(/\D/g, '');

module.exports = app => {
  app.get('/api/track', wrap(async (req, res) => {
    const key = req.ip, t = tries.get(key) || { n: 0, t: Date.now() };
    if (Date.now() - t.t > 600000) { t.n = 0; t.t = Date.now(); }
    if (t.n >= 10) return res.status(429).json({ error: 'Too many tries. Please try again in 10 minutes.' });
    const code = String(req.query.code || '').trim().toUpperCase(), last4 = digits(req.query.last4).slice(-4);
    const o = code && last4.length === 4 ? await db.get('SELECT * FROM orders WHERE UPPER(code)=?', [code]) : null;
    if (!o || digits(o.contact).slice(-4) !== last4) {
      t.n++; tries.set(key, t);
      return res.status(404).json({ error: 'Order not found. Check the order number and the last 4 digits of your contact number.' });
    }
    const [pr, dl, pays, items] = await Promise.all([
      db.get('SELECT stage FROM production WHERE order_code=? ORDER BY id DESC', [o.code]),
      db.get('SELECT status,`type`,`schedule` FROM deliveries WHERE order_code=? ORDER BY id DESC', [o.code]),
      db.all('SELECT paid FROM payments WHERE order_code=?', [o.code]),
      db.all('SELECT product,size,qty FROM order_items WHERE order_id=?', [o.id])
    ]);
    const paid = pays.reduce((s, p) => s + Number(p.paid || 0), 0), amount = Number(o.amount || 0);
    res.json({
      code: o.code, track_code: o.track_code, customer: o.customer.split(' ')[0], status: o.status, due_date: o.due_date,
      items: items.length ? items : [{ product: o.product, qty: o.qty }],
      production: pr ? pr.stage : null, delivery: dl ? dl.status : null,
      amount, paid, balance: Math.max(0, amount - paid)
    });
  }));
};
