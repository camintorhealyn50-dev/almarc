// Orders module: an order has customer details and one or more items (product, size, quantity, unit price, material)
const crud = require('../lib/crud');
const { db, ACCESS, today, nextCode, wrap } = require('../lib/common');

const n = v => (v === '' || v == null || isNaN(Number(v))) ? 0 : Number(v);

module.exports = app => {
  // List orders together with their items (registered before crud so this version of GET is used)
  app.get('/api/orders', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('orders')) return res.status(403).json({ error: 'Access denied' });
    const orders = await db.all(`SELECT o.id,o.code,o.customer,o.contact,o.organization,o.address,o.product,o.qty,o.amount,o.order_date,o.due_date,o.status,
      c.messenger_name,c.email FROM orders o LEFT JOIN customers c ON c.id=o.customer_id ORDER BY o.id DESC`);
    const items = await db.all('SELECT id,order_id,product_id,product,width_ft,height_ft,qty,specs,unit_price,line_total,material_id FROM order_items ORDER BY id');
    orders.forEach(o => { o.items = items.filter(i => i.order_id === o.id); });
    res.json(orders);
  }));

  crud(app, 'orders', {
    cols: ['code', 'customer', 'contact', 'organization', 'address', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    required: ['customer'],
    async validate(b) {
      // Clean the items, then the order's product / qty / amount are worked out from them
      const items = (Array.isArray(b.items) ? b.items : []).filter(i => String(i.product || '').trim());
      const catalog = await db.all('SELECT id,name,unit FROM products');
      for (const i of items) {
        // Match the item to the price list (by id, or by name). Items priced per sq ft need a size.
        const pr = catalog.find(p => p.id === Number(i.product_id)) || catalog.find(p => p.name.toLowerCase() === String(i.product).trim().toLowerCase());
        i.product_id = pr ? pr.id : null;
        const sized = n(i.width_ft) > 0 && n(i.height_ft) > 0;
        if (pr && pr.unit === 'per_sqft' && !sized) return `Enter the width and height (ft) of ${pr.name}, because it is priced per sq ft`;
        for (const k of ['width_ft', 'height_ft', 'qty', 'unit_price'])
          if (n(i[k]) < 0) return 'Item size, quantity and price cannot be negative';
        if (n(i.qty) < 1) return 'Each item needs a quantity of at least 1';
        i.qty = Math.round(n(i.qty)); i.unit_price = n(i.unit_price);
        // Automatic quotation: price per sq ft x width x height x quantity, otherwise price x quantity
        i.line_total = Math.round((pr && pr.unit === 'per_sqft' ? n(i.width_ft) * n(i.height_ft) * i.qty * i.unit_price : i.qty * i.unit_price) * 100) / 100;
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
          await db.run('INSERT INTO order_items(order_id,product_id,product,width_ft,height_ft,qty,specs,unit_price,line_total,material_id) VALUES(?,?,?,?,?,?,?,?,?,?)',
            [id, i.product_id, i.product, n(i.width_ft) || null, n(i.height_ft) || null, i.qty, i.specs || '', i.unit_price, i.line_total, i.material_id ? Number(i.material_id) : null]);
      }
      // Keep the customer record: find the customer by name and contact number, or create it
      const nm = String(b.customer || '').trim(), ct = String(b.contact || '').trim();
      let c = await db.get("SELECT id FROM customers WHERE LOWER(name)=LOWER(?) AND COALESCE(contact_no,'')=?", [nm, ct]);
      const f = [ct, String(b.messenger_name || '').trim(), String(b.email || '').trim(), String(b.organization || '').trim(), String(b.address || '').trim()];
      if (c) await db.run('UPDATE customers SET contact_no=?,messenger_name=?,email=?,organization=?,address=? WHERE id=?', [...f, c.id]);
      else c = { id: (await db.run('INSERT INTO customers(name,contact_no,messenger_name,email,organization,address) VALUES(?,?,?,?,?,?)', [nm, ...f])).insertId };
      await db.run('UPDATE orders SET customer_id=? WHERE id=?', [c.id, id]);
      return null;
    },
    async beforeDelete(id) { await db.run('DELETE FROM order_items WHERE order_id=?', [id]); return null; }
  });
};
