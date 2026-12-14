// Standard list / create / update / delete routes with role checks and validation.
// Each module file (routes/orders.js, routes/payments.js, ...) calls this with its own settings:
//   cols          columns saved to the table
//   required      columns that must not be empty
//   validate      async (b, id) => error message or null   (module-specific rules)
//   beforeCreate  async (b, req) => void                    (e.g. auto-generate a code)
//   addOnly       true = records can be added but never edited or deleted (audit trail, e.g. stock-in)
//   insert        async (b) => { insertId }                 (replace the default INSERT)
//   afterUpdate   async (b, id) => void                     (extra work after the UPDATE)
//   afterWrite    async (b, id) => warning or null          (business rules after create/update)
//   beforeDelete  async (id, req) => error message or null
//   listExtra     extra columns to select, e.g. ',last_active'
const express = require('express');
const { db, ACCESS, NUM, log, label, wrap } = require('./common');

module.exports = function crud(app, table, o) {
  const cols = o.cols, r = express.Router();
  const q = c => '`' + c + '`';

  async function validate(b, id) {
    for (const c of o.required || []) if (!String(b[c] ?? '').trim()) return `${c.replace('_', ' ')} is required`;
    for (const c of NUM) if (b[c] != null && b[c] !== '' && Number(b[c]) < 0) return `${c.replace('_', ' ')} cannot be negative`;
    return o.validate ? o.validate(b, id) : null;
  }
  const dbError = e => /UNIQUE|Duplicate/i.test(e.message) ? 'That email is already used' : e.message;

  // Role check: writers = roles that own this module; everyone who can see orders may read orders
  r.use((req, res, next) => {
    const canWrite = ACCESS[req.user.role].includes(table);
    if (req.method === 'GET' ? !(canWrite || table === 'orders') : !canWrite) return res.status(403).json({ error: 'Access denied' });
    if (o.addOnly && (req.method === 'PUT' || req.method === 'DELETE')) return res.status(403).json({ error: 'These records cannot be changed or deleted' });
    next();
  });

  r.get('/', wrap(async (req, res) => {
    res.json(await db.all(`SELECT id,${cols.map(q).join(',')}${o.listExtra || ''} FROM ${table} ORDER BY id DESC`));
  }));

  r.post('/', wrap(async (req, res) => {
    const b = req.body || {};
    const err = await validate(b); if (err) return res.status(400).json({ error: err });
    try {
      if (o.beforeCreate) await o.beforeCreate(b, req);
      const info = o.insert ? await o.insert(b)
        : await db.run(`INSERT INTO ${table}(${cols.map(q).join(',')}) VALUES(${cols.map(() => '?').join(',')})`, cols.map(c => b[c] ?? null));
      const id = Number(info.insertId);
      await log(req.user.name, 'Created', table, label(b, id));
      res.json({ ok: true, warning: (o.afterWrite && await o.afterWrite(b, id)) || null });
    } catch (e) { res.status(400).json({ error: dbError(e) }); }
  }));

  r.put('/:id', wrap(async (req, res) => {
    const b = req.body || {}, id = Number(req.params.id);
    const err = await validate(b, id); if (err) return res.status(400).json({ error: err });
    try {
      await db.run(`UPDATE ${table} SET ${cols.map(c => q(c) + '=?').join(',')} WHERE id=?`, [...cols.map(c => b[c] ?? null), id]);
      if (o.afterUpdate) await o.afterUpdate(b, id);
      await log(req.user.name, 'Updated', table, label(b, id));
      res.json({ ok: true, warning: (o.afterWrite && await o.afterWrite(b, id)) || null });
    } catch (e) { res.status(400).json({ error: dbError(e) }); }
  }));

  r.delete('/:id', wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (o.beforeDelete) { const err = await o.beforeDelete(id, req); if (err) return res.status(400).json({ error: err }); }
    const old = await db.get(`SELECT * FROM ${table} WHERE id=?`, [id]) || {};
    await db.run(`DELETE FROM ${table} WHERE id=?`, [id]);
    await log(req.user.name, 'Deleted', table, label(old, id));
    res.json({ ok: true });
  }));

  app.use('/api/' + table, r);
};
