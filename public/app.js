'use strict';
{
  let me, L = null, items = [], tables = [], orders = [], last = '', known = null, edit = null, bell = null, of = 'live', tab = 'orders';
  const NEXT = { new: ['cooking', 'बनाना शुरू करें'], cooking: ['ready', 'तैयार हो गया'], ready: ['served', 'परोस दिया'] }, ST = { new: 'नया ऑर्डर', cooking: 'बन रहा है', ready: 'तैयार है', served: 'परोस दिया', cancelled: 'रद्द' };
  const owner = () => me.role === 'owner';
  const ask = (t, yes, fn) => { $('askT').textContent = t; $('askY').textContent = yes; $('askY').onclick = () => run($('askY'), async () => { await fn(); $('askD').close(); }); $('askD').showModal(); };
  const chefLink = o => 'https://wa.me/' + (me.hotel.chef_wa ? '91' + me.hotel.chef_wa : '') + '?text=' + encodeURIComponent([LANG === 'en' ? `*Table ${o.table_no}* (Order ${o.no})` : `*टेबल ${o.table_no}* (ऑर्डर ${o.no})`, '', ...o.lines.map(l => `${l.name} × ${l.qty}`), ...(o.note ? ['', t('नोट:') + ' ' + o.note] : [])].join('\n'));
  const demoStop = () => me.hotel?.demo && (toast('डेमो में यह बंद है। अपना होटल जोड़कर आज़माइए।'), true);

  /* ऑर्डर */
  const ring = () => { if (!bell) return; [0, .25, .5].forEach(t => { const o = bell.createOscillator(), g = bell.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.4, bell.currentTime + t); g.gain.exponentialRampToValueAtTime(.01, bell.currentTime + t + .2); o.connect(g).connect(bell.destination); o.start(bell.currentTime + t); o.stop(bell.currentTime + t + .2); }); navigator.vibrate?.([200, 100, 200]); };
  const OF = [['live', 'चालू'], ['new', 'नए'], ['cooking', 'बन रहे'], ['ready', 'तैयार'], ['done', 'पूरे'], ['all', 'सब']];
  const pass = o => of === 'all' || (of === 'live' ? !!NEXT[o.status] : of === 'done' ? !NEXT[o.status] : o.status === of);
  function drawOrders(d, force) {
    L = d; orders = d.orders; me.hotel.active = d.active; $('expired').hidden = !owner() || d.active;
    const ids = new Set(orders.map(o => o.id)); if (known && orders.some(o => o.status === 'new' && !known.has(o.id))) { ring(); toast('नया ऑर्डर आया है'); } known = ids;
    const fresh = orders.filter(o => o.status === 'new').length; $('newDot').hidden = !fresh; $('newDot').textContent = fresh;
    const s = JSON.stringify(d) + of; if (s === last && !force) { document.querySelectorAll('[data-ago]').forEach(e => e.textContent = ago(e.dataset.ago)); return; } last = s;
    const live = orders.filter(o => NEXT[o.status]);
    $('stat').innerHTML = `<div class="card"><div class="big">${live.length}</div><div>चालू ऑर्डर</div></div><div class="card"><div class="big">${orders.filter(o => o.status !== 'cancelled').length}</div><div>आज के ऑर्डर</div></div>` + (owner() ? `<div class="card"><div class="big">${rs(d.sale)}</div><div>आज की बिक्री</div></div>` : '');
    $('ofilter').innerHTML = OF.map(([k, t]) => `<button data-of="${k}" aria-pressed="${k === of}">${t}${k === 'new' && fresh ? ' (' + fresh + ')' : ''}</button>`).join('');
    const list = [...orders.filter(o => NEXT[o.status]).reverse(), ...orders.filter(o => !NEXT[o.status])].filter(pass);
    $('orders').innerHTML = list.map(o => { const cls = NEXT[o.status] ? o.status : 'end'; return `<article class="card o ${cls}"><div class="top"><div><h3>टेबल ${o.table_no}</h3><div class="meta">${ic('clock')}ऑर्डर #${o.no} · ${clock(o.created_at)} · <span data-ago="${esc(o.created_at)}">${ago(o.created_at)}</span></div></div><span class="pill ${cls}">${ST[o.status]}</span></div><ul>${o.lines.map(l => `<li><span>${esc(l.name)}</span><b>× ${+l.qty}</b></li>`).join('')}</ul>${o.note ? `<p class="note">नोट: ${esc(o.note)}</p>` : ''}${owner() ? `<div class="row"><b class="grow" style="font-size:18px">${rs(o.total)}</b><button class="sm" data-bill="${o.id}">${ic('print')}बिल</button></div>` : ''}<div class="acts">${NEXT[o.status] ? `<button class="main full" data-next="${o.id}">${NEXT[o.status][1]}</button>` : ''}${owner() && ['new', 'cooking'].includes(o.status) ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${esc(chefLink(o))}">${ic('wa')}शेफ को भेजें</a><button class="sm red" data-cancel="${o.id}">रद्द करें</button>` : ''}</div></article>`; }).join('') ||
      `<div class="empty" style="grid-column:1/-1"><img src="/thali.svg" alt=""><h3>${of === 'live' ? 'अभी कोई चालू ऑर्डर नहीं' : 'यहाँ कोई ऑर्डर नहीं'}</h3><p>मेहमान QR से ऑर्डर देगा तो यहाँ अपने आप दिखेगा और घंटी बजेगी।</p></div>`;
    if (d.items) { $('stockBox').hidden = !d.items.length; $('stock').innerHTML = d.items.map(i => `<button data-av="${i.id}" data-to="${!i.available}" class="${i.available ? '' : 'gone'}">${esc(i.name)}</button>`).join(''); }
  }
  let busy = false; const loadOrders = async () => { if (busy) return; busy = true; try { drawOrders(await api('GET', '/orders')); } catch (e) { if (e.status !== 401) toast(e.message); } finally { busy = false; } };
  const bill = o => { $('paper').innerHTML = `<div class="bill"><h1>${esc(me.hotel.name)}</h1><p>${esc(me.hotel.tagline)}</p><p>टेबल ${o.table_no} · ऑर्डर #${o.no}<br>${day(o.created_at)}, ${clock(o.created_at)}</p><table>${o.lines.map(l => `<tr><td>${esc(l.name)} × ${+l.qty}</td><td>${rs(l.price * l.qty)}</td></tr>`).join('')}<tr class="t"><td>कुल</td><td>${rs(o.total)}</td></tr></table><p>धन्यवाद, फिर पधारें!</p></div>`; window.print(); };

  /* मेन्यू */
  const drawMenu = () => {
    const q = $('mq').value.trim().toLowerCase(), g = groups(items);
    $('cats').innerHTML = g.map(x => `<option value="${esc(x[0])}">`).join('');
    $('menu').innerHTML = g.map(([c, l]) => { l = l.filter(i => i.name.toLowerCase().includes(q)); return l.length ? `<h3 class="cat">${esc(c)} <span class="small">(${l.length})</span></h3>${l.map(i => `<div class="dish ${i.available ? '' : 'off'}">${pic(i)}<div><h3>${vegMark(i)}${esc(i.name)}</h3><div class="pr">${rs(i.price)}</div></div><div class="acts"><button class="toggle sm" data-av="${i.id}" data-to="${!i.available}" aria-pressed="${i.available}">${i.available ? 'चालू' : 'खत्म'}</button><button class="sm" data-edit="${i.id}">${ic('edit')}बदलें</button></div></div>`).join('')}` : ''; }).join('') ||
      (items.length ? '<p class="empty">यह डिश नहीं मिली।</p>' : `<div class="empty"><img src="/thali.svg" alt=""><h3>मेन्यू अभी खाली है</h3><p>पूरा मेन्यू जल्दी डालने के लिए "एक साथ जोड़ें" दबाइए और डिश के साथ रेट लिखते जाइए।</p></div>`);
  };
  const upd = r => { items = items.map(i => i.id === r.id ? r : i); drawMenu(); };
  const openItem = i => { edit = i; $('iT').textContent = i ? 'डिश बदलें' : 'नई डिश'; $('iCat').value = i?.category || items.at(-1)?.category || ''; $('iName').value = i?.name || ''; $('iPrice').value = i?.price || ''; $('iVeg').checked = i ? i.veg : true; $('iPhoto').value = ''; $('iDel').hidden = !i; $('itemD').showModal(); };
  const shrink = async f => { const b = await createImageBitmap(f).catch(() => { throw new Error('यह फोटो नहीं खुली, JPG या PNG चुनिए'); }); const s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 480; c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 480, 480); return c.toDataURL('image/jpeg', .8); };
  $('newItem').onclick = () => openItem(null); $('mq').oninput = drawMenu;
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
  const drawTables = () => { if (!$('count').value) $('count').value = tables.length || ''; $('printAll').disabled = !tables.length;
    $('cards').innerHTML = tables.map(t => `<div class="card qr"><span class="n">टेबल ${t.no}</span><img src="${t.qr}" alt="टेबल ${t.no} का QR"><div class="acts"><button data-print="${t.id}">${ic('print')}प्रिंट</button><a class="btn" download="table-${t.no}-QR.png" href="${t.qr}">${ic('down')}सेव</a><a class="btn" target="_blank" rel="noopener" href="${esc(t.url)}">${ic('eye')}देखें</a><button data-newqr="${t.id}">नया QR</button></div></div>`).join('') ||
      '<div class="empty"><h3>अभी कोई QR नहीं बना</h3><p>ऊपर टेबल की गिनती लिखकर "QR बनाएँ" दबाइए।</p></div>'; };
  const print = async l => { $('paper').innerHTML = l.map(t => `<div class="pc" data-noi18n><h1>${esc(me.hotel.name)}</h1><p>स्कैन करें और ऑर्डर दें<br>Scan to order</p><img class="q" src="${t.qr}" alt=""><b class="big">टेबल ${t.no} · Table ${t.no}</b><img class="art" src="/thali.svg" alt=""></div>`).join(''); await Promise.all([...$('paper').querySelectorAll('img')].map(i => i.decode().catch(() => {}))); window.print(); };
  $('tform').onsubmit = e => { e.preventDefault(); if (demoStop()) return; const n = +$('count').value, go = async () => { tables = await api('PUT', '/tables', { count: n }); drawTables(); toast(n + ' टेबल के QR तैयार हैं'); }; n < tables.length ? ask(`टेबल ${n + 1} से ${tables.length} के QR बंद हो जाएँगे। आगे बढ़ें?`, 'हाँ', go) : run(e.submitter, go); };
  $('printAll').onclick = () => print(tables);

  /* रिचार्ज */
  const PS = { pending: ['जाँच चल रही है', 'new'], paid: ['सफल', 'on'], rejected: ['पैसा नहीं मिला', 'off'] };
  const loadPay = async () => {
    const r = await api('GET', '/recharge'), h = me.hotel, left = h.active ? Math.ceil((new Date(h.active_until) - Date.now()) / 864e5) : 0;
    $('pay').innerHTML = `<div class="plan"><span class="pill">${h.demo ? 'डेमो' : h.active ? 'चालू है' : 'बंद है'}</span><div class="big" style="margin-top:8px">${h.demo ? 'हमेशा चालू' : h.active ? left + ' दिन बाकी' : 'रिचार्ज कीजिए'}</div><p>${h.demo ? 'असली होटल में यहाँ बचे हुए दिन दिखते हैं।' : h.active ? day(h.active_until) + ' तक मेहमान QR से ऑर्डर दे सकते हैं।' : 'रिचार्ज के बाद मेहमान QR से ऑर्डर दे पाएँगे। मेन्यू दिखता रहता है।'}</p><p style="margin-top:10px;font-size:18px"><b>${rs(r.price)}</b> में एक महीना। बचे हुए दिन नए महीने में जुड़ जाते हैं।</p>${r.razorpay ? `<button class="gold full" id="rz">${rs(r.price)} का रिचार्ज करें</button>` : ''}</div>` +
      (r.upi ? `<div class="card" style="margin-top:14px"><h3>UPI से ${rs(r.price)} भेजिए</h3><ol class="small" style="padding-left:20px;margin:6px 0"><li>नीचे का QR GPay, PhonePe या Paytm से स्कैन कीजिए${r.upi_fixed ? '' : ` और रकम में <b>${+r.price}</b> लिखिए`}।</li><li>पैसे भेजने के बाद 12 अंकों का UTR नंबर नीचे डालिए।</li><li>पैसा मिलते ही ऐप चालू हो जाएगा।</li></ol><img src="${r.qr}" alt="UPI QR" style="width:220px;display:block;margin:12px auto;border-radius:14px"><p style="overflow-wrap:anywhere;text-align:center">UPI ID: <b>${esc(r.upi_id)}</b></p><button class="gold full" id="copyUpi">UPI ID कॉपी करें</button>${r.upi_fixed ? `<a class="btn full" href="${esc(r.upi)}">इसी फोन से ${rs(r.price)} भेजें</a>` : ''}<form id="utrF"><label>UTR नंबर (12 अंक)<input id="utr" inputmode="numeric" required maxlength="20" placeholder="जैसे: 401234567890"></label><button class="main full">जाँच के लिए भेजें</button></form></div>` : '') +
      (r.demo ? `<p class="card" style="margin-top:14px">असली होटल में यहाँ रिचार्ज का UPI QR दिखता है। पैसे भेजकर UTR नंबर डालिए, पैसा पहुँचते ही ऐप एक महीने के लिए चालू हो जाता है।</p>` : !r.upi && !r.razorpay ? `<p class="card" style="margin-top:14px">ऑनलाइन रिचार्ज अभी चालू नहीं है।${r.support ? ' रिचार्ज के लिए फोन कीजिए: ' + esc(r.support) : ''}</p>` : r.support ? `<p style="margin-top:14px;text-align:center">मदद चाहिए? फोन कीजिए: <a href="tel:${esc(r.support)}"><b>${esc(r.support)}</b></a></p>` : '') +
      (r.history.length ? `<div class="card" style="margin-top:14px"><h3>पिछले रिचार्ज</h3>${r.history.map(p => `<div class="hist"><span class="grow">${day(p.created_at)}</span><b>${p.amount ? rs(p.amount) : 'मुफ्त'}</b><span class="pill ${PS[p.status][1]}">${PS[p.status][0]}</span></div>`).join('')}</div>` : '');
    if ($('copyUpi')) $('copyUpi').onclick = () => navigator.clipboard.writeText(r.upi_id).then(() => toast('UPI ID कॉपी हो गई'), () => toast('कॉपी नहीं हुई, ID खुद लिखिए'));
    if ($('utrF')) $('utrF').onsubmit = e => { e.preventDefault(); if (demoStop()) return; run(e.submitter, async () => { await api('POST', '/recharge/upi', { utr: $('utr').value }); await loadPay(); toast('मिल गया। पैसे की पुष्टि होते ही ऐप चालू हो जाएगा।'); }); };
    if ($('rz')) $('rz').onclick = () => { if (demoStop()) return; run($('rz'), async () => {
      if (!window.Razorpay) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('पेमेंट पेज नहीं खुला। इंटरनेट देखिए।')); document.head.append(s); });
      const o = await api('POST', '/recharge/razorpay');
      new window.Razorpay({ key: o.key, order_id: o.order_id, amount: o.amount, currency: 'INR', name: o.name, description: 'एक महीने का रिचार्ज', prefill: { contact: '+91' + o.phone }, theme: { color: '#a3124f' }, handler: p => run(null, async () => { await api('POST', '/recharge/razorpay/verify', p); await loadMe(); await loadPay(); toast('रिचार्ज हो गया, ऐप चालू है'); }) }).open();
    }); };
  };

  /* सेटिंग */
  const loadChefs = async () => { const l = await api('GET', '/chefs'); $('chefs').innerHTML = l.map(c => `<div class="li"><div class="av">${esc(c.name.slice(0, 1))}</div><span class="grow"><b>${esc(c.name)}</b><br><span class="small">${esc(c.phone)}</span></span><button class="sm red" data-chef="${c.id}" data-name="${esc(c.name)}">हटाएँ</button></div>`).join('') || '<p class="small" style="margin-top:8px">अभी कोई रसोइया लॉगिन नहीं है।</p>'; };
  $('chefForm').onsubmit = e => { e.preventDefault(); if (demoStop()) return; run(e.submitter, async () => { await api('POST', '/chefs', { name: $('cName').value, phone: $('cPhone').value, password: $('cPass').value }); e.target.reset(); await loadChefs(); toast('रसोइया का लॉगिन बन गया'); }); };
  $('hotelForm').onsubmit = e => { e.preventDefault(); if (demoStop()) return; run(e.submitter, async () => { await api('PUT', '/hotel', { name: $('hName').value, tagline: $('hTag').value, chef_wa: $('hWa').value }); await loadMe(); last = ''; loadOrders(); toast('सेव हो गया'); }); };
  $('pwBtn').onclick = () => demoStop() || $('pwD').showModal();
  $('pwF').onsubmit = e => { e.preventDefault(); run(e.submitter, async () => { await api('POST', '/password', { old: $('pOld').value, password: $('pNew').value }); e.target.reset(); $('pwD').close(); toast('पासवर्ड बदल गया'); }); };
  const out = b => run(b, async () => { await api('POST', '/logout'); location.href = '/login'; });
  $('logout').onclick = () => out($('logout')); $('chefOut').onclick = () => out($('chefOut'));
  $('bell').onclick = async () => { bell = bell || new AudioContext(); await bell.resume(); ring(); $('bell').style.background = 'var(--gold)'; $('bell').style.color = 'var(--ink)'; toast('घंटी चालू है। नया ऑर्डर आने पर बजेगी।'); };

  const LOAD = { menu: async () => { items = await api('GET', '/menu'); drawMenu(); }, qr: async () => { tables = await api('GET', '/tables'); drawTables(); }, pay: async () => { await loadMe(); await loadPay(); }, set: async () => { $('hName').value = me.hotel.name; $('hTag').value = me.hotel.tagline; $('hWa').value = me.hotel.chef_wa; await loadChefs(); }, orders: loadOrders };
  const SKEL = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  const show = t => { tab = t; for (const s of ['orders', 'menu', 'qr', 'pay', 'set']) $('s-' + s).hidden = s !== t; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t)); if (history.replaceState) history.replaceState(null, '', '#' + t); scrollTo(0, 0);
    if (t === 'menu' && !items.length) $('menu').innerHTML = SKEL; if (t === 'pay') $('pay').innerHTML = SKEL; run(null, LOAD[t]); };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
    if (d.tab) show(d.tab);
    else if (d.of) { of = d.of; if (L) drawOrders(L, true); }
    else if (d.next) run(b, async () => { const o = orders.find(x => x.id === +d.next); try { await api('PUT', '/orders/' + o.id, { status: NEXT[o.status][0] }); } finally { busy = false; last = ''; await loadOrders(); } });
    else if (d.cancel) ask('यह ऑर्डर रद्द करें?', 'हाँ, रद्द करें', async () => { await api('PUT', '/orders/' + d.cancel, { status: 'cancelled' }); last = ''; await loadOrders(); });
    else if (d.bill) bill(orders.find(o => o.id === +d.bill));
    else if (d.av) run(b, async () => { const r = await api('PUT', `/menu/${d.av}/available`, { available: d.to === 'true' }); owner() && tab === 'menu' ? upd(r) : (last = '', await loadOrders()); });
    else if (d.edit) openItem(items.find(i => i.id === +d.edit));
    else if (d.print) print(tables.filter(t => t.id === +d.print));
    else if (d.newqr) { if (demoStop()) return; const t = tables.find(x => x.id === +d.newqr); ask(`टेबल ${t.no} का पुराना छपा QR काम करना बंद कर देगा और नया छापना होगा। QR बदलें?`, 'हाँ, बदलें', async () => { tables = await api('POST', `/tables/${t.id}/new-qr`); drawTables(); }); }
    else if (d.chef) { if (demoStop()) return; ask(`${d.name} का लॉगिन हटाएँ?`, 'हाँ, हटाएँ', async () => { await api('DELETE', '/chefs/' + d.chef); await loadChefs(); }); }
  });
  const loadMe = async () => { me = await api('GET', '/me'); if (me.role === 'admin') { location.href = '/admin'; return new Promise(() => {}); }
    const h = me.hotel; $('hotelName').textContent = h.name; $('hotelSub').textContent = h.demo ? 'डेमो होटल · ' + (owner() ? 'मालिक' : 'रसोइया') : owner() ? (h.active ? `${day(h.active_until)} तक चालू` : 'रिचार्ज बाकी है') : 'रसोई: ' + me.name;
    $('expired').hidden = !owner() || h.active; $('tabs').hidden = !owner(); $('chefOut').hidden = owner(); $('demoBar').hidden = !h.demo; $('meName').textContent = me.name; $('meAv').textContent = t(me.name).slice(0, 1); };
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (me && owner() && LOAD[h] && h !== tab) show(h); });
  loadMe().then(() => { $('boot').hidden = true; const h = location.hash.slice(1); show(owner() && LOAD[h] ? h : 'orders'); setInterval(() => { if (tab === 'orders' || !owner()) loadOrders(); else api('GET', '/orders').then(d => drawOrders(d)).catch(() => {}); }, 4000); }).catch(e => { if (e.status !== 401) { $('boot').hidden = true; toast(e.message); } });
}
