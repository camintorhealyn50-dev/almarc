// Print Queue: a live queue of ONGOING orders. It is not a separate list; every row comes from
// Orders + Production, linked by the concatenated tracking code. Stage updates go through the
// production record, so the order, production board and print queue always stay in sync.
const { db, ACCESS, wrap } = require('../lib/common');

module.exports = app => {
  app.get('/api/print-queue', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('print_queue')) return res.status(403).json({ error: 'Access denied' });
    res.json(await db.all(`SELECT p.id,p.order_code,o.id AS order_id,o.track_code,o.customer,
      COALESCE(oi.product,o.product) AS product,COALESCE(oi.size,'') AS size,COALESCE(oi.qty,o.qty,0) AS qty,
      p.description,p.stage,p.assigned_to,p.scheduled_date,p.priority,o.due_date,o.status AS order_status,
      (SELECT d.status FROM deliveries d WHERE d.order_code=o.code ORDER BY d.id DESC LIMIT 1) AS delivery_status
      FROM production p JOIN orders o ON o.code=p.order_code
      LEFT JOIN order_items oi ON oi.order_id=o.id AND oi.id=(SELECT MIN(oi2.id) FROM order_items oi2 WHERE oi2.order_id=o.id)
      WHERE p.stage<>'Done' AND o.status NOT IN ('Completed','Outsourced to branch')
      ORDER BY (p.priority='Rush') DESC, o.due_date IS NULL, o.due_date, p.id`));
  }));
};
