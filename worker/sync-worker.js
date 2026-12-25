// Realbooru Enhancer sync. Paste this whole file into a Cloudflare Worker.
// It needs one KV namespace, bound with the variable name SYNC.
// It only ever stores encrypted text: the key stays in your browsers.

const MAX_BYTES = 5 * 1024 * 1024;
const KEEP_DAYS = 90;

const reply = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.SYNC || typeof env.SYNC.get !== 'function') {
      return new Response('Almost there: add a KV namespace binding named SYNC to this Worker.', { status: 503 });
    }
    if (url.pathname === '/') return new Response('Sync is ready. Copy this page address into the script.');

    const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!/^[0-9a-f]{64}$/.test(token)) return reply(401, { error: 'no token' });
    const who = await sha256(token);
    const owner = await env.SYNC.get('owner');
    // The first browser to save here owns this Worker. Everyone else is refused.
    if (owner && owner !== who) return reply(403, { error: 'taken' });

    if (url.pathname === '/sync' && req.method === 'GET') {
      const cur = owner ? await env.SYNC.get('cur', 'json') : null;
      if (!cur) return reply(200, { empty: true });
      if (url.searchParams.get('rev') === cur.rev) return reply(200, { same: true, rev: cur.rev });
      return reply(200, cur);
    }

    if (url.pathname === '/sync' && req.method === 'PUT') {
      const text = await req.text();
      if (text.length > MAX_BYTES) return reply(413, { error: 'too big' });
      let body;
      try { body = JSON.parse(text); } catch (e) { body = null; }
      if (!body || typeof body.data !== 'string' || !body.data) return reply(400, { error: 'bad body' });
      if (!owner) await env.SYNC.put('owner', who);
      // Before the first change of each day, keep yesterday's copy.
      const day = 'snap:' + new Date().toISOString().slice(0, 10);
      const old = await env.SYNC.get('cur');
      if (old && !(await env.SYNC.get(day))) await env.SYNC.put(day, old, { expirationTtl: KEEP_DAYS * 86400 });
      const rev = crypto.randomUUID();
      await env.SYNC.put('cur', JSON.stringify({ rev, data: body.data }));
      return reply(200, { rev });
    }

    if (url.pathname === '/snaps' && req.method === 'GET' && owner) {
      const l = await env.SYNC.list({ prefix: 'snap:' });
      return reply(200, { days: l.keys.map((k) => k.name.slice(5)).reverse() });
    }
    const m = url.pathname.match(/^\/snap\/(\d{4}-\d\d-\d\d)$/);
    if (m && req.method === 'GET' && owner) {
      const s = await env.SYNC.get('snap:' + m[1], 'json');
      return s ? reply(200, s) : reply(404, { error: 'no snapshot' });
    }
    return reply(404, { error: 'not found' });
  },
};
