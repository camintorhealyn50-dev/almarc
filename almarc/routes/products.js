// Price list (products / services) and the material formula of each product. Tables: products, product_materials
const crud = require('../lib/crud');
const { db } = require('../lib/common');

module.exports = app => {
  crud(app, 'products', {
    cols: ['name', 'code', 'size', 'unit', 'unit_price', 'status'],
    required: ['name'],
    async validate(b, id) {
      if (!['per_sqft', 'per_piece'].includes(b.unit)) return 'Unit must be per sq ft or per piece';
      if (await db.get('SELECT 1 x FROM products WHERE LOWER(name)=LOWER(?) AND id<>?', [b.name, id || 0])) return 'That product is already in the price list';
      return null;
    },
    async beforeDelete(id) { await db.run('DELETE FROM product_materials WHERE product_id=?', [id]); return null; }
  });

  crud(app, 'product_materials', {
    cols: ['product_id', 'material_id', 'basis', 'qty_per_unit'],
    required: ['product_id', 'material_id'],
    async validate(b) {
      if (!['per_sqft', 'per_piece'].includes(b.basis)) return 'Basis must be per sq ft or per piece';
      if (!(Number(b.qty_per_unit) > 0)) return 'Quantity per unit must be more than 0';
      if (!(await db.get('SELECT 1 x FROM products WHERE id=?', [b.product_id])) || !(await db.get('SELECT 1 x FROM materials WHERE id=?', [b.material_id]))) return 'Choose a product and a material';
      return null;
    }
  });
};
