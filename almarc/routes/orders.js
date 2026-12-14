// Orders module: an order has customer details and one or more items (product, size, quantity, unit price, material).
// Every order also gets a concatenated tracking code (ORD-####-REF-PROD-SIZExQTY) that links it to
// Production, the Print Queue and Delivery.
const crud = require('../lib/crud');
const { db, ACCESS, today, nextCode, wrap } = require('../lib/common');
const { makeTrackCode } = require('../lib/codes');

const n = v => (v === '' || v == null || isNaN(Number(v))) ? 0 : Number(v);
const stageFor = s => s === 'Completed' || s === 'Ready' ? 'Done' : s === 'In Production' ? 'Printing' : s === 'For Approval' ? 'Design Prep' : 'Queued';

module.exports = app => {
  // List orders together with their items (registered before crud so this version of GET is used)
  app.get('/api/orders', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('orders')) return res.status(403).json({ error: 'Access denied' });
    const orders = await db.all(`SELECT o.id,o.code,o.track_code,o.customer,o.contact,o.organization,o.address,o.product,o.qty,o.amount,o.order_date,o.due_date,o.status,
      c.messenger_name,c.email,
      (SELECT d.status FROM deliveries d WHERE d.order_code=o.code ORDER BY d.id DESC LIMIT 1) AS delivery_status
      FROM orders o LEFT JOIN customers c ON c.id=o.customer_id ORDER BY o.id DESC`);
    const items = await db.all('SELECT id,order_id,product_id,product,size,width_ft,height_ft,qty,specs,unit_price,line_total,material_id FROM order_items ORDER BY id');
    orders.forEach(o => { o.items = items.filter(i => i.order_id === o.id); });
    res.json(orders);
  }));

  crud(app, 'orders', {
    cols: ['code', 'customer', 'contact', 'organization', 'address', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    required: ['customer'],
    async validate(b) {
      // Clean the items, then the order's product / qty / amount are worked out from them
      const items = (Array.isArray(b.items) ? b.items : []).filter(i => String(i.product || '').trim());
      const catalog = await db.all('SELECT id,name,code,size,unit FROM products');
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
        // Keep an explicit size (e.g. Ref Magnets 2x3 in); otherwise use the product's size or the ft size
        i.size = String(i.size || '').trim() || (pr && pr.size) || (sized ? `${n(i.width_ft)}x${n(i.height_ft)} ft` : '');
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
          await db.run('INSERT INTO order_items(order_id,product_id,product,size,width_ft,height_ft,qty,specs,unit_price,line_total,material_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
            [id, i.product_id, i.product, i.size || '', n(i.width_ft) || null, n(i.height_ft) || null, i.qty, i.specs || '', i.unit_price, i.line_total, i.material_id ? Number(i.material_id) : null]);
      }
      // Keep the customer record: find the customer by name and contact number, or create it
      const nm = String(b.customer || '').trim(), ct = String(b.contact || '').trim();
      let c = await db.get("SELECT id FROM customers WHERE LOWER(name)=LOWER(?) AND COALESCE(contact_no,'')=?", [nm, ct]);
      const f = [ct, String(b.messenger_name || '').trim(), String(b.email || '').trim(), String(b.organization || '').trim(), String(b.address || '').trim()];
      if (c) await db.run('UPDATE customers SET contact_no=?,messenger_name=?,email=?,organization=?,address=? WHERE id=?', [...f, c.id]);
      else c = { id: (await db.run('INSERT INTO customers(name,contact_no,messenger_name,email,organization,address) VALUES(?,?,?,?,?,?)', [nm, ...f])).insertId };
      await db.run('UPDATE orders SET customer_id=? WHERE id=?', [c.id, id]);

      // Generate and save the concatenated code that links Orders, Production, Print Queue and Delivery
      const order = await db.get('SELECT id,code,track_code,customer,product,qty,status FROM orders WHERE id=?', [id]);
      if (!order) return null;
      const it = await db.get('SELECT product,size,width_ft,height_ft,qty,product_id FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [id]);
      const pr = it && it.product_id ? await db.get('SELECT code,size FROM products WHERE id=?', [it.product_id])
        : it ? await db.get('SELECT code,size FROM products WHERE LOWER(name)=LOWER(?)', [it.product]) : null;
      const size = (it && it.size) || (it && n(it.width_ft) > 0 && n(it.height_ft) > 0 ? `${it.width_ft}x${it.height_ft} ft` : (pr && pr.size) || '');
      const track = makeTrackCode({ id, customer: order.customer, productCode: pr && pr.code, product: (it && it.product) || order.product, size, qty: (it && it.qty) || order.qty });
      if (track !== order.track_code) {
        await db.run('UPDATE orders SET track_code=? WHERE id=?', [track, id]);
        if (order.track_code) {
          await db.run('UPDATE production SET track_code=? WHERE track_code=?', [track, order.track_code]);
          await db.run('UPDATE deliveries SET track_code=? WHERE track_code=?', [track, order.track_code]);
        }
      }
      // Production states all product orders: keep exactly one linked production job per order
      const desc = [(it && it.product) || order.product, size].filter(Boolean).join(' ');
      const job = await db.get('SELECT id FROM production WHERE track_code=? OR order_code=? ORDER BY (order_code=?) DESC LIMIT 1', [track, order.code, order.code]);
      if (job) await db.run("UPDATE production SET track_code=?, order_code=?, description=CASE WHEN COALESCE(description,'')='' THEN ? ELSE description END WHERE id=?", [track, order.code, desc, job.id]);
      else await db.run('INSERT INTO production(track_code,order_code,description,stage,priority) VALUES(?,?,?,?,?)', [track, order.code, desc, stageFor(order.status), 'Normal']);
      // Keep a linked delivery on the same order number if the order number was edited
      await db.run('UPDATE deliveries SET order_code=? WHERE track_code=? AND order_code<>?', [order.code, track, order.code]);
      return null;
    },
    async beforeDelete(id) {
      const o = await db.get('SELECT code FROM orders WHERE id=?', [id]);
      await db.run('DELETE FROM order_items WHERE order_id=?', [id]);
      if (o) {
        await db.run('DELETE FROM production WHERE order_code=?', [o.code]);
        await db.run('DELETE FROM deliveries WHERE order_code=?', [o.code]);
      }
      return null;
    }
  });
};
