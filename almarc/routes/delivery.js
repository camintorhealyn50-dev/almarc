// Delivery module (table: deliveries)
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => crud(app, 'deliveries', {
  cols: ['order_code', 'recipient', 'type', 'schedule', 'contact', 'address', 'status'],
  required: ['order_code', 'recipient'],
  async afterWrite(b) {                                              // a completed delivery completes the order
    if (b.status === 'Completed' && b.order_code)
      await db.run("UPDATE orders SET status='Completed' WHERE code=?", [b.order_code]);
    return null;
  }
});
