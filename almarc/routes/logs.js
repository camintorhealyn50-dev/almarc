// Activity Log and database backups (administrator only)
// A backup is a .sql file: restore it in MySQL Workbench (run the script) or with "mysql almarc < backup.sql".
const fs = require('fs');
const path = require('path');
const { db, ACCESS, log, wrap } = require('../lib/common');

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

module.exports = app => {
  app.get('/api/logs', wrap(async (req, res) => {
    if (!ACCESS[req.user.role].includes('logs')) return res.status(403).json({ error: 'Access denied' });
    res.json(await db.all('SELECT id,`at`,`user`,action,module,detail FROM logs ORDER BY id DESC LIMIT 1000'));
  }));

  app.get('/api/backup', wrap(async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
    const f = await backup('manual'); await log(req.user.name, 'Downloaded backup', 'system', '');
    res.download(f, 'almarc-backup.sql', () => fs.unlink(f, () => {}));
  }));
};
module.exports.autoBackup = autoBackup;
