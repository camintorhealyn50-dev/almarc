// Inventory rule (one clear rule):
//   * Materials are deducted ONCE per order, as soon as the order is confirmed (it has a production job: Pending and later).
//     A Quotation does not touch the stock.
//   * What is used comes from the material formula of each order item's product:
//       per_sqft  : width x height x item quantity x qty_per_unit
//       per_piece : item quantity x qty_per_unit
//   * If the stock is not enough when confirming, the order is NOT confirmed (nothing is deducted, stock never goes negative).
//   * Editing the items of an order puts the old materials back and deducts the new ones.
//   * Cancelling or deleting the order puts the materials back in stock.
//   * Every deduction is kept in the Usage Log (material_usage) with the job number.
const { db, today } = require('./common');

// Every working stage of a production job (the job only exists for confirmed orders)
const ACTIVE = ['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'];
const round = n => Math.round(n * 1000) / 1000;

// What the order of this production job will consume: [{ material_id, qty, item_id }]
async function plan(orderCode) {
  const o = await db.get('SELECT * FROM orders WHERE code=?', [orderCode]);
  if (!o) return { order: null, uses: [] };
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
  return { order: o, uses };
}

// Returns an error text when the stock is not enough for this order, otherwise null
async function checkStock(orderCode) {
  const { uses } = await plan(orderCode);
  const need = {};
  uses.forEach(u => { need[u.material_id] = (need[u.material_id] || 0) + u.qty; });
  for (const [id, qty] of Object.entries(need)) {
    const m = await db.get('SELECT name,unit,on_hand FROM materials WHERE id=?', [id]);
    if (m && m.on_hand < qty) return `Not enough ${m.name}: this order needs ${round(qty)} ${m.unit} but only ${m.on_hand} ${m.unit} is in stock. Add stock first (Inventory > Stock-in).`;
  }
  return null;
}

// Called after a production job is saved. Deducts (once) for any working stage; the stock goes back only when the job is cancelled.
async function applyStage(job) {
  if (!job) return null;
  if (ACTIVE.includes(job.stage)) {
    if (job.deducted) return null;
    const { order, uses } = await plan(job.order_code);
    if (!order) return null;
    // "deducted=0" in the WHERE makes sure two requests at the same time cannot deduct twice
    const claim = await db.run('UPDATE production SET deducted=1 WHERE id=? AND deducted=0', [job.id]);
    if (!claim.affectedRows) return null;
    const warnings = [];
    for (const u of uses) {
      const m = await db.get('SELECT * FROM materials WHERE id=?', [u.material_id]); if (!m) continue;
      await db.run('UPDATE materials SET on_hand=GREATEST(0,on_hand-?) WHERE id=?', [u.qty, u.material_id]);
      await db.run('INSERT INTO material_usage(order_code,material_id,qty_used,date_used,job_id,item_id) VALUES(?,?,?,?,?,?)', [order.code, u.material_id, u.qty, today(), job.id, u.item_id]);
      if (m.on_hand - u.qty <= (m.reorder_level || 0)) warnings.push(`Low stock: ${m.name} (${round(Math.max(0, m.on_hand - u.qty))} ${m.unit} left, reorder level ${m.reorder_level}).`);
    }
    return warnings.join(' ') || null;
  }
  if (job.deducted && job.stage === 'Cancelled') await restoreJob(job);
  return null;
}

// Put the materials of a job back in stock and remove its usage records
async function restoreJob(job) {
  if (!job || !job.deducted) return;
  for (const u of await db.all('SELECT * FROM material_usage WHERE job_id=?', [job.id]))
    await db.run('UPDATE materials SET on_hand=on_hand+? WHERE id=?', [u.qty_used, u.material_id]);
  await db.run('DELETE FROM material_usage WHERE job_id=?', [job.id]);
  await db.run('UPDATE production SET deducted=0 WHERE id=?', [job.id]);
}

module.exports = { ACTIVE, checkStock, applyStage, restoreJob };
