// Sales Reports module: daily or monthly report (administrator only).
//   GET /api/reports?type=daily&date=2026-11-12      or      GET /api/reports?type=monthly&month=2026-11
const { db, ACCESS, today, wrap } = require('../lib/common');

module.exports = app => {
  app.get('/api/reports', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('reports')) return res.status(403).json({ error: 'Access denied' });
    const type = req.query.type === 'daily' ? 'daily' : 'monthly';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : today();
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7);
    const like = type === 'daily' ? date : month + '-%';
    const op = type === 'daily' ? '=' : 'LIKE';

    const orders = await db.all(`SELECT code,customer,product,amount,order_date,status FROM orders WHERE order_date ${op} ? ORDER BY order_date, id`, [like]);
    const payments = await db.all(`SELECT ref,order_code,customer,paid,method,reference_no,verification_status,pay_date FROM payments WHERE pay_date ${op} ? ORDER BY pay_date, id`, [like]);
    // Outstanding balance = total of the period's orders minus everything paid on those orders
    let outstanding = 0;
    for (const o of orders) {
      const p = await db.get('SELECT COALESCE(SUM(paid),0) s FROM payments WHERE order_code=?', [o.code]);
      o.paid = p.s; o.balance = Math.max(0, (o.amount || 0) - p.s); outstanding += o.balance;
    }
    // Clean breakdown by product / size for the summary
    const breakdown = await db.all(`SELECT COALESCE(NULLIF(oi.product,''),o.product) AS product,COALESCE(oi.size,'') AS size,
      COALESCE(SUM(oi.qty),0) AS qty,COALESCE(SUM(oi.line_total),0) AS sales
      FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id
      WHERE o.order_date ${op} ?
      GROUP BY COALESCE(NULLIF(oi.product,''),o.product),COALESCE(oi.size,'')
      HAVING qty>0 OR sales>0 ORDER BY sales DESC`, [like]);
    // Counts and amounts per order status
    const byStatus = {};
    for (const o of orders) {
      const k = o.status || 'Pending';
      byStatus[k] = byStatus[k] || { status: k, count: 0, amount: 0 };
      byStatus[k].count++; byStatus[k].amount += o.amount || 0;
    }
    // Payments received per month of the selected year (for the chart)
    const year = (type === 'daily' ? date : month).slice(0, 4), monthly = Array(12).fill(0);
    (await db.all('SELECT pay_date,paid FROM payments WHERE pay_date LIKE ?', [year + '-%'])).forEach(p => {
      const m = parseInt(String(p.pay_date).slice(5, 7), 10);
      if (m >= 1 && m <= 12) monthly[m - 1] += p.paid || 0;
    });
    res.json({
      type, date, month, year, monthly, orders, payments, outstanding, breakdown, byStatus: Object.values(byStatus),
      totalOrders: orders.length,
      totalSales: orders.reduce((s, o) => s + (o.amount || 0), 0),
      received: payments.reduce((s, p) => s + (p.paid || 0), 0)
    });
  }));
};
