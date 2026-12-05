// Orders module: an order has customer details and one or more items (product, size, quantity, unit price, material)
const crud = require('../lib/crud');
const { db, ACCESS, today, nextCode, wrap } = require('../lib/common');
const { deduct } = require('../lib/stock');

const n = v => (v === '' || v == null || isNaN(Number(v))) ? 0 : Number(v);

module.exports = app => {
  // List orders together with their items (registered before crud so this version of GET is used)
  app.get('/api/orders', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('orders')) return res.status(403).json({ error: 'Access denied' });
    const orders = await db.all('SELECT id,code,customer,contact,organization,address,product,qty,amount,order_date,due_date,status FROM orders ORDER BY id DESC');
    const items = await db.all('SELECT id,order_id,product,width_ft,height_ft,qty,specs,unit_price,line_total,material_id FROM order_items ORDER BY id');
    orders.forEach(o => { o.items = items.filter(i => i.order_id === o.id); });
    res.json(orders);
  }));

  crud(app, 'orders', {
    cols: ['code', 'customer', 'contact', 'organization', 'address', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    required: ['customer'],
    async validate(b) {
      // Clean the items, then the order's product / qty / amount are worked out from them
      const items = (Array.isArray(b.items) ? b.items : []).filter(i => String(i.product || '').trim());
      for (const i of items) {
        for (const k of ['width_ft', 'height_ft', 'qty', 'unit_price'])
          if (n(i[k]) < 0) return 'Item size, quantity and price cannot be negative';
        if (n(i.qty) < 1) return 'Each item needs a quantity of at least 1';
        i.qty = Math.round(n(i.qty)); i.unit_price = n(i.unit_price);
        i.line_total = Math.round(i.qty * i.unit_price * 100) / 100;
      }
      if (!items.length && !String(b.product || '').trim()) return 'Add at least one order item';
      if (items.length) {
        b.items = items;
        b.product = items.map(i => i.product).join(', ').slice(0, 150);
        b.qty = items.reduce((s, i) => s + i.qty, 0);
        b.amount = items.reduce((s, i) => s + i.line_total, 0);
      }
      return null;
    },
    async beforeCreate(b) {
      b.code = b.code || await nextCode('orders', 'code', 'AL-', 4);   // auto order number
      b.order_date = b.order_date || today();
    },
    async afterWrite(b, id) {
      if (Array.isArray(b.items) && b.items.length) {                 // replace the items of this order
        await db.run('DELETE FROM order_items WHERE order_id=?', [id]);
        for (const i of b.items)
          await db.run('INSERT INTO order_items(order_id,product,width_ft,height_ft,qty,specs,unit_price,line_total,material_id) VALUES(?,?,?,?,?,?,?,?,?)',
            [id, i.product, n(i.width_ft) || null, n(i.height_ft) || null, i.qty, i.specs || '', i.unit_price, i.line_total, i.material_id ? Number(i.material_id) : null]);
      }
      let warning = null;                                              // deduct stock when In Production
      for (const o of await db.all('SELECT * FROM orders WHERE id=?', [id])) warning = (await deduct(o)) || warning;
      return warning;
    },
    async beforeDelete(id) { await db.run('DELETE FROM order_items WHERE order_id=?', [id]); return null; }
  });
};
