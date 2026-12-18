// Design Approval module (including design file upload and download)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const crud = require('../lib/crud');
const { db, allow, SESSION_MS, today, log, wrap } = require('../lib/common');

module.exports = app => {
  // Uploaded design files require a valid login (token passed as ?t=)
  app.get('/uploads/:name', wrap(async (req, res) => {
    const ok = await db.get("SELECT 1 x FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created>? AND u.status='Active'", [String(req.query.t || ''), Date.now() - SESSION_MS]);
    if (!ok) return res.status(401).send('Login required');
    const f = path.join(__dirname, '..', 'uploads', path.basename(req.params.name));
    fs.existsSync(f) ? res.sendFile(f) : res.status(404).send('File not found');
  }));

  // Design file upload (base64 data URL)
  app.post('/api/upload', wrap(async (req, res) => {
    if (!allow(req.user.role, 'designs', 'c')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    const { name, data } = req.body || {};
    const ext = path.extname(String(name || '')).toLowerCase();
    if (!['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ai', '.psd'].includes(ext)) return res.status(400).json({ error: 'File type not allowed' });
    const i = String(data || '').indexOf('base64,');
    if (i < 0) return res.status(400).json({ error: 'Invalid file' });
    const buf = Buffer.from(data.slice(i + 7), 'base64');
    if (buf.length > 10 * 1024 * 1024) return res.status(400).json({ error: 'File too large (max 10 MB)' });
    const fname = crypto.randomBytes(12).toString('hex') + ext;
    fs.writeFileSync(path.join('uploads', fname), buf);
    await log(req.user.name, 'Uploaded file', 'designs', name);
    res.json({ url: '/uploads/' + fname });
  }));

  crud(app, 'designs', {
    cols: ['order_code', 'customer', 'file', 'product', 'submitted', 'status', 'file_url', 'revision_notes', 'agreed_price', 'approval_date', 'approval_method', 'version_no', 'approval_proof', 'approval_proof_url'],
    required: ['order_code'],
    async validate(b, id) {
      const od = await db.get('SELECT status FROM orders WHERE code=?', [b.order_code]);
      if (!od) return 'Choose an existing order';
      if (od.status === 'Cancelled') return 'This order was cancelled.';
      if (b.status === 'Approved' && !b.approval_date) b.approval_date = today();
      // Version number: 1 for the first layout of an order, then 2, 3, ... (never edited by hand)
      b.version_no = id ? (await db.get('SELECT version_no FROM designs WHERE id=?', [id])).version_no || 1
        : (await db.get('SELECT COUNT(*) c FROM designs WHERE order_code=?', [b.order_code])).c + 1;
      return null;
    },
    async afterWrite(b) {                                            // an approved layout releases the order to production
      if (b.status === 'Approved' && !['Quotation','Cancelled'].includes((await db.get('SELECT status FROM orders WHERE code=?', [b.order_code])).status) && !(await db.get('SELECT 1 x FROM production WHERE order_code=?', [b.order_code]))) {
        const o = await db.get('SELECT product FROM orders WHERE code=?', [b.order_code]);
        await db.run("INSERT INTO production(order_code,description,stage,priority,scheduled_date) VALUES(?,?,'Queued','Normal',?)", [b.order_code, (o && o.product) || b.product || '', today()]);
      }
      return null;
    }
  });
};
