// Delivery / pickup module (table: deliveries)
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => crud(app, 'deliveries', {
  cols: ['order_code', 'track_code', 'recipient', 'type', 'schedule', 'contact', 'address', 'status'],
  required: ['order_code', 'recipient'],
  listExtra: ',(SELECT stage FROM production p WHERE p.order_code=deliveries.order_code ORDER BY p.id DESC LIMIT 1) AS production_stage,(SELECT status FROM orders o WHERE o.code=deliveries.order_code) AS order_status,(SELECT product FROM orders o WHERE o.code=deliveries.order_code) AS order_products',
  async validate(b) {
    const o = await db.get('SELECT status FROM orders WHERE code=?', [b.order_code]);
    if (!o) return 'Choose an existing order';
    if (o.status === 'Cancelled') return 'This order was cancelled.';
    if (b.contact && !/^[0-9+\-() ]{7,20}$/.test(String(b.contact).trim())) return 'Enter a valid contact number';
    return null;
  },
  async beforeCreate(b) { const o = await db.get('SELECT track_code FROM orders WHERE code=?', [b.order_code]); b.track_code = o && o.track_code; },
  async afterUpdate(b) { const o = await db.get('SELECT track_code FROM orders WHERE code=?', [b.order_code]); if (o) await db.run('UPDATE deliveries SET track_code=? WHERE order_code=?', [o.track_code, b.order_code]); },
  async afterWrite(b) {                                              // a completed delivery completes the order
    if (b.status === 'Completed' && b.order_code)
      await db.run("UPDATE orders SET status='Completed' WHERE code=? AND status<>'Cancelled'", [b.order_code]);
    return null;
  }
});
