// Login, logout, change password, sidebar menu and the notification bell.
// Everyone signs in on the same page; the account's role decides what it can open.
function togglePw() { const p = $('#password'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#pwshow').textContent = show ? 'Hide' : 'Show'; }
async function login() {
  if (!$('#email').value.trim() || !$('#password').value) { $('#err').textContent = 'Enter your email and password.'; return; }
  try {
    const d = await api('login', 'POST', { email: $('#email').value.trim(), password: $('#password').value });
    token = d.token; me = d; localStorage.setItem('t', token); localStorage.setItem('me', JSON.stringify(me)); start();
  } catch (e) { $('#err').textContent = e.message; }
}
function hardLogout() { localStorage.clear(); location.reload(); }
function logout() { api('logout', 'POST').catch(() => {}).finally(hardLogout); }

let pwDone = () => {};
function pwDialog(forced) {
  return new Promise(res => {
    pwDone = res; $('#pw_old').value = $('#pw_new').value = ''; $('#pw_err').textContent = '';
    $('#pw_note').textContent = forced ? 'For security, you must change your password before continuing.' : 'Use at least 6 characters.';
    $('#pw_cancel').hidden = forced; $('#pw_logout').hidden = !forced; $('#pwm').hidden = false;
  });
}
function chpw() { pwDialog(false); }
function pwCancel() { $('#pwm').hidden = true; pwDone(false); }
async function pwSubmit() {
  try {
    await api('password', 'POST', { old: $('#pw_old').value, neu: $('#pw_new').value });
    $('#pwm').hidden = true; me.mustChange = false; localStorage.setItem('me', JSON.stringify(me)); toast('Password changed.'); pwDone(true);
  } catch (e) { $('#pw_err').textContent = e.message; }
}

// Build the sidebar from the modules this user may open, then show the dashboard
async function start() {
  if (!token || !me) return;
  try { const f = await api('me'); me = { ...me, ...f }; localStorage.setItem('me', JSON.stringify(me)); } catch (e) { return; }
  $('#login').hidden = true; $('#app').hidden = false;
  $('#uname').textContent = me.name; $('#urole').textContent = ROLE[me.role]; $('#uav').textContent = $('#hav').textContent = initials(me.name);
  if (me.mustChange) await pwDialog(true);
  const keys = MODULE_ORDER.filter(k => MODULES[k] && can(k));
  $('#nav').innerHTML = keys.map(k => `<a data-k="${k}" onclick="go('${k}')"><span>${ICON[k] || '•'}</span>${MODULES[k].label}</a>`).join('');
  go('dashboard'); notes();
}

async function notes() {
  try {
    const n = await api('notifications');
    $('#bn').hidden = !n.length; $('#bn').textContent = n.length;
    $('#notes').innerHTML = n.length ? n.map(x => `<div onclick="go('${x.go}')">${esc(x.msg)}</div>`).join('') : '<div>No new notifications</div>';
  } catch (e) {}
}
function toggleNotes() { $('#umenu').hidden = true; $('#notes').hidden = !$('#notes').hidden; }
function toggleUser() { $('#notes').hidden = true; $('#umenu').hidden = !$('#umenu').hidden; }
