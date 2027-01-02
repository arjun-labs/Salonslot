'use strict';
{
  const tok = location.pathname.split('/')[2], K = 'cart-' + tok, M = 'mine-' + tok;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const ST = { new: 'होटल को मिल गया', cooking: 'बन रहा है', ready: 'तैयार है', served: 'परोस दिया', cancelled: 'होटल ने रद्द किया' }, STEPS = [['new', 'मिल गया'], ['cooking', 'बन रहा'], ['ready', 'तैयार'], ['served', 'परोसा']];
  let D = null, cart = get(K, {}), cat = '', key = newKey(), mine = get(M, []).filter(o => o.at > Date.now() - 4 * 3600e3), by = {};
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0), total = () => Object.entries(cart).reduce((a, [i, n]) => a + by[i].price * n, 0);
  const step = i => !i.available ? '<span class="gone">खत्म</span>' : !D.active ? '' : cart[i.id] ? `<div class="st"><button data-m="${i.id}" aria-label="${esc(i.name)} घटाएँ">−</button><span>${cart[i.id]}</span><button data-p="${i.id}" aria-label="${esc(i.name)} बढ़ाएँ">+</button></div>` : `<button class="add" data-p="${i.id}" aria-label="${esc(i.name)} जोड़ें">जोड़ें +</button>`;
  function draw() {
    const q = $('q').value.trim().toLowerCase(), veg = $('vegOnly').checked, g = groups(D.items.filter(i => !veg || i.veg));
    $('chips').innerHTML = ['', ...g.map(x => x[0])].map(c => `<button data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c || 'सब')}</button>`).join('');
    $('list').innerHTML = g.filter(x => !cat || x[0] === cat).map(([c, l]) => { l = l.filter(i => i.name.toLowerCase().includes(q)); return l.length ? `<h2>${esc(c)}</h2><div class="two">${l.map(i => `<div class="dish ${i.available ? '' : 'off'}">${pic(i)}<div><h3>${vegMark(i)}${esc(i.name)}</h3><div class="pr">${rs(i.price)}</div></div>${step(i)}</div>`).join('')}</div>` : ''; }).join('') ||
      `<div class="empty"><img src="/thali.svg" alt=""><h3>${D.items.length ? 'यह डिश नहीं मिली' : 'होटल ने अभी मेन्यू नहीं डाला है'}</h3></div>`;
    $('bar').hidden = !count(); $('n').textContent = count() + ' आइटम · ' + rs(total()); $('sum').textContent = rs(total()); $('ctt').textContent = $('nt').textContent = 'टेबल ' + D.table + ' पर';
    $('lines').innerHTML = Object.keys(cart).map(i => `<div class="line"><div>${vegMark(by[i])}<b>${esc(by[i].name)}</b><br><span class="small">${rs(by[i].price)} × ${cart[i]} = ${rs(by[i].price * cart[i])}</span></div>${step(by[i])}</div>`).join('');
  }
  const drawMine = () => { $('mine').innerHTML = mine.map(o => { const at = STEPS.findIndex(s => s[0] === o.status); return `<div class="card"><div class="row"><div class="grow"><h3>ऑर्डर #${+o.no}: ${ST[o.status] || ''}</h3><span class="small">${o.lines ? o.lines.map(l => esc(l.name) + ' × ' + +l.qty).join(', ') : ''}</span></div><b>${rs(o.total)}</b></div>${o.status === 'cancelled' ? '' : `<div class="track">${STEPS.map((s, n) => `<div class="${n <= at ? 'on' : ''}">${s[1]}</div>`).join('')}</div>`}</div>`; }).join(''); };
  async function load() {
    D = await api('GET', '/t/' + encodeURIComponent(tok)); by = Object.fromEntries(D.items.map(i => [i.id, i]));
    for (const i in cart) if (!by[i]?.available || !D.active) delete cart[i];
    $('hotel').textContent = D.hotel; document.title = t(D.hotel); $('tag').textContent = D.tagline; $('tbl').textContent = 'टेबल ' + D.table; $('tbl').hidden = false; $('closed').hidden = D.active; $('tools').hidden = !D.items.length; draw();
  }
  const poll = async () => { if (document.hidden) return; let ch = false; for (const o of mine) if (!['served', 'cancelled'].includes(o.status) || !o.lines) try { const r = await api('GET', `/t/${tok}/order/${o.key}`); if (r.status !== o.status || !o.lines) { Object.assign(o, r); ch = true; } } catch (e) {} if (ch) { put(M, mine); drawMine(); } };
  document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.p) { cart[d.p] = Math.min(50, (cart[d.p] || 0) + 1); navigator.vibrate?.(15); } else if (d.m) { if (--cart[d.m] < 1) delete cart[d.m]; } else if ('c' in d) cat = d.c; else return; if (d.p || d.m) key = newKey(); put(K, cart); draw(); if (!count()) $('cart').close(); });
  $('q').oninput = draw; $('vegOnly').onchange = draw; $('open').onclick = () => $('cart').showModal(); $('note').oninput = () => key = newKey();
  $('place').onclick = () => run($('place'), async () => {
    let r; try { r = await api('POST', `/t/${tok}/order`, { key, note: $('note').value, items: Object.entries(cart).map(([id, qty]) => ({ id: +id, qty })) }); } catch (e) { if (e.status === 409 || e.status === 402) await load().catch(() => {}); if (!count()) $('cart').close(); throw e; }
    mine.unshift({ ...r, status: 'new', at: Date.now() }); put(M, mine); cart = {}; put(K, cart); key = newKey(); $('note').value = ''; $('cart').close(); draw(); drawMine(); poll(); scrollTo(0, 0);
    $('dt').textContent = `ऑर्डर #${r.no} भेज दिया`; $('done').showModal(); navigator.vibrate?.([30, 60, 30]);
  });
  load().then(() => { drawMine(); poll(); setInterval(poll, 8000); }).catch(e => { $('hotel').textContent = 'मेन्यू नहीं खुला'; $('tag').textContent = e.message; $('list').innerHTML = ''; $('tools').hidden = true; });
}
