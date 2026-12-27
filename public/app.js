'use strict';
{
  let me, items = [], tables = [], orders = [], last = '', known = null, edit = null, bell = null;
  const NEXT = { new: ['cooking', 'बनाना शुरू करें'], cooking: ['ready', 'तैयार हो गया'], ready: ['served', 'परोस दिया'] }, ST = { new: 'नया ऑर्डर', cooking: 'बन रहा है', ready: 'तैयार है', served: 'परोस दिया', cancelled: 'रद्द' };
  const owner = () => me.role === 'owner';
  const ask = (t, yes, fn) => { $('askT').textContent = t; $('askY').textContent = yes; $('askY').onclick = () => run($('askY'), async () => { await fn(); $('askD').close(); }); $('askD').showModal(); };
  const chefLink = o => 'https://wa.me/' + (me.hotel.chef_wa ? '91' + me.hotel.chef_wa : '') + '?text=' + encodeURIComponent([`टेबल ${o.table_no} (ऑर्डर ${o.no})`, '', ...o.lines.map(l => `${l.name} × ${l.qty}`), ...(o.note ? ['', 'नोट: ' + o.note] : [])].join('\n'));

  /* ऑर्डर */
  const ring = () => { if (!bell) return; [0, .25, .5].forEach(t => { const o = bell.createOscillator(), g = bell.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.4, bell.currentTime + t); g.gain.exponentialRampToValueAtTime(.01, bell.currentTime + t + .2); o.connect(g).connect(bell.destination); o.start(bell.currentTime + t); o.stop(bell.currentTime + t + .2); }); };
  function drawOrders(d) {
    orders = d.orders; me.hotel.active = d.active; $('expired').hidden = !owner() || d.active;
    const ids = new Set(orders.map(o => o.id)); if (known && orders.some(o => o.status === 'new' && !known.has(o.id))) { ring(); toast('नया ऑर्डर आया है'); } known = ids;
    const s = JSON.stringify(d); if (s === last) return; last = s;
    const live = orders.filter(o => NEXT[o.status]).reverse(), done = orders.filter(o => !NEXT[o.status]);
    $('stat').innerHTML = `<div><div class="big">${live.length}</div>चालू ऑर्डर</div>` + (owner() ? `<div><div class="big">${rs(d.sale)}</div>आज की बिक्री</div>` : '');
    $('orders').innerHTML = [...live, ...done].map(o => `<article class="card o ${NEXT[o.status] ? o.status : 'end'}"><h3>टेबल ${o.table_no}</h3><p>ऑर्डर ${o.no}, ${clock(o.created_at)}</p><b>${ST[o.status]}</b><ul>${o.lines.map(l => `<li><span>${esc(l.name)}</span><b>× ${+l.qty}</b></li>`).join('')}</ul>${o.note ? `<p class="note">नोट: ${esc(o.note)}</p>` : ''}${owner() ? `<b>${rs(o.total)}</b>` : ''}${NEXT[o.status] ? `<button class="main full" data-next="${o.id}">${NEXT[o.status][1]}</button>` : ''}${owner() && ['new', 'cooking'].includes(o.status) ? `<a class="btn wa full" target="_blank" rel="noopener" href="${esc(chefLink(o))}">शेफ को WhatsApp करें</a><button class="full red" data-cancel="${o.id}">ऑर्डर रद्द करें</button>` : ''}</article>`).join('') || '<p>आज अभी कोई ऑर्डर नहीं आया। नया ऑर्डर यहाँ अपने आप दिखेगा।</p>';
    if (d.items) { $('stockBox').hidden = !d.items.length; $('stock').innerHTML = d.items.map(i => `<button data-av="${i.id}" data-to="${!i.available}" ${i.available ? '' : 'style="text-decoration:line-through;opacity:.6"'}>${esc(i.name)}</button>`).join(''); }
  }
  let busy = false; const loadOrders = async () => { if (busy) return; busy = true; try { drawOrders(await api('GET', '/orders')); } catch (e) { if (e.status !== 401) toast(e.message); } finally { busy = false; } };

  /* मेन्यू */
  const drawMenu = () => { $('cats').innerHTML = groups(items).map(g => `<option value="${esc(g[0])}">`).join(''); $('menu').innerHTML = groups(items).map(([c, l]) => `<h3 style="margin-top:22px;font-size:23px">${esc(c)}</h3>${l.map(i => `<div class="dish ${i.available ? '' : 'off'}">${pic(i)}<div><h3>${vegMark(i)}${esc(i.name)}</h3><b>${rs(i.price)}</b></div><div class="row"><button class="toggle" data-av="${i.id}" data-to="${!i.available}" aria-pressed="${i.available}">${i.available ? 'चालू' : 'खत्म'}</button><button data-edit="${i.id}">बदलें</button></div></div>`).join('')}`).join('') || '<div class="card" style="margin-top:18px"><h3>मेन्यू अभी खाली है</h3><p>पूरा मेन्यू जल्दी डालने के लिए "एक साथ जोड़ें" दबाइए और डिश के साथ रेट लिखते जाइए।</p></div>'; };
  const upd = r => { items = items.map(i => i.id === r.id ? r : i); drawMenu(); };
  const openItem = i => { edit = i; $('iT').textContent = i ? 'डिश बदलें' : 'नई डिश'; $('iCat').value = i?.category || items.at(-1)?.category || ''; $('iName').value = i?.name || ''; $('iPrice').value = i?.price || ''; $('iVeg').checked = i ? i.veg : true; $('iPhoto').value = ''; $('iDel').hidden = !i; $('itemD').showModal(); };
  const shrink = async f => { const b = await createImageBitmap(f).catch(() => { throw new Error('यह फोटो नहीं खुली, JPG या PNG चुनिए'); }); const s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 480; c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 480, 480); return c.toDataURL('image/jpeg', .8); };
  $('newItem').onclick = () => openItem(null);
  $('itemF').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => {
    const f = $('iPhoto').files[0], photo = f && await shrink(f), b = { category: $('iCat').value, name: $('iName').value, price: +$('iPrice').value, veg: $('iVeg').checked };
    let r = edit ? await api('PUT', '/menu/' + edit.id, b) : (await api('POST', '/menu', b))[0]; if (!edit) items.push(r); edit = r; $('iDel').hidden = false; upd(r);
    if (photo) upd(await api('PUT', `/menu/${r.id}/photo`, { photo })); $('itemD').close(); toast('डिश सेव हो गई');
  }); };
  $('iDel').onclick = () => { const i = edit; $('itemD').close(); ask(`"${i.name}" को मेन्यू से हटाएँ?`, 'हाँ, हटाएँ', async () => { await api('DELETE', '/menu/' + i.id); items = items.filter(x => x.id !== i.id); drawMenu(); }); };
  const parse = () => { let cat = 'मेन्यू'; const out = [], t = $('bText').value.replace(/[०-९]/g, d => d.charCodeAt() - 0x966); for (const l of t.split('\n').map(x => x.trim()).filter(Boolean)) { const m = l.match(/^(.+?)[\s\-–:,=₹.]+(\d{1,6})\s*(?:\/-|₹|रु\.?|रुपये)?$/); m ? out.push({ category: cat, name: m[1].trim(), price: +m[2] }) : cat = l.replace(/:$/, '').slice(0, 40); } return out; };
  $('bulk').onclick = () => $('bulkD').showModal();
  $('bText').oninput = () => { const p = parse(); $('bSave').disabled = !p.length; $('bInfo').textContent = p.length ? `${p.length} डिश मिलीं। आखिरी: ${p.at(-1).name}, ${rs(p.at(-1).price)} (${p.at(-1).category})` : ''; };
  $('bSave').onclick = () => run($('bSave'), async () => { const r = await api('POST', '/menu', { items: parse() }); items.push(...r); drawMenu(); $('bText').value = ''; $('bInfo').textContent = ''; $('bulkD').close(); toast(r.length + ' डिश जुड़ गईं'); });

  /* QR */
  const drawTables = () => { if (!$('count').value) $('count').value = tables.length || ''; $('printAll').disabled = !tables.length; $('cards').innerHTML = tables.map(t => `<div class="card qr"><h3 style="margin-bottom:8px">टेबल ${t.no}</h3><img src="${t.qr}" alt="टेबल ${t.no} का QR"><button data-print="${t.id}">प्रिंट</button><a class="btn" download="table-${t.no}-QR.png" href="${t.qr}">डाउनलोड</a><a class="btn" target="_blank" rel="noopener" href="${esc(t.url)}">खोलकर देखें</a><button data-newqr="${t.id}">QR बदलें</button></div>`).join(''); };
  const print = async l => { $('paper').innerHTML = l.map(t => `<div class="pc"><h1>${esc(me.hotel.name)}</h1><p>स्कैन करें और ऑर्डर दें</p><img class="q" src="${t.qr}" alt=""><b class="big">टेबल ${t.no}</b><img class="art" src="/thali.svg" alt=""></div>`).join(''); await Promise.all([...$('paper').querySelectorAll('img')].map(i => i.decode().catch(() => {}))); window.print(); };
  $('tform').onsubmit = e => { e.preventDefault(); const n = +$('count').value, go = async () => { tables = await api('PUT', '/tables', { count: n }); drawTables(); toast(n + ' टेबल के QR तैयार हैं'); }; n < tables.length ? ask(`टेबल ${n + 1} से ${tables.length} के QR बंद हो जाएँगे। आगे बढ़ें?`, 'हाँ', go) : run(e.submitter, go); };
  $('printAll').onclick = () => print(tables);

  /* रिचार्ज */
  const PS = { pending: 'जाँच चल रही है', paid: 'सफल', rejected: 'नहीं मिला' };
  const loadPay = async () => {
    const r = await api('GET', '/recharge'), h = me.hotel;
    $('pay').innerHTML = `<div class="card" style="margin-top:14px"><h3 style="font-size:26px">${h.active ? day(h.active_until) + ' तक चालू है' : 'अभी बंद है'}</h3><p>${rs(r.price)} में एक महीना। बचे हुए दिन नए महीने में जुड़ जाते हैं।</p>${r.razorpay ? `<button class="main full" id="rz">${rs(r.price)} का रिचार्ज करें</button>` : ''}</div>` +
      (r.upi ? `<div class="card" style="margin-top:14px"><h3>UPI से ${rs(r.price)} भेजिए</h3><p>${r.upi_fixed ? "" : `स्कैन करने के बाद रकम में <b>${+r.price}</b> खुद लिखिए।`}</p><img src="${r.qr}" alt="UPI QR" style="width:210px;display:block;margin:10px 0;border-radius:12px"><p style="overflow-wrap:anywhere">UPI ID: <b>${esc(r.upi_id)}</b></p><button class="gold full" id="copyUpi">UPI ID कॉपी करें</button>${r.upi_fixed ? `<a class="btn full" href="${esc(r.upi)}">इसी फोन से ${rs(r.price)} भेजें</a>` : `<p class="small" style="margin-top:6px">इसी फोन से भेजना हो तो ID कॉपी करके GPay या PhonePe में डालिए।</p>`}<form id="utrF"><label>पैसे भेजने के बाद 12 अंकों का UTR नंबर डालिए<input id="utr" inputmode="numeric" required maxlength="20"></label><button class="main full">जाँच के लिए भेजें</button></form></div>` : '') +
      (!r.upi && !r.razorpay ? `<p style="margin-top:14px">ऑनलाइन रिचार्ज अभी चालू नहीं है।${r.support ? ' रिचार्ज के लिए फोन कीजिए: ' + esc(r.support) : ''}</p>` : r.support ? `<p style="margin-top:14px">मदद चाहिए? फोन कीजिए: <a href="tel:${esc(r.support)}">${esc(r.support)}</a></p>` : '') +
      (r.history.length ? `<h3 style="margin:24px 0 6px">पिछले रिचार्ज</h3>${r.history.map(p => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><span class="grow">${day(p.created_at)}</span><b>${p.amount ? rs(p.amount) : 'मुफ्त'}</b><span>${PS[p.status]}</span></div>`).join('')}` : '');
    if ($('copyUpi')) $('copyUpi').onclick = () => navigator.clipboard.writeText(r.upi_id).then(() => toast('UPI ID कॉपी हो गई'), () => toast('कॉपी नहीं हुई, ID खुद लिखिए'));
    if ($('utrF')) $('utrF').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('POST', '/recharge/upi', { utr: $('utr').value }); await loadPay(); toast('मिल गया। पैसे की पुष्टि होते ही ऐप चालू हो जाएगा।'); }); };
    if ($('rz')) $('rz').onclick = () => run($('rz'), async () => {
      if (!window.Razorpay) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('पेमेंट पेज नहीं खुला। इंटरनेट देखिए।')); document.head.append(s); });
      const o = await api('POST', '/recharge/razorpay');
      new window.Razorpay({ key: o.key, order_id: o.order_id, amount: o.amount, currency: 'INR', name: o.name, description: 'एक महीने का रिचार्ज', prefill: { contact: '+91' + o.phone }, theme: { color: '#a3124f' }, handler: p => run(null, async () => { await api('POST', '/recharge/razorpay/verify', p); await loadMe(); await loadPay(); toast('रिचार्ज हो गया, ऐप चालू है'); }) }).open();
    });
  };

  /* सेटिंग */
  const loadChefs = async () => { const l = await api('GET', '/chefs'); $('chefs').innerHTML = l.map(c => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><span class="grow"><b>${esc(c.name)}</b><br>${esc(c.phone)}</span><button class="red" data-chef="${c.id}" data-name="${esc(c.name)}">हटाएँ</button></div>`).join(''); };
  $('chefForm').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('POST', '/chefs', { name: $('cName').value, phone: $('cPhone').value, password: $('cPass').value }); e.target.reset(); await loadChefs(); toast('रसोइया का लॉगिन बन गया'); }); };
  $('hotelForm').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('PUT', '/hotel', { name: $('hName').value, tagline: $('hTag').value, chef_wa: $('hWa').value }); await loadMe(); last = ''; loadOrders(); toast('सेव हो गया'); }); };
  $('pwBtn').onclick = () => $('pwD').showModal();
  $('pwF').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('POST', '/password', { old: $('pOld').value, password: $('pNew').value }); e.target.reset(); $('pwD').close(); toast('पासवर्ड बदल गया'); }); };
  $('logout').onclick = () => run($('logout'), async () => { await api('POST', '/logout'); location.href = '/login'; });
  $('bell').onclick = async () => { bell = bell || new AudioContext(); await bell.resume(); ring(); $('bell').textContent = 'घंटी चालू है'; };

  const LOAD = { menu: async () => { items = await api('GET', '/menu'); drawMenu(); }, qr: async () => { tables = await api('GET', '/tables'); drawTables(); }, pay: async () => { await loadMe(); await loadPay(); }, set: async () => { $('hName').value = me.hotel.name; $('hTag').value = me.hotel.tagline; $('hWa').value = me.hotel.chef_wa; await loadChefs(); }, orders: loadOrders };
  const show = t => { for (const s of ['orders', 'menu', 'qr', 'pay', 'set']) $('s-' + s).hidden = s !== t; $('s-me').hidden = owner() && t !== 'set'; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t)); scrollTo(0, 0); run(null, LOAD[t]); };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
    if (d.tab) show(d.tab);
    else if (d.next) run(b, async () => { const o = orders.find(x => x.id === +d.next); try { await api('PUT', '/orders/' + o.id, { status: NEXT[o.status][0] }); } finally { busy = false; await loadOrders(); } });
    else if (d.cancel) ask('यह ऑर्डर रद्द करें?', 'हाँ, रद्द करें', async () => { await api('PUT', '/orders/' + d.cancel, { status: 'cancelled' }); await loadOrders(); });
    else if (d.av) run(b, async () => { const r = await api('PUT', `/menu/${d.av}/available`, { available: d.to === 'true' }); owner() ? upd(r) : await loadOrders(); });
    else if (d.edit) openItem(items.find(i => i.id === +d.edit));
    else if (d.print) print(tables.filter(t => t.id === +d.print));
    else if (d.newqr) { const t = tables.find(x => x.id === +d.newqr); ask(`टेबल ${t.no} का पुराना छपा QR काम करना बंद कर देगा और नया छापना होगा। QR बदलें?`, 'हाँ, बदलें', async () => { tables = await api('POST', `/tables/${t.id}/new-qr`); drawTables(); }); }
    else if (d.chef) ask(`${d.name} का लॉगिन हटाएँ?`, 'हाँ, हटाएँ', async () => { await api('DELETE', '/chefs/' + d.chef); await loadChefs(); });
  });
  const loadMe = async () => { me = await api('GET', '/me'); if (me.role === 'admin') { location.href = '/admin'; return new Promise(() => {}); } $('hotelName').textContent = me.hotel.name; $('expired').hidden = !owner() || me.hotel.active; $('tabs').hidden = !owner(); };
  loadMe().then(() => { show('orders'); setInterval(loadOrders, 4000); }).catch(e => { if (e.status !== 401) toast(e.message); });
}
