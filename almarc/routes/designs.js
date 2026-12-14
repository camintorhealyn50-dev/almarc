// Design Approval module (including design file upload and download)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const crud = require('../lib/crud');
const { db, ACCESS, SESSION_MS, today, log, wrap } = require('../lib/common');

module.exports = app => {
 
  app.get('/uploads/:name', wrap(async (req, res) => {
    const ok = await db.get("SELECT 1 x FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created>? AND u.status='Active'", [String(req.query.t || ''), Date.now() - SESSION_MS]);
    if (!ok) return res.status(401).send('Login required');
    const f = path.join(__dirname, '..', 'uploads', path.basename(req.params.name));
    fs.existsSync(f) ? res.sendFile(f) : res.status(404).send('File not found');
  }));

  app.post('/api/upload', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('designs')) return res.status(403).json({ error: 'Access denied' });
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
      if (b.status === 'Approved' && !b.approval_date) b.approval_date = today();
      // Version number: 1 for the first layout of an order, then 2, 3, ... (never edited by hand)
      b.version_no = id ? (await db.get('SELECT version_no FROM designs WHERE id=?', [id])).version_no || 1
        : (await db.get('SELECT COUNT(*) c FROM designs WHERE order_code=?', [b.order_code])).c + 1;
      return null;
    },
    async afterWrite(b) {                                            // an approved layout releases the order to production
      if (b.status === 'Approved') {
        const o = await db.get('SELECT id,code,track_code,product FROM orders WHERE code=?', [b.order_code]);
        if (o) {
          const it = await db.get('SELECT product,size FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [o.id]);
          const desc = [(it && it.product) || o.product || b.product || '', it && it.size].filter(Boolean).join(' ');
          const job = await db.get('SELECT id FROM production WHERE order_code=? ORDER BY id LIMIT 1', [o.code]);
          if (job) await db.run("UPDATE production SET track_code=?, description=CASE WHEN COALESCE(description,'')='' THEN ? ELSE description END WHERE id=?", [o.track_code, desc, job.id]);
          else await db.run("INSERT INTO production(track_code,order_code,description,stage,priority,scheduled_date) VALUES(?,?,?,'Queued','Normal',?)", [o.track_code, o.code, desc, today()]);
        }
      }
      return null;
    }
  });
};
