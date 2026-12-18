// CRUD on the dropdown lists (material category, unit, payment method, ...). Table: options(list_name, value)
const { db, allow, log, wrap } = require('../lib/common');
const { OPTION_LISTS } = require('../lib/defaults');

module.exports = app => {
  const guard = act => (req, res, next) => allow(req.user.role, 'options', act) ? next() : res.status(403).json({ error: 'You do not have permission to do this.' });
  const listOk = n => OPTION_LISTS[n];
  const inUse = (l, v) => db.get(`SELECT COUNT(*) c FROM ${OPTION_LISTS[l].table} WHERE ${OPTION_LISTS[l].col}=?`, [v]).then(r => r.c);

  app.get('/api/options', guard('v'), wrap(async (req, res) => {
    const rows = await db.all('SELECT id,list_name,value FROM options ORDER BY list_name,value');
    for (const r of rows) r.used = await inUse(r.list_name, r.value);
    res.json({ lists: Object.fromEntries(Object.entries(OPTION_LISTS).map(([k, v]) => [k, v.label])), rows });
  }));
  app.post('/api/options', guard('c'), wrap(async (req, res) => {
    const l = String((req.body || {}).list_name || ''), v = String((req.body || {}).value || '').trim();
    if (!listOk(l)) return res.status(400).json({ error: 'Choose a list' });
    if (!v) return res.status(400).json({ error: 'Enter a value' });
    if (v.length > 40) return res.status(400).json({ error: 'The value is too long (40 characters maximum)' });
    if (await db.get('SELECT id FROM options WHERE list_name=? AND LOWER(value)=LOWER(?)', [l, v])) return res.status(400).json({ error: `"${v}" is already in this list` });
    await db.run('INSERT INTO options(list_name,value) VALUES(?,?)', [l, v]);
    await log(req.user.name, 'Created', 'options', `${l}: ${v}`);
    res.json({ ok: true });
  }));
  app.put('/api/options/:id', guard('e'), wrap(async (req, res) => {
    const o = await db.get('SELECT * FROM options WHERE id=?', [Number(req.params.id)]), v = String((req.body || {}).value || '').trim();
    if (!o) return res.status(404).json({ error: 'Not found' });
    if (!v) return res.status(400).json({ error: 'Enter a value' });
    if (v.length > 40) return res.status(400).json({ error: 'The value is too long (40 characters maximum)' });
    if (await db.get('SELECT id FROM options WHERE list_name=? AND LOWER(value)=LOWER(?) AND id<>?', [o.list_name, v, o.id])) return res.status(400).json({ error: `"${v}" is already in this list` });
    await db.run('UPDATE options SET value=? WHERE id=?', [v, o.id]);
    const L = OPTION_LISTS[o.list_name];                      // records already using the old value follow the new name
    await db.run(`UPDATE ${L.table} SET ${L.col}=? WHERE ${L.col}=?`, [v, o.value]);
    await log(req.user.name, 'Updated', 'options', `${o.list_name}: ${o.value} -> ${v}`);
    res.json({ ok: true });
  }));
  app.delete('/api/options/:id', guard('d'), wrap(async (req, res) => {
    const o = await db.get('SELECT * FROM options WHERE id=?', [Number(req.params.id)]);
    if (!o) return res.status(404).json({ error: 'Not found' });
    const n = await inUse(o.list_name, o.value);
    if (n) return res.status(400).json({ error: `"${o.value}" is used by ${n} record(s), so it cannot be deleted. Rename it instead.` });
    await db.run('DELETE FROM options WHERE id=?', [o.id]);
    await log(req.user.name, 'Deleted', 'options', `${o.list_name}: ${o.value}`);
    res.json({ ok: true });
  }));
};
