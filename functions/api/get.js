const ADMINS = ['harunalawali5522@gmail.com', 'lawaliharuna943@gmail.com', 'mgmayasa@gmail.com'];

const reply = (success, message, status = 200) =>
  new Response(JSON.stringify({ success, message }), { status, headers: { 'Content-Type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!env.ADMIN_SETUP_CODE || !env.SUPABASE_SERVICE_ROLE_KEY) return reply(false, 'Server is not set up yet.', 500);
    if (body.setup_code !== env.ADMIN_SETUP_CODE) return reply(false, 'Wrong setup code.', 403);
    if (!ADMINS.includes(email)) return reply(false, 'This email is not allowed to register.', 403);
    if (name.length < 3 || password.length < 8) return reply(false, 'Enter your full name and a password of at least 8 characters.', 400);

    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const key = env.SUPABASE_SERVICE_ROLE_KEY;
    const headers = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };

    const made = await fetch(base + '/auth/v1/admin/users', {
      method: 'POST', headers,
      body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: name } })
    });
    const user = await made.json();
    if (!made.ok) return reply(false, user.msg || user.message || 'Could not create the account.', 400);

    const saved = await fetch(base + '/rest/v1/admins', {
      method: 'POST', headers,
      body: JSON.stringify({ user_id: user.id, full_name: name, email })
    });
    if (!saved.ok) {
      await fetch(base + '/auth/v1/admin/users/' + user.id, { method: 'DELETE', headers });
      return reply(false, 'Could not save the admin. Run supabase.sql first.', 500);
    }
    return reply(true, 'Account created. You can now log in.');
  } catch {
    return reply(false, 'Server error. Please try again.', 500);
  }
}
