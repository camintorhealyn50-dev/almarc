// Print Queue: read-only live view of ongoing production jobs (changing a stage uses the production API).
const { db, allow, wrap } = require('../lib/common');

module.exports = app => app.get('/api/print-queue', wrap(async (req, res) => {
  if (!allow(req.user.role, 'print_queue', 'v')) return res.status(403).json({ error: 'You do not have permission to do this.' });
  res.json(await db.all(`SELECT p.id,p.order_code,p.track_code,p.description,p.stage,p.assigned_to,p.scheduled_date,p.priority,
    o.customer,o.due_date,o.status AS order_status,
    COALESCE((SELECT i.product FROM order_items i WHERE i.order_id=o.id ORDER BY i.id LIMIT 1),o.product) AS product,
    (SELECT i.size FROM order_items i WHERE i.order_id=o.id ORDER BY i.id LIMIT 1) AS size,
    o.qty,
    (SELECT d.status FROM deliveries d WHERE d.order_code=o.code ORDER BY d.id DESC LIMIT 1) AS delivery_status
    FROM production p JOIN orders o ON o.code=p.order_code
    WHERE p.stage<>'Done' AND o.status NOT IN ('Cancelled','Quotation','Completed')
    ORDER BY (p.priority='Rush') DESC, o.due_date IS NULL, o.due_date, p.id`));
}));
