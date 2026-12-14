// User Management module
const crypto = require('crypto');
const crud = require('../lib/crud');
const { db } = require('../lib/common');

// True if this user is the only active administrator left
async function lastAdmin(id) {
  const u = await db.get('SELECT role,status FROM users WHERE id=?', [id]);
  return !!u && u.role === 'admin' && u.status === 'Active' &&
    (await db.get("SELECT COUNT(*) c FROM users WHERE role='admin' AND status='Active' AND id<>?", [id])).c === 0;
}

module.exports = app => crud(app, 'users', {
  cols: ['name', 'email', 'role', 'status'],
  required: ['name', 'email', 'role'],
  listExtra: ',last_active',
  async validate(b, id) {
    if (!['admin', 'staff'].includes(b.role)) return 'Role must be Administrator or Staff User';
    if (!/^\S+@\S+$/.test(b.email)) return 'Enter a valid email address';
    if (b.password && b.password.length < 6) return 'Password must be at least 6 characters';
    if (!id && !b.password) return 'Password is required for a new user';
    if (id && (b.role !== 'admin' || b.status !== 'Active') && await lastAdmin(id)) return 'At least one active administrator is required';
    return null;
  },
  async insert(b) {                                                  // new users get a hashed password and must change it
    const [n, e, r, salt, pw] = db.newUser(b.name, b.email, b.role, b.password);
    return db.run('INSERT INTO users(name,email,role,status,salt,password,must_change) VALUES(?,?,?,?,?,?,1)', [n, e, r, b.status || 'Active', salt, pw]);
  },
  async afterUpdate(b, id) {                                         // admin typed a new password
    if (!b.password) return;
    const salt = crypto.randomBytes(8).toString('hex');
    await db.run('UPDATE users SET salt=?,password=?,must_change=1 WHERE id=?', [salt, db.hashPw(b.password, salt), id]);
  },
  async beforeDelete(id, req) {
    if (id === req.user.id) return 'You cannot delete your own account';
    if (await lastAdmin(id)) return 'At least one active administrator is required';
    return null;
  }
});
