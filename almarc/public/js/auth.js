// Login, logout, change password, sidebar menu and the notification bell.
const LG = {
  admin: { title: 'Administrator sign in', btn: 'Sign in as Administrator', ph: 'admin@almarc.local', info: 'Full access: orders, inventory, production, payments, delivery, reports, user accounts and activity log.' },
  staff: { title: 'Staff sign in', btn: 'Sign in as Staff User', ph: 'staff@almarc.local', info: 'Daily work: orders, design approval, production, payments and delivery.' }
};
let lgm = 'admin';
function lgMode(m) {
  lgm = m; const x = LG[m];
  $('#lgcard').dataset.mode = m; $('#lg_title').textContent = x.title; $('#lg_btn').textContent = x.btn;
  $('#email').placeholder = x.ph; $('#lg_info').textContent = x.info; $('#err').textContent = '';
  $('#t_admin').classList.toggle('on', m === 'admin'); $('#t_staff').classList.toggle('on', m === 'staff');
}
function lgShow() { const p = $('#password'); p.type = p.type === 'password' ? 'text' : 'password'; $('#lg_show').textContent = p.type === 'password' ? 'Show' : 'Hide'; }
lgMode('admin');
async function login() {
  try {
    const d = await api('login', 'POST', { email: $('#email').value, password: $('#password').value });
    if ((lgm === 'admin') !== (d.role === 'admin')) {
      token = d.token; await api('logout', 'POST').catch(() => {}); token = null;
      throw new Error(lgm === 'admin' ? 'This account is not an administrator. Use the Staff User tab.' : 'Administrator accounts must use the Administrator tab.');
    }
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
    $('#pwm').hidden = true; me.mustChange = false; localStorage.setItem('me', JSON.stringify(me)); alert('Password changed.'); pwDone(true);
  } catch (e) { $('#pw_err').textContent = e.message; }
}

// Build the sidebar from the modules this user may open, then show the dashboard
async function start() {
  if (!token || !me) return;
  $('#login').hidden = true; $('#app').hidden = false;
  $('#uname').textContent = me.name; $('#urole').textContent = ROLE[me.role]; $('#uav').textContent = $('#hav').textContent = initials(me.name);
  if (me.mustChange) await pwDialog(true);
  const keys = MODULE_ORDER.filter(k => MODULES[k] && (k === 'dashboard' || me.allowed.includes(k)));
  $('#nav').innerHTML = keys.map(k => `<a data-k="${k}" onclick="go('${k}')"><span>${ICON[k]}</span>${MODULES[k].label}</a>`).join('');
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
