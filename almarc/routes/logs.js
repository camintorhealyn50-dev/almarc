// Activity Log and database backups (administrator only)
// A backup is a .sql file: restore it in MySQL Workbench (run the script) or with "mysql almarc < backup.sql".
const fs = require('fs');
const path = require('path');
const { db, allow, loadPerms, log, wrap } = require('../lib/common');

async function backup(prefix) {
  fs.mkdirSync('backups', { recursive: true });
  const f = path.join('backups', `${prefix}-${new Date().toISOString().replace(/[:.]/g, '-')}.sql`);
  fs.writeFileSync(f, await db.dump());
  return f;
}

// Called by server.js at startup and every few hours
async function autoBackup() {
  try {
    fs.mkdirSync('backups', { recursive: true });
    const files = fs.readdirSync('backups').filter(x => x.startsWith('auto-') && x.endsWith('.sql')).sort();
    const last = files.length ? fs.statSync(path.join('backups', files[files.length - 1])).mtimeMs : 0;
    if (Date.now() - last > 12 * 3600 * 1000) await backup('auto');
    fs.readdirSync('backups').filter(x => x.startsWith('auto-')).sort().slice(0, -14).forEach(x => fs.unlinkSync(path.join('backups', x)));
  } catch (e) { console.error('Auto-backup failed:', e.message); }
}

// Reads the request body as plain text (works on every Express 4 version)
const rawText = (req, res, next) => {
  let t = '', size = 0;
  req.setEncoding('utf8');
  req.on('data', c => { size += c.length; if (size > 60e6) { req.destroy(); } else t += c; });
  req.on('end', () => { req.body = t; next(); });
  req.on('error', next);
};

module.exports = app => {
  app.get('/api/logs', wrap(async (req, res) => {
    if (!allow(req.user.role, 'logs', 'v')) return res.status(403).json({ error: 'You do not have permission to do this.' });
    res.json(await db.all('SELECT id,`at`,`user`,action,module,detail FROM logs ORDER BY id DESC LIMIT 1000'));
  }));

  // Restore: the .sql file made by "Download Backup". A safety backup is taken first and used again if the restore fails.
  app.post('/api/restore', rawText, wrap(async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only the administrator can restore a backup.' });
    const text = typeof req.body === 'string' ? req.body : '';
    if (!/CREATE TABLE/i.test(text) || !/INSERT INTO|DROP TABLE/i.test(text)) return res.status(400).json({ error: 'This is not an Almarc backup file (.sql made by Download Backup).' });
    const safety = await backup('before-restore');
    try {
      const n = await db.restore(text);
      await loadPerms();
      await log(req.user.name, 'Restored backup', 'system', n + ' records');
      res.json({ ok: true, records: n });
    } catch (e) {
      try { await db.restore(fs.readFileSync(safety, 'utf8')); await loadPerms(); } catch (e2) { console.error('Rollback failed:', e2.message); }
      res.status(400).json({ error: 'Restore failed, nothing was changed: ' + e.message });
    }
  }));

  app.get('/api/backup', wrap(async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
    const f = await backup('manual'); await log(req.user.name, 'Downloaded backup', 'system', '');
    res.download(f, 'almarc-backup.sql', () => fs.unlink(f, () => {}));
  }));
};
module.exports.autoBackup = autoBackup;
