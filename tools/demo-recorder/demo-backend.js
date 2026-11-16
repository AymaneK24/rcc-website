/*
 * Root Cause Console demo backend.
 *
 * The console's real front end runs unchanged. This file stands in for its server: it answers
 * fetch() and EventSource calls to /api with responses recorded from a real installation
 * (Kestrelle, sample data), shifted in time so the incident is always happening now.
 * Asking a question replays a real recorded investigation, tool calls and checks included.
 * Nothing is sent anywhere, and nothing you change is saved.
 */
(function () {
  'use strict';
  const FIX = window.__RCC_DEMO__;
  const RESP = FIX.responses;
  const SHIFT_S = Date.now() / 1000 - FIX.recorded_at;
  const ISO_RE = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g;
  const NS_RE = /^1[78]\d{17}$/;

  // ---- time shifting: every timestamp moves forward by the time since recording
  function shiftIso(s) {
    return s.replace(ISO_RE, (m) => {
      const t = Date.parse(m);
      return Number.isNaN(t) ? m : new Date(t + SHIFT_S * 1000).toISOString();
    });
  }
  function shift(v) {
    if (typeof v === 'string') {
      if (NS_RE.test(v)) return (BigInt(v) + BigInt(Math.round(SHIFT_S * 1e9))).toString();
      return v.length >= 20 ? shiftIso(v) : v;
    }
    if (typeof v === 'number') {
      if (v > 1.6e9 && v < 2.2e9) return v + SHIFT_S;
      if (v > 1.6e12 && v < 2.2e12) return v + SHIFT_S * 1000;
      return v;
    }
    if (Array.isArray(v)) return v.map(shift);
    if (v && typeof v === 'object') {
      const out = {};
      for (const k in v) out[k] = shift(v[k]);
      return out;
    }
    return v;
  }
  const clone = (v) => JSON.parse(JSON.stringify(v));

  // ---- request keys, matching how responses were recorded
  const VOLATILE = new Set(['start', 'end', 'step', '_', 't', 'time']);
  function keyFor(method, url) {
    const u = new URL(url, location.href);
    const p = Object.fromEntries(u.searchParams.entries());
    let extra = '';
    if ('start' in p && 'end' in p) extra = `&dur=${Math.round((Number(p.end) - Number(p.start)) / 60)}`;
    const q = Object.keys(p).filter((k) => !VOLATILE.has(k)).sort().map((k) => `${k}=${p[k]}`).join('&');
    return { key: `${method} ${u.pathname}?${q}${extra}`.replace(/\?$/, ''), path: u.pathname, params: p, base: `${method} ${u.pathname}?${q}`.replace(/\?$/, '') };
  }

  // Chart requests for a window that wasn't recorded get the closest recorded window.
  function closest(base, dur) {
    let best = null; let bestGap = Infinity;
    for (const k in RESP) {
      if (!k.startsWith(base + (base.includes('?') ? '&' : '?') + 'dur=') && !k.startsWith(base + '&dur=')) continue;
      const d = Number(k.split('dur=')[1]);
      const gap = Math.abs(Math.log((d || 1) / (dur || 1)));
      if (gap < bestGap) { best = k; bestGap = gap; }
    }
    return best;
  }

  // ---- state for things the visitor does in this tab
  const MAIN = FIX.run;
  const created = new Map(); // conversation id -> {title, prompt}
  let nextId = 900;

  function conversationDetail(id) {
    const rec = RESP[`GET /api/conversations/${MAIN.conversation_id}`];
    const mine = created.get(id);
    if (!rec || !mine) return null;
    const body = clone(rec.body);
    const swap = (o) => { if (o && typeof o === 'object') for (const k in o) { if (o[k] === MAIN.prompt) o[k] = mine.prompt; else swap(o[k]); } };
    swap(body);
    body.id = id;
    if (body.conversation) body.conversation.id = id;
    if (body.title !== undefined) body.title = mine.title;
    if (body.conversation && body.conversation.title !== undefined) body.conversation.title = mine.title;
    if (!mine.done && Array.isArray(body.messages)) body.messages = body.messages.filter((m) => m.role === 'user');
    return body;
  }

  function json(body, status = 200) {
    return new Response(JSON.stringify(shift(body)), { status, headers: { 'Content-Type': 'application/json' } });
  }

  // A recorded investigation, replayed with its original timing (a little slower, to be readable).
  function replayRun(convId) {
    const mine = created.get(convId);
    const enc = new TextEncoder();
    const events = MAIN.events;
    let cancelled = false;
    const stream = new ReadableStream({
      start(controller) {
        let i = 0;
        const t0 = performance.now();
        const pace = 1.6;
        function tick() {
          if (cancelled) return;
          const elapsed = (performance.now() - t0) / 1000;
          while (i < events.length && events[i].t * pace <= elapsed) {
            const ev = clone(events[i].event);
            if (ev.prompt === MAIN.prompt) ev.prompt = mine.prompt;
            if (ev.conversation_id) ev.conversation_id = convId;
            controller.enqueue(enc.encode(JSON.stringify(shift(ev)) + '\n'));
            i++;
          }
          if (i >= events.length) { mine.done = true; controller.close(); return; }
          setTimeout(tick, 40);
        }
        setTimeout(tick, 250);
      },
      cancel() { cancelled = true; },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } });
  }

  let toastTimer = null;
  function demoNote(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
  }

  // ---- the fake server
  async function handle(method, url, body) {
    const { key, path, params, base } = keyFor(method, url);
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 120)); // network-like latency

    if (method === 'GET') {
      let m = path.match(/^\/api\/conversations\/(\d+)$/);
      if (m && created.has(Number(m[1]))) return json(conversationDetail(Number(m[1])));
      m = path.match(/^\/api\/runs\/demo-(\d+)\/stream$/);
      if (m) return replayRun(Number(m[1]));
      if (path === '/api/conversations' && created.size) {
        const rec = clone((RESP[key] || RESP['GET /api/conversations'] || { body: { items: [] } }).body);
        const main = (rec.items || []).find((x) => x.id === MAIN.conversation_id);
        if (main) for (const [id, c] of created) rec.items.unshift({ ...main, id, title: c.title });
        return json(rec);
      }
      if (RESP[key]) return json(RESP[key].body, RESP[key].status);
      if ('start' in params && 'end' in params) {
        const near = closest(base, (Number(params.end) - Number(params.start)) / 60);
        if (near) return json(RESP[near].body);
        if (path.includes('query_range') || path.includes('/series')) return json({ result: [], series: [] });
      }
      if (RESP[base]) return json(RESP[base].body);
      if (path.startsWith('/api/docs')) return json({ sections: [] });
      return json({ detail: 'Not available in the demo.' }, 404);
    }

    if (method === 'POST' && path === '/api/metrics/query_range' && body) {
      const dur = Math.round((Number(body.end) - Number(body.start)) / 60);
      const base2 = `POST /api/metrics/query_range?q=${String(body.query || '').trim()}&src=${body.source_id}`;
      const exact = RESP[`${base2}&dur=${dur}`];
      if (exact) return json(exact.body);
      const near = closest(base2, dur) || closest(`POST /api/metrics/query_range?q=${String(body.query || '').trim()}&src=null`, dur)
        || closest(`POST /api/metrics/query_range?q=${String(body.query || '').trim()}&src=1`, dur);
      if (near) return json(RESP[near].body);
      return json({ result: [], series: [], warning: 'This query wasn’t recorded for the demo.' });
    }

    // Writes: the demo accepts them but saves nothing.
    if (method === 'POST' && path === '/api/conversations') {
      const id = nextId++;
      created.set(id, { title: (body && body.title) || 'New investigation', prompt: '' });
      const rec = RESP[`GET /api/conversations/${MAIN.conversation_id}`];
      const conv = clone((rec && (rec.body.conversation || rec.body)) || {});
      return json({ ...conv, id, title: (body && body.title) || 'New investigation', messages: [] }, 201);
    }
    let m = path.match(/^\/api\/conversations\/(\d+)\/messages$/);
    if (method === 'POST' && m) {
      const id = Number(m[1]);
      const prompt = (body && body.prompt) || MAIN.prompt;
      if (!created.has(id)) created.set(id, { title: prompt.slice(0, 90), prompt });
      const c = created.get(id);
      c.prompt = prompt; c.done = false;
      if (c.title === 'New investigation') c.title = prompt.replace(/\s+/g, ' ').slice(0, 90);
      if (prompt.trim() !== MAIN.prompt) demoNote('Demo: replaying a recorded investigation of the checkout incident.');
      return json({ run_id: `demo-${id}` }, 202);
    }
    if (path === '/api/auth/logout') { demoNote('This is a demo, so you stay signed in.'); return json({ ok: true }); }
    if (path === '/api/auth/login') return json(RESP['GET /api/auth/me'].body);
    if (method === 'DELETE' && path.startsWith('/api/conversations/')) { created.delete(Number(path.split('/').pop())); }
    demoNote('Demo: changes aren’t saved.');
    const same = RESP[`GET ${path}`];
    if ((method === 'PUT' || method === 'PATCH') && same) return json(same.body);
    if (method === 'DELETE') return new Response(null, { status: 204 });
    return json({ ok: true, id: 0 });
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = function (input, init = {}) {
    const url = typeof input === 'string' ? input : input.url;
    const abs = new URL(url, location.href);
    if (abs.origin !== location.origin || !abs.pathname.startsWith('/api/')) return realFetch(input, init);
    const method = (init.method || (typeof input !== 'string' && input.method) || 'GET').toUpperCase();
    let body = null;
    try { body = init.body ? JSON.parse(init.body) : null; } catch (e) { body = null; }
    return handle(method, abs.pathname + abs.search, body);
  };

  // The live context stream: the recorded context, re-sent every 15 seconds like the real one.
  class DemoEventSource {
    constructor(url) {
      this.url = url; this.readyState = 0; this.onopen = null; this.onmessage = null; this.onerror = null;
      const first = RESP['STREAM context'] && RESP['STREAM context'].body;
      let version = first && first.data ? first.data.version : 1;
      const send = () => {
        if (this.readyState === 2 || !first) return;
        const ev = shift(clone(first));
        ev.data.version = version++;
        ev.data.as_of = new Date().toISOString();
        if (ev.data.health) { ev.data.health.last_ok = ev.data.as_of; ev.data.health.age_seconds = 1; }
        if (this.onmessage) this.onmessage({ data: JSON.stringify(ev) });
      };
      setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); send(); }, 120);
      this.timer = setInterval(send, 15000);
    }
    close() { this.readyState = 2; clearInterval(this.timer); }
    addEventListener(type, fn) { this['on' + type] = fn; }
    removeEventListener() {}
  }
  window.EventSource = DemoEventSource;

  // Links to the console's built-in docs go to the documentation on GitHub.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/docs"], a[href^="/vendor/"]');
    if (!a) return;
    e.preventDefault();
    const slug = a.getAttribute('href').replace(/^\/docs\/?/, '').split('#')[0];
    const target = a.getAttribute('href').startsWith('/vendor/') ? FIX.repo + '/blob/main/app/static/vendor/THIRD-PARTY-LICENSES.txt'
      : FIX.repo + '/blob/main/app/docs/' + (slug || 'introduction') + '.md';
    window.open(target, '_blank', 'noopener');
  }, true);
})();
