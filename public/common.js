'use strict';
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const rs = n => '₹' + Number(n).toLocaleString('en-IN');
let toastT;
function toast(m) { let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); } (document.querySelector('dialog[open]') || document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3500); }
async function api(method, url, body) {
  let r;
  try { r = await fetch('/api' + url, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); }
  catch (e) { throw new Error('इंटरनेट नहीं चल रहा। दोबारा कोशिश कीजिए।'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !/^\/(login|signup)/.test(url)) location.href = '/login';
  if (!r.ok) throw Object.assign(new Error(d.error || 'कुछ गड़बड़ हुई'), { status: r.status });
  return d;
}
/* बटन का काम चलते समय दोबारा न दबे, और गलती साफ दिखे */
const run = async (btn, fn) => { if (btn) btn.disabled = true; try { return await fn(); } catch (e) { toast(e.message); } finally { if (btn) btn.disabled = false; } };
const pic = i => i.photo_v ? `<img class="pic" alt="" loading="lazy" src="/photo/${+i.id}?v=${+i.photo_v}">` : '<div class="pic ph" aria-hidden="true"></div>';
const vegMark = i => `<span class="veg ${i.veg ? '' : 'non'}" role="img" aria-label="${i.veg ? 'शाकाहारी' : 'मांसाहारी'}"></span>`;
const groups = items => { const m = new Map(); for (const i of items) m.has(i.category) ? m.get(i.category).push(i) : m.set(i.category, [i]); return [...m]; };
const day = d => new Date(d).toLocaleDateString(LANG === 'en' ? 'en-IN' : 'hi-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
const clock = d => new Date(d).toLocaleTimeString(LANG === 'en' ? 'en-IN' : 'hi-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); });
const ICON = {
  orders: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  menu: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h6M8 13h6"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  pay: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20M16 15h2"/>',
  set: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  wa: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M10 18h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>'
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const ago = d => { const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 6e4)); return m < 1 ? 'अभी' : m < 60 ? m + ' मिनट पहले' : Math.floor(m / 60) + ' घंटे पहले'; };
document.querySelectorAll('[data-ic]').forEach(e => e.insertAdjacentHTML('afterbegin', ic(e.dataset.ic)));

/* ऐप की तरह फोन में लगाना */
let installEv = null;
const canInstall = () => document.querySelectorAll('[data-install]').forEach(b => b.hidden = !installEv && !/iphone|ipad/i.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches);
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('/sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; canInstall(); });
addEventListener('appinstalled', () => { installEv = null; canInstall(); toast('ऐप फोन में लग गया'); });
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-install]')) return;
  if (installEv) { installEv.prompt(); await installEv.userChoice; installEv = null; canInstall(); }
  else toast('iPhone में: नीचे Share दबाइए, फिर "Add to Home Screen" चुनिए');
});
canInstall();
