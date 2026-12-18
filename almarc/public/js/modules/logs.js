// Activity Log module (Administrator and Staff User); only the Administrator can download or restore a backup
(() => {
  MODULES.logs = {
    label: 'Activity Log',
    readOnly: true,
    sub: 'Audit trail of logins and record changes. The Administrator can download a backup and restore it.',
    fields: [['at', 'Date / Time', 'text'], ['user', 'User', 'text'], ['action', 'Action', 'text'], ['module', 'Module', 'text'], ['detail', 'Details', 'text']],
    toolbar: () => me.role === 'admin' ? '<button class="btn ghost" onclick="backupDB()">⬇ Download Backup</button><button class="btn ghost" onclick="$(\'#restorefile\').click()">⬆ Restore Backup</button>' : ''
  };

  window.backupDB = async function () {
    try {
      const r = await fetch('/api/backup', { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) throw new Error((await r.json()).error || 'Backup failed');
      const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'almarc-backup-' + new Date().toISOString().slice(0, 10) + '.sql'; a.click();
      toast('Backup downloaded.');
    } catch (e) { toast(e.message, 'err'); }
  };

  // Restore: choose the .sql file, confirm, then the server replaces the data (it keeps a safety copy first)
  document.addEventListener('change', async e => {
    if (e.target.id !== 'restorefile') return;
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (!/\.sql$/i.test(f.name)) { toast('Choose the .sql backup file made by "Download Backup".', 'err'); return; }
    const ok = await dialog({ title: 'Restore backup', danger: true, ok: 'Restore now',
      html: `<p class="dmsg">Restore <b>${esc(f.name)}</b>?<br>All current data will be <b>replaced</b> by the data in this file. A safety copy of the current data is saved first. You will be signed out afterwards.</p>`,
      async onOk() {
        const r = await fetch('/api/restore', { method: 'POST', headers: { 'Content-Type': 'text/plain', Authorization: 'Bearer ' + token }, body: await f.text() });
        const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Restore failed.'); return d;
      } });
    if (ok) { toast(`Backup restored (${ok.records} data blocks). Signing out...`); setTimeout(hardLogout, 1800); }
  });
})();
