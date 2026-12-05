// User Management module
(() => {
  MODULES.users = {
    label: 'User Management',
    sub: 'Manage authorized staff accounts and assign access roles.',
    fields: [
      ['name', 'Name', 'text'], ['email', 'Email', 'text'], ['role', 'Role', 'select', ['admin', 'sales', 'designer', 'inventory', 'operator']],
      ['status', 'Status', 'select', ['Active', 'Inactive']], ['password', 'Password (blank = keep)', 'password']],
    extra: [{ head: 'Last Active', cell: r => esc(r.last_active || '—') }]
  };
})();
