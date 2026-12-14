// Material usage log (read only): the materials deducted when production jobs were marked Done. Table: material_usage
const { db, ACCESS, wrap } = require('../lib/common');

module.exports = app => app.get('/api/usage', wrap(async (req, res) => {
  if (!ACCESS[req.user.role].includes('usage')) return res.status(403).json({ error: 'Access denied' });
  res.json(await db.all('SELECT id,order_code,material_id,qty_used,date_used,job_id,item_id FROM material_usage ORDER BY id DESC'));
}));
