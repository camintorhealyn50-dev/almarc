// User Management module
(() => {
  MODULES.users = {
    label: 'User Management',
    sub: 'Manage authorized staff accounts and assign access roles.',
    toolbar: () => (can('permissions') ? '<button class="btn ghost" onclick="go(\'permissions\')">🔐 Roles &amp; Permissions</button>' : '') + (can('options') ? '<button class="btn ghost" onclick="go(\'options\')">📝 Dropdown Lists</button>' : ''),
    required: ['name', 'email', 'role', 'status'],
    fields: [
      ['name', 'Name', 'text'], ['email', 'Email', 'text'], ['role', 'Role', 'select', ['admin', 'staff']],
      ['status', 'Status', 'select', ['Active', 'Inactive']], ['password', 'Password (blank = keep)', 'password']],
    extra: [{ head: 'Last Active', cell: r => esc(r.last_active || '—') }],
    validate: v => v.password && v.password.length < 6 ? { password: 'Password must be at least 6 characters.' } : null
  };
})();
