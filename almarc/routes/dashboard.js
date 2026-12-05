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
      queue: await db.all("SELECT order_code,description,stage FROM production WHERE stage<>'Done' ORDER BY id DESC LIMIT 4")
    });
  }));
};
