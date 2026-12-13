// Activity Log module (Administrator and Staff User); only the Administrator can download a backup
(() => {
  MODULES.logs = {
    label: 'Activity Log',
    readOnly: true,
    sub: 'Audit trail of logins and record changes.',
    fields: [['at', 'Date / Time', 'text'], ['user', 'User', 'text'], ['action', 'Action', 'text'], ['module', 'Module', 'text'], ['detail', 'Details', 'text']],
    toolbar: () => me.role === 'admin' ? '<button class="btn ghost" onclick="backupDB()">⬇ Download Backup</button>' : ''
  };

  window.backupDB = async function () {
    try {
      const r = await fetch('/api/backup', { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) throw new Error((await r.json()).error || 'Backup failed');
      const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'almarc-backup-' + new Date().toISOString().slice(0, 10) + '.sql'; a.click();
    } catch (e) { alert(e.message); }
  };
})();
