// Production module
const crud = require('../lib/crud');
const { db } = require('../lib/common');
const { deduct } = require('../lib/stock');

module.exports = app => crud(app, 'production', {
  cols: ['order_code', 'description', 'stage', 'assigned_to', 'scheduled_date', 'priority'],
  required: ['order_code'],
  async afterWrite(b) {
    let warning = null;
    if (b.order_code) {
      // The stage moves the linked order's status
      const st = b.stage === 'Done' ? 'Ready' : ['Design Prep', 'Printing', 'Finishing'].includes(b.stage) ? 'In Production' : null;
      if (st) await db.run("UPDATE orders SET status=? WHERE code=? AND status<>'Completed'", [st, b.order_code]);
      // ...and deducts the material once
      for (const o of await db.all('SELECT * FROM orders WHERE code=?', [b.order_code])) warning = (await deduct(o)) || warning;
    }
    return warning;
  }
});
