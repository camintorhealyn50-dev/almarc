// Orders module: an order has customer details and one or more items (product, size, quantity, unit price, material).
// Every order gets a concatenated tracking code (ORD-####-REF-PROD-SIZExQTY) that links it to Production, the Print Queue and Delivery.
// Flow:  Quotation -> (customer agrees: Confirm) Pending -> For Approval -> In Production -> Ready -> Completed.   An order can be Cancelled before it is Completed.
// Inventory: materials are deducted when the order is confirmed (see lib/stock.js). A quotation does not touch the stock.
const crud = require('../lib/crud');
const { db, allow, today, nextCode, log, wrap } = require('../lib/common');
const { makeTrackCode } = require('../lib/codes');
const { restoreJob, applyStage, checkStock } = require('../lib/stock');

const n = v => (v === '' || v == null || isNaN(Number(v))) ? 0 : Number(v);
const stageFor = s => s === 'Completed' || s === 'Ready' ? 'Done' : s === 'In Production' ? 'Printing' : s === 'For Approval' ? 'Design Prep' : 'Queued';
const NO_JOB = ['Quotation', 'Cancelled'];                         // no production job for these

// Save the tracking code and keep ONE production job linked to the order.
// Also keeps the inventory in step: the order's materials are deducted once (and re-calculated when the items were edited).
// Returns a low-stock warning text (or null).
async function syncLinks(id) {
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
  await db.run('UPDATE deliveries SET order_code=?, track_code=? WHERE order_code=? OR track_code=?', [order.code, track, order.code, track]);
  if (NO_JOB.includes(order.status)) return null;
  const desc = [(it && it.product) || order.product, size].filter(Boolean).join(' ');
  const job = await db.get('SELECT id FROM production WHERE track_code=? OR order_code=? ORDER BY (order_code=?) DESC LIMIT 1', [track, order.code, order.code]);
  let jobId;
  if (job) {
    jobId = job.id;
    await db.run("UPDATE production SET track_code=?, order_code=?, description=CASE WHEN COALESCE(description,'')='' THEN ? ELSE description END WHERE id=?", [track, order.code, desc, job.id]);
  } else {
    jobId = (await db.run('INSERT INTO production(track_code,order_code,description,stage,priority) VALUES(?,?,?,?,?)', [track, order.code, desc, stageFor(order.status), 'Normal'])).insertId;
  }
  // Inventory: if the items were edited, put the old materials back first, then deduct what the order needs now
  let row = await db.get('SELECT * FROM production WHERE id=?', [jobId]);
  if (row.deducted) { await restoreJob(row); row = await db.get('SELECT * FROM production WHERE id=?', [jobId]); }
  return applyStage(row);
}

module.exports = app => {
  // List orders together with their items (registered before crud so this version of GET is used)
  app.get('/api/orders', wrap(async (req, res) => {
    if (!allow(req.user.role, 'orders', 'v')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const orders = await db.all(`SELECT o.id,o.code,o.track_code,o.customer,o.contact,o.organization,o.address,o.product,o.qty,o.amount,o.order_date,o.due_date,o.status,o.cancel_reason,
      c.messenger_name,c.email,
      (SELECT p.stage FROM production p WHERE p.order_code=o.code ORDER BY p.id DESC LIMIT 1) AS production_stage,
      (SELECT d.status FROM deliveries d WHERE d.order_code=o.code ORDER BY d.id DESC LIMIT 1) AS delivery_status,
      (SELECT COALESCE(SUM(p.paid),0) FROM payments p WHERE p.order_code=o.code) AS paid
      FROM orders o LEFT JOIN customers c ON c.id=o.customer_id ORDER BY o.id DESC`);
    const items = await db.all('SELECT id,order_id,product_id,product,size,width_ft,height_ft,qty,specs,unit_price,line_total,material_id FROM order_items ORDER BY id');
    orders.forEach(o => {
      o.items = items.filter(i => i.order_id === o.id);
      o.items_text = o.items.map(i => `${i.product}${i.size ? ' (' + i.size + ')' : ''} x${i.qty}`).join('; ') || o.product;
    });
    res.json(orders);
  }));

  // Quotation accepted by the customer -> the order is confirmed, the materials are deducted and it goes to the production queue
  app.post('/api/orders/:id/confirm', wrap(async (req, res) => {
    if (!allow(req.user.role, 'orders', 'e')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const id = Number(req.params.id), o = await db.get('SELECT * FROM orders WHERE id=?', [id]);
    if (!o) return res.status(404).json({ error: 'Order not found' });
    if (o.status !== 'Quotation') return res.status(400).json({ error: 'Only a quotation can be confirmed' });
    const short = await checkStock(o.code);                          // not enough stock -> the order is not confirmed
    if (short) return res.status(400).json({ error: short });
    await db.run("UPDATE orders SET status='Pending' WHERE id=?", [id]);
    const warning = await syncLinks(id);
    await log(req.user.name, 'Confirmed quotation', 'orders', o.code);
    res.json({ ok: true, warning });
  }));

  // Cancel an order: reason required, materials go back to stock, production and pickup stop, payments are flagged for refund
  app.post('/api/orders/:id/cancel', wrap(async (req, res) => {
    if (!allow(req.user.role, 'orders', 'e')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const id = Number(req.params.id), reason = String((req.body || {}).reason || '').trim();
    if (reason.length < 3) return res.status(400).json({ error: 'Enter the reason for cancelling (at least 3 characters).' });
    const o = await db.get('SELECT * FROM orders WHERE id=?', [id]);
    if (!o) return res.status(404).json({ error: 'Order not found' });
    if (['Completed', 'Cancelled'].includes(o.status)) return res.status(400).json({ error: `A ${o.status.toLowerCase()} order cannot be cancelled.` });
    await db.run("UPDATE orders SET status='Cancelled', cancel_reason=? WHERE id=?", [reason.slice(0, 250), id]);
    for (const j of await db.all('SELECT * FROM production WHERE order_code=?', [o.code])) await restoreJob(j);
    await db.run("UPDATE production SET stage='Cancelled' WHERE order_code=?", [o.code]);
    await db.run("UPDATE deliveries SET status='Cancelled' WHERE order_code=? AND status<>'Completed'", [o.code]);
    const paid = Number((await db.get('SELECT COALESCE(SUM(paid),0) s FROM payments WHERE order_code=?', [o.code])).s);
    if (paid > 0) await db.run("UPDATE payments SET verification_status='Refund Due' WHERE order_code=? AND paid>0", [o.code]);
    await log(req.user.name, 'Cancelled order', 'orders', `${o.code}: ${reason}`);
    res.json({ ok: true, refund: paid });
  }));

  crud(app, 'orders', {
    cols: ['code', 'customer', 'contact', 'organization', 'address', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    required: ['customer'],
    async validate(b, id) {
      if (id) {
        const old = await db.get('SELECT status FROM orders WHERE id=?', [id]);
        if (old && old.status === 'Cancelled') return 'A cancelled order cannot be edited.';
        if (b.status === 'Cancelled' && old && old.status !== 'Cancelled') return 'Use the Cancel button to cancel an order (a reason is required).';
      } else if (b.status === 'Cancelled') return 'Use the Cancel button to cancel an order.';
      if (!id && !String(b.contact || '').trim()) return 'Contact number is required (the customer uses it to track the order).';
      if (String(b.contact || '').trim() && !/^[0-9+\-() ]{7,20}$/.test(String(b.contact).trim())) return 'Enter a valid contact number (digits only, 7 to 20 characters).';
      if (b.email && !/^\S+@\S+\.\S+$/.test(String(b.email))) return 'Enter a valid email address.';
      if (b.order_date && b.due_date && b.due_date < b.order_date) return 'The due date cannot be earlier than the order date.';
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
      b.status = b.status || 'Quotation';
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
      return await syncLinks(id);                                      // tracking code, production job and inventory deduction (low-stock warning, if any)
    },
    async beforeDelete(id) {
      const o = await db.get('SELECT code FROM orders WHERE id=?', [id]);
      await db.run('DELETE FROM order_items WHERE order_id=?', [id]);
      if (o) {
        for (const j of await db.all('SELECT * FROM production WHERE order_code=?', [o.code])) await restoreJob(j);
        await db.run('DELETE FROM production WHERE order_code=?', [o.code]);
        await db.run('DELETE FROM deliveries WHERE order_code=?', [o.code]);
      }
      return null;
    }
  });
};
module.exports.syncLinks = syncLinks;
