// Small helper for the Supabase REST API (PostgREST).
// Every request sends the PUBLIC anon key – it is safe to publish because
// access is limited by Row Level Security policies (see database.sql).

let CONFIG = null;

async function loadConfig() {
  if (CONFIG) return CONFIG;
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Cannot load config.json');
  CONFIG = await res.json();
  if (!CONFIG.supabaseUrl || CONFIG.supabaseUrl.includes('YOUR-PROJECT')) {
    throw new Error('Fill in config.json with your Supabase URL and anon key');
  }
  return CONFIG;
}

// path example: "/tasks?select=*,categories(name)"
async function api(path, options = {}) {
  const cfg = await loadConfig();
  const res = await fetch(`${cfg.supabaseUrl}/rest/v1${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${cfg.supabaseAnonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation' // POST/PATCH return the saved row(s)
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return res.status === 204 ? null : res.json();
}

// Prevents HTML injection when showing user text
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
