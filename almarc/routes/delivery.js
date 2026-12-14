// Delivery module (table: deliveries). Delivery is linked to the order by the concatenated tracking code.
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => crud(app, 'deliveries', {
  cols: ['order_code', 'recipient', 'type', 'schedule', 'contact', 'address', 'status'],
  required: ['order_code', 'recipient'],
  listExtra: ',track_code,(SELECT o.status FROM orders o WHERE o.code=deliveries.order_code) AS order_status',
  async afterWrite(b, id) {
    const o = b.order_code ? await db.get('SELECT code,track_code FROM orders WHERE code=?', [b.order_code]) : null;
    if (o) await db.run('UPDATE deliveries SET track_code=? WHERE id=?', [o.track_code, id]);
    if (b.status === 'Completed' && b.order_code)                     // a completed delivery completes the order
      await db.run("UPDATE orders SET status='Completed' WHERE code=?", [b.order_code]);
    return null;
  }
});
