// Payments module. Actions straight from the table: Receive Payment (adds to the amount paid) and Verify.
const crud = require('../lib/crud');
const { db, allow, today, nextCode, log, wrap } = require('../lib/common');

module.exports = app => {
  app.post('/api/payments/:id/receive', wrap(async (req, res) => {
    if (!allow(req.user.role, 'payments', 'e')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const p = await db.get('SELECT * FROM payments WHERE id=?', [Number(req.params.id)]);
    if (!p) return res.status(404).json({ error: 'Payment not found' });
    const o = await db.get('SELECT status FROM orders WHERE code=?', [p.order_code]);
    if (o && o.status === 'Cancelled') return res.status(400).json({ error: 'This order was cancelled. No payment can be received.' });
    const b = req.body || {}, amt = Number(b.amount), bal = (p.total || 0) - (p.paid || 0);
    if (!(amt > 0)) return res.status(400).json({ error: 'Enter the amount received (more than 0).' });
    if (amt > bal + 0.001) return res.status(400).json({ error: `The amount is more than the balance (${bal.toFixed(2)}).` });
    const method = b.method || p.method || 'Cash';
    if (method === 'GCash' && !String(b.reference_no || p.reference_no || '').trim()) return res.status(400).json({ error: 'Enter the GCash reference number.' });
    await db.run('UPDATE payments SET paid=paid+?, method=?, reference_no=?, pay_date=?, verification_status=? WHERE id=?',
      [amt, method, String(b.reference_no || p.reference_no || ''), b.pay_date || today(), method === 'GCash' ? 'Pending' : 'Verified', p.id]);
    await log(req.user.name, 'Received payment', 'payments', `${p.ref}: ${amt}`);
    res.json({ ok: true });
  }));
  app.post('/api/payments/:id/verify', wrap(async (req, res) => {
    if (!allow(req.user.role, 'payments', 'e')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const p = await db.get('SELECT * FROM payments WHERE id=?', [Number(req.params.id)]);
    if (!p) return res.status(404).json({ error: 'Payment not found' });
    await db.run("UPDATE payments SET verification_status='Verified' WHERE id=?", [p.id]);
    await log(req.user.name, 'Verified payment', 'payments', p.ref);
    res.json({ ok: true });
  }));

  crud(app, 'payments', {
    cols: ['ref', 'order_code', 'customer', 'total', 'paid', 'method', 'pay_date', 'reference_no', 'verification_status'],
    required: ['order_code'],
    validate: async b => {
      const o = await db.get('SELECT status FROM orders WHERE code=?', [b.order_code]);
      if (!o) return 'Choose an existing order';
      if (o.status === 'Cancelled') return 'This order was cancelled.';
      if (Number(b.paid) > Number(b.total)) return 'Paid amount cannot exceed the total amount';
      if (b.method === 'GCash' && !String(b.reference_no || '').trim()) return 'Enter the GCash reference number';
      return null;
    },
    async beforeCreate(b) {
      b.ref = b.ref || await nextCode('payments', 'ref', 'PAY-', 4);
      b.pay_date = b.pay_date || today();
      b.verification_status = b.verification_status || (b.method === 'GCash' ? 'Pending' : 'Verified');
    }
  });
};
