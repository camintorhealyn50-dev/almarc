// Suppliers (with the lead time used for reordering). Table: suppliers
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => crud(app, 'suppliers', {
  cols: ['name', 'contact_no', 'lead_time_days'],
  required: ['name'],
  async beforeDelete(id) {
    return (await db.get('SELECT COUNT(*) c FROM materials WHERE supplier_id=?', [id])).c ? 'This supplier is used by a material. Change the material first.' : null;
  }
});
