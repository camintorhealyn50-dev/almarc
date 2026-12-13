// Inventory module (table: materials)
// Stock quantity is set once when a material is created (opening balance). After that it only changes through
// Stock-in (adds) and production usage (deducts), so it is never overwritten by hand.
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => crud(app, 'materials', {
  cols: ['name', 'sku', 'category', 'on_hand', 'unit', 'reorder_level', 'supplier', 'supplier_id', 'cost', 'purchase_unit', 'units_per_purchase'],
  required: ['name'],
  listExtra: ',(SELECT lead_time_days FROM suppliers s WHERE s.id=materials.supplier_id) AS lead_time_days',
  async validate(b, id) {
    if (id) b.on_hand = (await db.get('SELECT on_hand FROM materials WHERE id=?', [id])).on_hand;
    b.supplier_id = b.supplier_id ? Number(b.supplier_id) : null;
    b.supplier = b.supplier_id ? ((await db.get('SELECT name FROM suppliers WHERE id=?', [b.supplier_id])) || {}).name || '' : (b.supplier || '');
    return null;
  }
});
