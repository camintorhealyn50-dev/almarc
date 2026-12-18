// Loaded last: keyboard / click-outside behaviour, then start the app.
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !$('#login').hidden) login();
  if (e.key === 'Enter' && !$('#dlg').hidden && e.target.tagName === 'INPUT') { e.preventDefault(); $('#dlg_ok').click(); }
  if (e.key === 'Escape') {
    if (!$('#dlg').hidden) { if (dlgClose) dlgClose(); return; }
    if (!$('#modal').hidden) closeModal();
    else if (!$('#pwm').hidden && !$('#pw_cancel').hidden) pwCancel();      // forced password change cannot be skipped
    $('#notes').hidden = $('#umenu').hidden = true;
  }
});
document.addEventListener('click', e => {                                   // click anywhere else closes the bell / account menus
  if (!e.target.closest('.bellwrap')) { const n = $('#notes'), u = $('#umenu'); if (n) n.hidden = true; if (u) u.hidden = true; }
});
document.addEventListener('mousedown', e => { if (e.target.id === 'modal' && !$('#dlg').hidden === false) closeModal(); });   // click the dark backdrop to close the form
start();
