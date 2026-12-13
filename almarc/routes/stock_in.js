// Stock-in (restocking) log. Receiving stock adds to materials.on_hand; records cannot be edited or deleted. Table: stock_in
const crud = require('../lib/crud');
const { db, today } = require('../lib/common');

module.exports = app => crud(app, 'stock_in', {
  cols: ['material_id', 'supplier_id', 'user_name', 'qty_received', 'unit_cost', 'date_received', 'remarks'],
  required: ['material_id'],
  addOnly: true,
  async validate(b) {
    if (!(Number(b.qty_received) > 0)) return 'Quantity received must be more than 0';
    if (!(await db.get('SELECT 1 x FROM materials WHERE id=?', [b.material_id]))) return 'Choose a material';
    return null;
  },
  async beforeCreate(b, req) {
    b.user_name = req.user.name;
    b.date_received = b.date_received || today();
    if (!b.supplier_id) b.supplier_id = (await db.get('SELECT supplier_id FROM materials WHERE id=?', [b.material_id])).supplier_id || null;
    if (b.unit_cost === '' || b.unit_cost === undefined) b.unit_cost = null;
  },
  async afterWrite(b) {                                              // the received quantity is added to the stock
    await db.run('UPDATE materials SET on_hand=on_hand+? WHERE id=?', [Number(b.qty_received), b.material_id]);
    if (b.unit_cost != null && Number(b.unit_cost) > 0) await db.run('UPDATE materials SET cost=? WHERE id=?', [Number(b.unit_cost), b.material_id]);
    return null;
  }
});
