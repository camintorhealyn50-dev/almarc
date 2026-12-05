// Inventory module (table: materials)
const crud = require('../lib/crud');

module.exports = app => crud(app, 'materials', {
  cols: ['name', 'sku', 'category', 'on_hand', 'unit', 'reorder_level', 'supplier', 'cost', 'purchase_unit', 'units_per_purchase'],
  required: ['name']
});
