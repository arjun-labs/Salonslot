'use strict';
{
  let D;
  const ask = (t, yes, fn) => { $('askT').textContent = t; $('askY').hidden = !yes; $('askY').textContent = yes; $('askY').onclick = () => run($('askY'), async () => { await fn(); }); if (!$('askD').open) $('askD').showModal(); };
  const act = (u, b) => async () => { await api('POST', '/admin/' + u, b); $('askD').close(); await load(); toast('हो गया'); };
  function draw() {
    const q = $('q').value.trim().toLowerCase(), on = D.hotels.filter(h => h.active).length;
    $('stat').innerHTML = [[on, 'चालू होटल'], [D.hotels.length - on, 'बंद होटल'], [D.pending.length, 'जाँच बाकी'], [rs(D.income), 'इस महीने की कमाई']].map(x => `<div class="card"><div class="big">${x[0]}</div><div class="small">${x[1]}</div></div>`).join('');
    $('pending').innerHTML = D.pending.map(p => `<div class="card hc pend"><h3>${esc(p.hotel)}</h3><p>${rs(p.amount)} · ${day(p.created_at)}, ${clock(p.created_at)}<br>UTR: <b style="font-size:18px;letter-spacing:.5px">${esc(p.ref)}</b></p><p class="small">अपने बैंक या UPI ऐप में यही UTR और पूरी रकम देखकर ही चालू कीजिए।</p><div class="acts"><button class="main" data-ok="${p.id}">पैसा मिला</button><button class="red" data-no="${p.id}">नहीं मिला</button></div></div>`).join('') || '<p class="card small">कोई रिचार्ज बाकी नहीं है।</p>';
    $('hotels').innerHTML = D.hotels.filter(h => (h.name + h.owner + h.phone).toLowerCase().includes(q)).map(h => `<div class="card hc"><div class="row"><h3 class="grow">${esc(h.name)}</h3><span class="pill ${h.active ? 'on' : 'off'}">${h.active ? 'चालू' : 'बंद'}</span></div><p>${esc(h.owner)} · <a href="tel:${esc(h.phone)}">${esc(h.phone)}</a><br><span class="small">${h.active ? day(h.active_until) + ' तक चालू' : h.active_until ? day(h.active_until) + ' को बंद हुआ' : 'अभी तक रिचार्ज नहीं'} · 30 दिन में ${+h.orders} ऑर्डर</span></p><div class="acts"><button class="sm" data-cash="${h.id}">नकद मिला, +1 महीना</button><button class="sm" data-free="${h.id}">मुफ्त +1 महीना</button><button class="sm w" data-pw="${h.id}">${ic('key')}पासवर्ड रीसेट</button></div></div>`).join('') || '<p class="card small">कोई होटल नहीं मिला।</p>';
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
