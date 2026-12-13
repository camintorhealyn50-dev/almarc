// Production module
const crud = require('../lib/crud');
const { db } = require('../lib/common');
const { deductJob } = require('../lib/stock');

module.exports = app => crud(app, 'production', {
  cols: ['order_code', 'description', 'stage', 'assigned_to', 'scheduled_date', 'priority'],
  required: ['order_code'],
  listExtra: ',(SELECT due_date FROM orders o WHERE o.code=production.order_code) AS due_date',   // used to order the queue
  async afterWrite(b, id) {
    let warning = null;
    if (b.order_code) {
      // The stage moves the linked order's status
      const st = b.stage === 'Done' ? 'Ready' : ['Design Prep', 'Printing', 'Finishing'].includes(b.stage) ? 'In Production' : null;
      if (st) await db.run("UPDATE orders SET status=? WHERE code=? AND status<>'Completed'", [st, b.order_code]);
      // ...and a finished job deducts the materials it used (once)
      warning = await deductJob(await db.get('SELECT * FROM production WHERE id=?', [id]));
    }
    return warning;
  }
});
