// Dashboard module: summary numbers shown on the home page.
const { db, wrap } = require('../lib/common');

module.exports = app => {
  app.get('/api/dashboard', wrap(async (req, res) => {
    const lowItems = await db.all('SELECT name,on_hand,unit,reorder_level FROM materials WHERE on_hand<=reorder_level');
    res.json({
      totalOrders: (await db.get("SELECT COUNT(*) c FROM orders WHERE status<>'Cancelled'")).c,
      pending: (await db.get("SELECT COUNT(*) c FROM orders WHERE status='Pending'")).c,
      sales: (await db.get('SELECT COALESCE(SUM(paid),0) s FROM payments WHERE verification_status<>\'Refund Due\'')).s,
      lowStock: lowItems.length,
      lowItems,
      recent: await db.all('SELECT id,code,customer,product,due_date,status FROM orders WHERE status<>\'Cancelled\' ORDER BY id DESC LIMIT 5'),
      queue: await db.all("SELECT p.order_code,p.track_code,p.description,p.stage,p.priority,p.scheduled_date,(SELECT o.due_date FROM orders o WHERE o.code=p.order_code) due_date FROM production p JOIN orders oo ON oo.code=p.order_code WHERE p.stage NOT IN ('Done','Cancelled') AND oo.status NOT IN ('Cancelled','Quotation','Completed') ORDER BY (p.priority='Rush') DESC, due_date IS NULL, due_date, p.id LIMIT 6")
    });
  }));
};
