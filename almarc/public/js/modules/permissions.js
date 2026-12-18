// Roles & Permissions (RBAC): what the Staff User role may view / create / edit / delete in each module. The Administrator's permissions are fixed.
(() => {
  const ACTS = [['v', 'View'], ['c', 'Create'], ['e', 'Edit'], ['d', 'Delete']];
  let data = null;

  MODULES.permissions = {
    label: 'Roles & Permissions', parent: 'users',
    sub: 'Choose what the Staff User role can do in each module. Create, Edit and Delete need View. The Administrator keeps the access shown on the left.',
    async render() {
      try { data = await api('permissions'); } catch (e) { $('#view').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      const R = role => Object.fromEntries(data.rows.filter(x => x.role === role).map(x => [x.module, x]));
      const A = R('admin'), S = R('staff'), w = canEdit('permissions');
      $('#view').innerHTML = `<div class="top"><div><h2>Roles &amp; Permissions</h2><p class="sub">${MODULES.permissions.sub}</p></div>
        <div class="tools"><button class="btn ghost" onclick="go('users')">← Users</button>${w ? '<button class="btn ghost" onclick="permReset()">Reset to defaults</button><button class="btn" onclick="permSave()">Save permissions</button>' : ''}</div></div>
        <div class="card"><div class="tablewrap"><table><tr><th>Module</th><th>Administrator (fixed)</th>${ACTS.map(a => `<th class="c">Staff: ${a[1]}</th>`).join('')}</tr>
        ${data.modules.filter(m => m.key !== 'permissions').map(m => { const a = A[m.key] || {}, s = S[m.key] || {};
          return `<tr><td>${esc(m.label)}</td><td>${ACTS.filter(x => a[x[0]]).map(x => x[1]).join(' · ') || '<small>none</small>'}</td>${ACTS.map(x => `<td class="c"><input type="checkbox" class="pc" data-m="${m.key}" data-a="${x[0]}" ${s[x[0]] ? 'checked' : ''} ${w ? '' : 'disabled'} aria-label="${esc(m.label)} ${x[1]}"></td>`).join('')}</tr>`; }).join('')}</table></div></div>`;
      document.querySelectorAll('.pc').forEach(c => c.onchange = () => {            // keep the rules consistent: C/E/D need View
        const row = a => document.querySelector(`.pc[data-m="${c.dataset.m}"][data-a="${a}"]`);
        if (c.checked && c.dataset.a !== 'v') row('v').checked = true;
        if (!c.checked && c.dataset.a === 'v') ['c', 'e', 'd'].forEach(a => row(a).checked = false);
      });
    }
  };
  window.permSave = async () => {
    const perms = data.modules.filter(m => m.key !== 'permissions').map(m => { const g = a => document.querySelector(`.pc[data-m="${m.key}"][data-a="${a}"]`).checked; return { module: m.key, v: g('v'), c: g('c'), e: g('e'), d: g('d') }; });
    try { await api('permissions', 'PUT', { perms }); toast('Permissions saved. Staff users get them the next time they sign in.'); } catch (e) { toast(e.message, 'err'); }
  };
  window.permReset = async () => {
    if (!(await confirmBox('Reset the Staff User permissions to the default?', 'Reset'))) return;
    try { await api('permissions/reset', 'POST'); toast('Defaults restored.'); MODULES.permissions.render(); } catch (e) { toast(e.message, 'err'); }
  };
})();
