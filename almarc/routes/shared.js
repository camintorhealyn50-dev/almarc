// Small endpoints used by several modules: dropdown lookups and the notification bell.
const { db, allow, today, wrap } = require('../lib/common');

module.exports = app => {
  // Order and material lists for the "Order No." / "Material" dropdowns
  app.get('/api/lookup', wrap(async (req, res) => res.json({
    orders: await db.all("SELECT code,customer,product,amount,status,contact,address FROM orders WHERE status<>'Cancelled' ORDER BY id DESC"),
    materials: await db.all('SELECT id,name,unit,on_hand,supplier_id FROM materials ORDER BY name'),
    products: await db.all("SELECT id,name,code,size,unit,unit_price,status FROM products ORDER BY name"),
    options: (await db.all('SELECT list_name,value FROM options ORDER BY value')).reduce((a, r) => { (a[r.list_name] = a[r.list_name] || []).push(r.value); return a; }, {}),
    suppliers: await db.all('SELECT id,name,lead_time_days FROM suppliers ORDER BY name'),
    customers: await db.all('SELECT name,contact_no,messenger_name,email,organization,address FROM customers ORDER BY name')
  })));

  // Notifications shown for the modules the user is allowed to see
  app.get('/api/notifications', wrap(async (req, res) => {
    const a = { includes: m => allow(req.user.role, m, 'v') }, n = [], c = async (q, p = []) => (await db.get(q, p)).c;
    const add = (msg, go) => n.push({ msg, go });
    if (a.includes('materials')) (await db.all('SELECT name,on_hand,unit FROM materials WHERE on_hand<=reorder_level'))
      .forEach(m => add(`Low stock: ${m.name} (${m.on_hand} ${m.unit} left)`, 'materials'));
    if (a.includes('designs')) { const x = await c("SELECT COUNT(*) c FROM designs WHERE status IN ('For Review','Revision Needed')"); if (x) add(`${x} design(s) need attention`, 'designs'); }
    if (a.includes('orders')) { const x = await c("SELECT COUNT(*) c FROM orders WHERE due_date<>'' AND due_date<? AND status NOT IN ('Completed','Ready','Cancelled','Quotation')", [today()]); if (x) add(`${x} order(s) past due date`, 'orders'); }
    if (a.includes('payments')) { const x = await c("SELECT COUNT(*) c FROM payments p WHERE p.paid<p.total AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.code=p.order_code AND o.status IN ('Cancelled','Quotation'))"); if (x) add(`${x} payment(s) with unpaid balance`, 'payments'); }
    if (a.includes('deliveries')) { const x = await c("SELECT COUNT(*) c FROM deliveries WHERE status='Ready'"); if (x) add(`${x} order(s) ready for pickup`, 'deliveries'); }
    res.json(n);
  }));
};
