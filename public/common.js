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
const pic = i => `<img class="pic" alt="" loading="lazy" src="${i.photo_v ? `/photo/${+i.id}?v=${+i.photo_v}` : '/dish.svg'}">`;
const vegMark = i => `<span class="veg ${i.veg ? '' : 'non'}" role="img" aria-label="${i.veg ? 'शाकाहारी' : 'मांसाहारी'}"></span>`;
const groups = items => { const m = new Map(); for (const i of items) m.has(i.category) ? m.get(i.category).push(i) : m.set(i.category, [i]); return [...m]; };
const day = d => new Date(d).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const clock = d => new Date(d).toLocaleTimeString('hi-IN', { hour: 'numeric', minute: '2-digit' });
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); });
