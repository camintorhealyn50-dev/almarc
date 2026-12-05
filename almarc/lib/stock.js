// Inventory rule: when an order goes In Production, deduct the materials of its items once.
// Used by routes/orders.js and routes/production.js.
//   Item with a size (width x height in ft): material used = width x height x quantity (square feet)
//   Item without a size: material used = quantity
// Every deduction is also saved in the material_usage table.
const { db, today } = require('./common');

async function deduct(o) {
  if (o.status !== 'In Production' || o.deducted) return null;
  const items = await db.all('SELECT * FROM order_items WHERE order_id=? AND material_id IS NOT NULL', [o.id]);
  // Orders made by older versions keep their single material on the order itself
  const uses = items.length ? items.map(i => ({ material_id: i.material_id, qty: (i.width_ft > 0 && i.height_ft > 0) ? i.width_ft * i.height_ft * (i.qty || 1) : (i.qty || 1) }))
    : (o.material_id && o.material_qty > 0 ? [{ material_id: o.material_id, qty: o.material_qty }] : []);
  if (!uses.length) return null;
  // "deducted=0" in the WHERE makes sure two requests at the same time cannot deduct twice
  const claim = await db.run('UPDATE orders SET deducted=1 WHERE id=? AND deducted=0', [o.id]);
  if (!claim.affectedRows) return null;
  const warnings = [];
  for (const u of uses) {
    const m = await db.get('SELECT * FROM materials WHERE id=?', [u.material_id]);
    if (!m) continue;
    await db.run('UPDATE materials SET on_hand=GREATEST(0,on_hand-?) WHERE id=?', [u.qty, u.material_id]);
    await db.run('INSERT INTO material_usage(order_code,material_id,qty_used,date_used) VALUES(?,?,?,?)', [o.code, u.material_id, u.qty, today()]);
    if (m.on_hand < u.qty) warnings.push(`Not enough ${m.name} in stock (only ${m.on_hand} ${m.unit} left). Stock set to 0.`);
  }
  return warnings.join(' ') || null;
}

module.exports = { deduct };
