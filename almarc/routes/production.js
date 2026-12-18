// Production module: the production board. One job per order (created automatically from the order, linked by the tracking code).
// Stage rules: Queued -> Design Prep -> Printing -> Finishing -> Done.
// Materials are deducted when the job reaches Printing (see lib/stock.js) and the move is blocked when stock is not enough.
const crud = require('../lib/crud');
const { db } = require('../lib/common');
const { ACTIVE, checkStock, applyStage } = require('../lib/stock');

module.exports = app => {
  // Live list: jobs of cancelled orders and quotations are not shown
  app.get('/api/production', require('../lib/common').wrap(async (req, res, next) => {
    if (!require('../lib/common').allow(req.user.role, 'production', 'v')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    res.json(await db.all(`SELECT p.id,p.order_code,p.track_code,p.description,p.stage,p.assigned_to,p.scheduled_date,p.priority,
      o.due_date,o.product AS order_products,o.qty AS order_qty,o.status AS order_status,o.customer,
      (SELECT d.status FROM deliveries d WHERE d.order_code=p.order_code ORDER BY d.id DESC LIMIT 1) AS delivery_status
      FROM production p JOIN orders o ON o.code=p.order_code WHERE o.status NOT IN ('Cancelled','Quotation') ORDER BY p.id DESC`));
  }));

  crud(app, 'production', {
    cols: ['order_code', 'description', 'stage', 'assigned_to', 'scheduled_date', 'priority'],
    required: ['order_code'],
    async validate(b, id) {
      const o = await db.get('SELECT status FROM orders WHERE code=?', [b.order_code]);
      if (!o) return 'Order not found';
      if (o.status === 'Cancelled') return 'This order was cancelled.';
      if (o.status === 'Quotation') return 'This order is still a quotation. Confirm it first (Orders > Confirm).';
      if (!['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'].includes(b.stage || 'Queued')) return 'Invalid stage';
      if (id && ACTIVE.includes(b.stage)) {
        const j = await db.get('SELECT deducted FROM production WHERE id=?', [id]);
        if (j && !j.deducted) return await checkStock(b.order_code);
      }
      return null;
    },
    async afterWrite(b, id) {
      const job = await db.get('SELECT * FROM production WHERE id=?', [id]);
      // The stage moves the linked order's status
      const st = job.stage === 'Done' ? 'Ready' : job.stage === 'Queued' ? 'Pending' : 'In Production';
      await db.run("UPDATE orders SET status=? WHERE code=? AND status NOT IN ('Completed','Cancelled','Quotation')", [st, job.order_code]);
      return applyStage(job);
    }
  });
};
