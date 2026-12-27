'use strict';
{
  let D;
  const ask = (t, yes, fn) => { $('askT').textContent = t; $('askY').hidden = !yes; $('askY').textContent = yes; $('askY').onclick = () => run($('askY'), async () => { await fn(); }); if (!$('askD').open) $('askD').showModal(); };
  const act = (u, b) => async () => { await api('POST', '/admin/' + u, b); $('askD').close(); await load(); };
  function draw() {
    const q = $('q').value.trim().toLowerCase();
    $('stat').innerHTML = [[D.hotels.filter(h => h.active).length + ' / ' + D.hotels.length, 'चालू होटल'], [rs(D.income), 'इस महीने की कमाई']].map(x => `<div><div class="big" style="font-size:38px;color:var(--rani)">${x[0]}</div>${x[1]}</div>`).join('');
    $('pending').innerHTML = D.pending.map(p => `<div class="card"><h3>${esc(p.hotel)}</h3><p>${rs(p.amount)}, ${day(p.created_at)} ${clock(p.created_at)}<br>UTR: <b>${esc(p.ref)}</b></p><button class="main full" data-ok="${p.id}">पैसा मिला, चालू करें</button><button class="full red" data-no="${p.id}">पैसा नहीं मिला</button></div>`).join('') || '<p>कोई रिचार्ज बाकी नहीं है।</p>';
    $('hotels').innerHTML = D.hotels.filter(h => (h.name + h.owner + h.phone).toLowerCase().includes(q)).map(h => `<div class="card"><h3>${esc(h.name)}</h3><p>${esc(h.owner)}, <a href="tel:${esc(h.phone)}">${esc(h.phone)}</a><br><b class="${h.active ? '' : 'red'}">${h.active ? day(h.active_until) + ' तक चालू' : 'बंद'}</b><br>30 दिन में ${+h.orders} ऑर्डर</p><button class="full" data-cash="${h.id}">नकद मिला, एक महीना जोड़ें</button><button class="full" data-free="${h.id}">एक महीना मुफ्त दें</button><button class="full" data-pw="${h.id}">पासवर्ड रीसेट करें</button></div>`).join('') || '<p>कोई होटल नहीं मिला।</p>';
  }
  const load = async () => { D = await api('GET', '/admin'); draw(); };
  const name = id => D.hotels.find(h => h.id === +id).name;
  document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.ok) ask('क्या यह UTR आपके बैंक या UPI ऐप में दिख रहा है और पूरी रकम आ गई है?', 'हाँ, चालू करें', act('payments/' + d.ok, { ok: true }));
    else if (d.no) ask('इस रिचार्ज को "पैसा नहीं मिला" मानें?', 'हाँ', act('payments/' + d.no, { ok: false }));
    else if (d.cash) ask(`${name(d.cash)}: नकद लेकर एक महीना जोड़ें?`, 'हाँ, जोड़ें', act(`hotels/${d.cash}/month`, {}));
    else if (d.free) ask(`${name(d.free)}: एक महीना मुफ्त दें?`, 'हाँ, दें', act(`hotels/${d.free}/month`, { free: true }));
    else if (d.pw) ask(`${name(d.pw)}: मालिक का पासवर्ड रीसेट करें?`, 'हाँ, रीसेट करें', async () => { const r = await api('POST', `/admin/hotels/${d.pw}/password`); ask('नया पासवर्ड: ' + r.password + '. मालिक को बता दीजिए।', '', null); });
  });
  $('q').oninput = draw; $('logout').onclick = async () => { await api('POST', '/logout'); location.href = '/login'; };
  run(null, load);
}
