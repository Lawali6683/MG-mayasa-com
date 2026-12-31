import { supabase } from './supabase.js';

export function bindEyes(root) {
  root.querySelectorAll('[data-eye]').forEach(btn => btn.onclick = () => {
    const input = btn.previousElementSibling;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.firstElementChild.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  });
}

const isAdmin = async () => (await supabase.rpc('is_admin')).data === true;

export async function requireAdmin() {
  const { data: status } = await supabase.rpc('site_status');
  if (status?.locked) {
    const lock = document.createElement('div');
    lock.className = 'gate';
    lock.innerHTML = `<div class="card"><h1>Payment is due</h1><p>Your subscription has ended. Please pay ₦${Number(status.fee).toLocaleString('en-NG')} per month to open the admin pages again. Your shop page is still open to customers.</p>
<a class="primary" style="display:block;text-align:center;text-decoration:none" href="https://wa.me/2348166836059" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp 08166836059</a>
<a class="primary" style="display:block;text-align:center;text-decoration:none" href="tel:08166836059"><i class="fa-solid fa-phone"></i> Call 08166836059</a></div>`;
    document.body.appendChild(lock);
    return new Promise(() => {});
  }
  const { data } = await supabase.auth.getSession();
  if (data.session && await isAdmin()) return data.session;
  return new Promise(resolve => {
    const gate = document.createElement('div');
    gate.className = 'gate';
    gate.innerHTML = `<form class="card">
<img src="https://i.imgur.com/SdGhnOm.png" alt="Mayasa Communication">
<h1>Admin login</h1>
<label>Email<span class="field"><i class="fa-solid fa-envelope"></i><input name="email" type="email" required autocomplete="email"></span></label>
<label>Password<span class="field"><i class="fa-solid fa-lock"></i><input name="password" type="password" required autocomplete="current-password"><button type="button" data-eye aria-label="Show password"><i class="fa-solid fa-eye"></i></button></span></label>
<button class="primary">Log in</button>
<p class="msg" role="alert"></p></form>`;
    document.body.appendChild(gate);
    bindEyes(gate);
    const form = gate.querySelector('form');
    const msg = gate.querySelector('.msg');
    const button = gate.querySelector('.primary');
    form.onsubmit = async event => {
      event.preventDefault();
      button.disabled = true;
      msg.textContent = '';
      const { data, error } = await supabase.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value });
      if (!error && await isAdmin()) {
        gate.remove();
        resolve(data.session);
        return;
      }
      if (!error) await supabase.auth.signOut();
      msg.textContent = error ? 'Wrong email or password, or no internet.' : 'This account is not an admin.';
      button.disabled = false;
    };
  });
}
