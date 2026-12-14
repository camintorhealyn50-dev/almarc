// Dashboard module: summary numbers shown on the home page.
const { db, wrap } = require('../lib/common');

module.exports = app => {
  app.get('/api/dashboard', wrap(async (req, res) => {
    const lowItems = await db.all('SELECT name,on_hand,unit,reorder_level FROM materials WHERE on_hand<=reorder_level');
    res.json({
      totalOrders: (await db.get('SELECT COUNT(*) c FROM orders')).c,
      pending: (await db.get("SELECT COUNT(*) c FROM orders WHERE status='Pending'")).c,
      sales: (await db.get('SELECT COALESCE(SUM(paid),0) s FROM payments')).s,
      lowStock: lowItems.length,
      lowItems,
      recent: await db.all('SELECT id,code,customer,product,due_date,status FROM orders ORDER BY id DESC LIMIT 5'),
      queue: await db.all(`SELECT p.order_code,o.track_code,COALESCE(oi.product,o.product) AS product,COALESCE(oi.size,'') AS size,
        COALESCE(oi.qty,o.qty,0) AS qty,p.description,p.stage,p.priority,p.scheduled_date,o.due_date
        FROM production p JOIN orders o ON o.code=p.order_code
        LEFT JOIN order_items oi ON oi.order_id=o.id AND oi.id=(SELECT MIN(oi2.id) FROM order_items oi2 WHERE oi2.order_id=o.id)
        WHERE p.stage<>'Done' ORDER BY (p.priority='Rush') DESC, o.due_date IS NULL, o.due_date, p.id LIMIT 6`)
    });
  }));
};
