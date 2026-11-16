/* A guided tour over the real console. It moves between pages; visitors can also click anywhere. */
(function () {
  'use strict';
  const STEPS = [
    { hash: '#/overview', title: 'It sees problems as they start',
      text: 'The console polls Prometheus, Loki, and the cluster every few seconds. Here, a database upgrade broke payments, and the overview already shows the crash loop, the down target, and failed checkout requests.' },
    { hash: '#/investigate/7', title: 'It investigates, with evidence',
      text: 'The model ran read-only queries against metrics, logs, and Kubernetes, then named the root cause. Open the evidence to see every call, and the evidence charts below the answer.' },
    { hash: '#/investigate/7', title: 'Then it checks its own answer',
      text: 'Above the answer: 5 of 5 cited numbers matched the data and the cited query ran again, so confidence stayed High. When checks fail, confidence is lowered and you’re told why.' },
    { hash: '#/investigate', title: 'Ask your own question',
      text: 'Type a question, such as “Why are checkout requests failing?”, and press Investigate to watch an investigation run live, tool call by tool call.' },
    { hash: '#/workflows', title: 'Fixes your team can follow',
      text: 'Runbooks shown as a pipeline and checked off one step at a time. The last one was drafted by the AI from this incident and waits for a person to review it. Nothing here runs commands.' },
    { hash: '#/projects/1', title: 'Patterns and reports',
      text: 'A project groups the systems behind checkout: incidents, recurring problems, and what happened after a deployment, with PDF reports for reviews.' },
    { hash: '#/logs', title: 'Every prompt on the record',
      text: 'Each investigation, prompt sent to the model, alert, and admin action is logged and searchable, with tokens and cost.' },
    { hash: '#/connections', title: 'Connect what you already run',
      text: 'Prometheus, CloudWatch, Azure Monitor, Loki, and Kubernetes, plus your choice of model: Ollama on your own server, Claude, or Gemini.' },
  ];

  const css = `
  .rcc-tour{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:min(380px,calc(100vw - 36px));font:14px/1.5 "Schibsted Grotesk",system-ui,sans-serif;color:#f1f1f3;
    background:rgba(23,24,28,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 24px 60px -18px rgba(0,0,0,.6);overflow:hidden}
  .rcc-tour-bar{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.1);font-size:12.5px;color:#9598a2}
  .rcc-tour-bar b{color:#f1f1f3;font-weight:600}
  .rcc-tour-dot{width:7px;height:7px;border-radius:50%;background:#e5484d}
  .rcc-tour-bar button{margin-left:auto;background:none;border:0;color:#9598a2;cursor:pointer;font:inherit;padding:2px 4px}
  .rcc-tour-bar button:hover{color:#fff}
  .rcc-tour-body{padding:14px 16px 6px}
  .rcc-tour-body h2{margin:0 0 6px;font-size:17px;line-height:1.3;color:#fff;letter-spacing:-.01em}
  .rcc-tour-body p{margin:0;color:#c9cbd2}
  .rcc-tour-nav{display:flex;align-items:center;gap:8px;padding:12px 16px 14px}
  .rcc-tour-count{font-size:12.5px;color:#9598a2;font-variant-numeric:tabular-nums;margin-right:auto}
  .rcc-tour-nav button{height:34px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:none;color:#f1f1f3;font:600 13.5px "Schibsted Grotesk",system-ui,sans-serif;cursor:pointer}
  .rcc-tour-nav button.primary{background:#f1f1f3;color:#17181c;border-color:#f1f1f3}
  .rcc-tour-nav button:disabled{opacity:.4;cursor:default}
  .rcc-tour-pill{position:fixed;right:18px;bottom:18px;z-index:2147483000;height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(23,24,28,.94);color:#f1f1f3;font:600 14px "Schibsted Grotesk",system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;gap:8px}
  .rcc-banner{position:relative;z-index:1;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;padding:7px 16px;background:#e5484d;color:#fff;font:500 13px/1.4 "Schibsted Grotesk",system-ui,sans-serif;text-align:center}
  .rcc-banner a{color:#fff;font-weight:600}
  @media (max-width:640px){.rcc-tour{right:10px;left:10px;bottom:10px;width:auto}}
  `;

  const params = new URLSearchParams(location.search);
  const embedded = params.has('embed');
  let step = Math.max(0, Math.min(STEPS.length - 1, Number(params.get('step') || 1) - 1));
  let open = params.get('tour') !== 'off';

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    for (const kid of kids) if (kid != null) n.append(kid);
    return n;
  }

  let box = null;
  function render() {
    if (box) box.remove();
    if (!open) {
      box = el('button', { class: 'rcc-tour-pill', type: 'button', onclick: () => { open = true; render(); } }, el('span', { class: 'rcc-tour-dot' }), 'Guided tour');
      document.body.append(box);
      return;
    }
    const s = STEPS[step];
    box = el('section', { class: 'rcc-tour', 'aria-label': 'Guided tour', role: 'region' },
      el('div', { class: 'rcc-tour-bar' }, el('span', { class: 'rcc-tour-dot' }), el('b', {}, 'Guided tour'), ' with sample data',
        el('button', { type: 'button', 'aria-label': 'Hide the tour', onclick: () => { open = false; render(); } }, 'Hide')),
      el('div', { class: 'rcc-tour-body' }, el('h2', {}, s.title), el('p', {}, s.text)),
      el('div', { class: 'rcc-tour-nav' },
        el('span', { class: 'rcc-tour-count' }, `${String(step + 1).padStart(2, '0')} / ${String(STEPS.length).padStart(2, '0')}`),
        el('button', { type: 'button', onclick: () => go(step - 1), ...(step === 0 ? { disabled: '' } : {}) }, 'Back'),
        step < STEPS.length - 1
          ? el('button', { type: 'button', class: 'primary', onclick: () => go(step + 1) }, 'Next')
          : el('button', { type: 'button', class: 'primary', onclick: () => { open = false; render(); } }, 'Explore freely')));
    document.body.append(box);
  }

  function go(n) {
    step = Math.max(0, Math.min(STEPS.length - 1, n));
    const url = new URL(location.href);
    url.searchParams.set('step', step + 1);
    url.hash = STEPS[step].hash;
    history.replaceState(null, '', url.pathname + url.search);
    if (location.hash !== STEPS[step].hash) location.hash = STEPS[step].hash;
    render();
  }

  document.addEventListener('keydown', (e) => {
    if (!open || e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight') go(step + 1);
    if (e.key === 'ArrowLeft') go(step - 1);
  });

  window.addEventListener('DOMContentLoaded', () => {
    document.head.append(el('style', {}, css));
    if (!embedded) {
      document.body.prepend(el('div', { class: 'rcc-banner' },
        el('span', {}, 'Interactive demo of Root Cause Console with sample data. It’s the real interface; nothing you change is saved.'),
        el('a', { href: '../' }, 'Back to the site')));
    }
    if (!location.hash || location.hash === '#/' || location.hash === '#') location.hash = STEPS[step].hash;
    render();
  });
})();
