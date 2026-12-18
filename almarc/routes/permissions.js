// Roles & Permissions (RBAC): the administrator decides what the Staff User role may view / create / edit / delete in each module.
// The Administrator role always keeps its full access, so nobody can lock the system.
const { db, allow, PERM, loadPerms, log, wrap } = require('../lib/common');
const { MODULE_LABELS, MODULES_ALL, DEFAULT_PERMS } = require('../lib/defaults');

module.exports = app => {
  const guard = act => (req, res, next) => allow(req.user.role, 'permissions', act) ? next() : res.status(403).json({ error: 'You do not have permission to do this.' });
  app.get('/api/permissions', guard('v'), wrap(async (req, res) => {
    const rows = await db.all('SELECT role,module,can_view v,can_create c,can_edit e,can_delete d FROM role_permissions');
    res.json({ modules: MODULES_ALL.map(m => ({ key: m, label: MODULE_LABELS[m] || m })), rows });
  }));
  app.put('/api/permissions', guard('e'), wrap(async (req, res) => {
    const list = Array.isArray((req.body || {}).perms) ? req.body.perms : [];
    for (const p of list) {
      if (!MODULES_ALL.includes(p.module) || ['permissions'].includes(p.module)) continue;   // staff never edits permissions
      const v = p.c || p.e || p.d ? 1 : (p.v ? 1 : 0);        // create / edit / delete need view
      await db.run('UPDATE role_permissions SET can_view=?,can_create=?,can_edit=?,can_delete=? WHERE role=? AND module=?', [v, p.c ? 1 : 0, p.e ? 1 : 0, p.d ? 1 : 0, 'staff', p.module]);
    }
    await loadPerms();
    await log(req.user.name, 'Updated', 'permissions', 'Staff User permissions');
    res.json({ ok: true });
  }));
  app.post('/api/permissions/reset', guard('e'), wrap(async (req, res) => {
    for (const m of MODULES_ALL) {
      const d = (DEFAULT_PERMS.staff[m] || [0, 0, 0, 0]);
      await db.run('UPDATE role_permissions SET can_view=?,can_create=?,can_edit=?,can_delete=? WHERE role=? AND module=?', [...d, 'staff', m]);
    }
    await loadPerms();
    await log(req.user.name, 'Reset', 'permissions', 'Staff User defaults');
    res.json({ ok: true });
  }));
};
