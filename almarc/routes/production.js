// Production module: states ALL product orders with their tracking code, product, size, quantity and stage.
// The product/size/quantity are read live from the linked order, so production stays in sync automatically.
const crud = require('../lib/crud');
const { db, ACCESS, wrap } = require('../lib/common');
const { deductJob } = require('../lib/stock');

module.exports = app => {
  app.get('/api/production', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('production')) return res.status(403).json({ error: 'Access denied' });
    res.json(await db.all(`SELECT p.id,p.order_code,o.id AS order_id,o.track_code,o.customer,
      COALESCE(oi.product,o.product) AS product,COALESCE(oi.size,'') AS size,COALESCE(oi.qty,o.qty,0) AS qty,
      p.description,p.stage,p.assigned_to,p.scheduled_date,p.priority,o.due_date,o.status AS order_status,
      (SELECT d.status FROM deliveries d WHERE d.order_code=o.code ORDER BY d.id DESC LIMIT 1) AS delivery_status
      FROM production p JOIN orders o ON o.code=p.order_code
      LEFT JOIN order_items oi ON oi.order_id=o.id AND oi.id=(SELECT MIN(oi2.id) FROM order_items oi2 WHERE oi2.order_id=o.id)
      ORDER BY (p.priority='Rush') DESC, o.due_date IS NULL, o.due_date, p.id`));
  }));

  crud(app, 'production', {
    cols: ['order_code', 'description', 'stage', 'assigned_to', 'scheduled_date', 'priority'],
    required: ['order_code'],
    async validate(b, id) {
      if (!id && await db.get('SELECT 1 x FROM production WHERE order_code=?', [b.order_code])) return 'That order already has a production job';
      return null;
    },
    async afterWrite(b, id) {
      let warning = null;
      const o = b.order_code ? await db.get('SELECT id,code,track_code FROM orders WHERE code=?', [b.order_code]) : null;
      if (o) {
        // Keep the production row linked with the order's concatenated tracking code
        await db.run('UPDATE production SET track_code=? WHERE id=?', [o.track_code, id]);
        if (!String(b.description || '').trim()) {
          const it = await db.get('SELECT product,size FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [o.id]);
          const desc = [(it && it.product) || '', it && it.size].filter(Boolean).join(' ');
          if (desc) await db.run('UPDATE production SET description=? WHERE id=?', [desc, id]);
        }
        // The stage moves the linked order's status
        const st = b.stage === 'Done' ? 'Ready' : ['Design Prep', 'Printing', 'Finishing'].includes(b.stage) ? 'In Production' : null;
        if (st) await db.run("UPDATE orders SET status=? WHERE code=? AND status NOT IN ('Completed','Outsourced to branch')", [st, b.order_code]);
        // A finished print also makes the linked delivery ready
        if (b.stage === 'Done') await db.run("UPDATE deliveries SET status='Ready' WHERE order_code=? AND status IN ('Scheduled','Preparing')", [b.order_code]);
      }
      // ...and a finished job deducts the materials it used (once)
      warning = await deductJob(await db.get('SELECT * FROM production WHERE id=?', [id]));
      return warning;
    }
  });
};
