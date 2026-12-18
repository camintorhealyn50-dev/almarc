// Dropdown Lists: add, rename and delete the choices shown in the dropdowns (material category, unit, payment method, ...).
(() => {
  let data = null;
  MODULES.options = {
    label: 'Dropdown Lists', parent: 'users',
    sub: 'Manage the choices used in dropdown fields. Renaming updates the records that use the choice; a choice that is in use cannot be deleted.',
    async render() {
      try { data = await api('options'); } catch (e) { $('#view').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      const c = canCreate('options'), e = canEdit('options'), d = canDelete('options');
      $('#view').innerHTML = `<div class="top"><div><h2>Dropdown Lists</h2><p class="sub">${MODULES.options.sub}</p></div><div class="tools"><button class="btn ghost" onclick="go('users')">← Users</button></div></div>
        <div class="grid2 eq">${Object.entries(data.lists).map(([k, label]) => `<div class="card"><h3>${esc(label)}</h3>
          <table>${data.rows.filter(r => r.list_name === k).map(r => `<tr><td>${esc(r.value)}${r.used ? ` <small>(${r.used} in use)</small>` : ''}</td><td class="acts">${e ? `<button class="link" onclick="optEdit(${r.id})">Rename</button>` : ''}${d ? `<button class="link dng" onclick="optDel(${r.id})">Delete</button>` : ''}</td></tr>`).join('')}</table>
          ${c ? `<button class="btn ghost" style="margin-top:10px" onclick="optAdd('${k}')">+ Add choice</button>` : ''}</div>`).join('')}</div>`;
    }
  };
  const ask = (title, k, val, run) => dialog({ title, ok: 'Save', html: `<div class="f"><label for="o_v">Choice <i class="req">*</i></label><input id="o_v" maxlength="40" value="${esc(val)}"></div>`,
    async onOk() { const v = $('#o_v').value.trim(); if (!v) throw new Error('Enter a value.'); return run(v); } }).then(ok => { if (ok) { toast('Saved.'); MODULES.options.render(); } });
  window.optAdd = k => ask(`Add to "${data.lists[k]}"`, k, '', v => api('options', 'POST', { list_name: k, value: v }));
  window.optEdit = id => { const r = data.rows.find(x => x.id === id); return ask(`Rename "${r.value}"`, r.list_name, r.value, v => api(`options/${id}`, 'PUT', { value: v })); };
  window.optDel = async id => {
    const r = data.rows.find(x => x.id === id);
    if (!(await confirmBox(`Delete "${r.value}" from the list?`, 'Delete', true))) return;
    try { await api(`options/${id}`, 'DELETE'); toast('Deleted.'); MODULES.options.render(); } catch (e) { toast(e.message, 'err'); }
  };
})();
