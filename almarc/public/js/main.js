// Loaded last: keyboard / click-outside behaviour, then start the app.
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !$('#login').hidden) login();
  if (e.key === 'Escape') {
    if (!$('#modal').hidden) closeModal();
    else if (!$('#pwm').hidden && !$('#pw_cancel').hidden) pwCancel();      // forced password change cannot be skipped
    $('#notes').hidden = $('#umenu').hidden = true;
  }
});
document.addEventListener('click', e => {                                   // click anywhere else closes the bell / account menus
  if (!e.target.closest('.bellwrap')) { const n = $('#notes'), u = $('#umenu'); if (n) n.hidden = true; if (u) u.hidden = true; }
});
document.addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });   // click the dark backdrop to close the form
start();
