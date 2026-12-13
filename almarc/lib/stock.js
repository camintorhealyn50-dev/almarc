// Inventory rule: when a production job is marked Done, the materials used by the order's items are deducted once.
//   1. Each order item is matched to a product of the price list (product_id).
//   2. The product's rows in product_materials (the "material formula") say what it consumes:
//        per_sqft  : quantity = width x height x item quantity x qty_per_unit     (needs the size of the item)
//        per_piece : quantity = item quantity x qty_per_unit
//   3. Each result is saved in material_usage and subtracted from materials.on_hand (never below 0).
//   4. Orders from older versions (no formula) fall back to the material chosen on the item / order.
// Used by routes/production.js.
const { db, today } = require('./common');

const round = n => Math.round(n * 1000) / 1000;

async function deductJob(job) {
  if (!job || job.stage !== 'Done' || job.deducted) return null;
  const o = await db.get('SELECT * FROM orders WHERE code=?', [job.order_code]);
  if (!o) return null;
  const uses = [];
  for (const i of await db.all('SELECT * FROM order_items WHERE order_id=?', [o.id])) {
    const area = i.width_ft > 0 && i.height_ft > 0 ? i.width_ft * i.height_ft * (i.qty || 1) : 0;
    const maps = i.product_id ? await db.all('SELECT * FROM product_materials WHERE product_id=?', [i.product_id]) : [];
    if (maps.length) {
      for (const m of maps) {
        const qty = m.basis === 'per_sqft' ? area * m.qty_per_unit : (i.qty || 1) * m.qty_per_unit;
        if (qty > 0) uses.push({ material_id: m.material_id, qty: round(qty), item_id: i.id });
      }
    } else if (i.material_id) uses.push({ material_id: i.material_id, qty: area || (i.qty || 1), item_id: i.id });
  }
  if (!uses.length && o.material_id && o.material_qty > 0) uses.push({ material_id: o.material_id, qty: o.material_qty, item_id: null });
  // "deducted=0" in the WHERE makes sure two requests at the same time cannot deduct twice
  const claim = await db.run('UPDATE production SET deducted=1 WHERE id=? AND deducted=0', [job.id]);
  if (!claim.affectedRows) return null;
  const warnings = [];
  for (const u of uses) {
    const m = await db.get('SELECT * FROM materials WHERE id=?', [u.material_id]);
    if (!m) continue;
    await db.run('UPDATE materials SET on_hand=GREATEST(0,on_hand-?) WHERE id=?', [u.qty, u.material_id]);
    await db.run('INSERT INTO material_usage(order_code,material_id,qty_used,date_used,job_id,item_id) VALUES(?,?,?,?,?,?)', [o.code, u.material_id, u.qty, today(), job.id, u.item_id]);
    if (m.on_hand < u.qty) warnings.push(`Not enough ${m.name} in stock (only ${m.on_hand} ${m.unit} left). Stock set to 0.`);
    else if (m.on_hand - u.qty <= (m.reorder_level || 0)) warnings.push(`Low stock: ${m.name} (${round(m.on_hand - u.qty)} ${m.unit} left, reorder level ${m.reorder_level}).`);
  }
  return warnings.join(' ') || null;
}

module.exports = { deductJob };
