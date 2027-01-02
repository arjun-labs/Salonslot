'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const fail = (status, message) => Object.assign(new Error(message), { status });
const digits = s => String(s ?? '').replace(/\D/g, '');
const phoneOf = s => {
  let d = digits(s);
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d)) throw fail(400, 'सही 10 अंकों का मोबाइल नंबर डालिए');
  return d;
};
const text = (s, max, label) => {
  s = String(s ?? '').trim();
  if (label && !s) throw fail(400, label + ' खाली है');
  if (s.length > max) throw fail(400, (label || 'यह') + ' बहुत लंबा है');
  return s;
};
const int = (v, lo, hi, message) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) throw fail(400, message);
  return n;
};
const passOf = p => {
  p = String(p ?? '');
  if (p.length < 6 || p.length > 100) throw fail(400, 'पासवर्ड कम से कम 6 अक्षर का रखिए');
  return p;
};
const scrypt = (p, salt) => new Promise((ok, no) => crypto.scrypt(p, salt, 32, (e, k) => (e ? no(e) : ok(k))));
const hashPass = async p => {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(p, salt)).toString('hex');
};
const checkPass = async (p, stored) => {
  const [salt, key] = stored.split(':');
  return crypto.timingSafeEqual(await scrypt(String(p), Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'));
};
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const sameHex = (a, b) => {
  a = Buffer.from(String(a ?? '')); b = Buffer.from(String(b ?? ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const TODAY = "(date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')";

/* db: { query(sql, params) -> {rows}, tx(fn) } */
function createApp(db, env = {}) {
  const PRICE = int(env.PLAN_PRICE || 200, 1, 100000, 'PLAN_PRICE गलत है');
  const TRIAL = int(env.TRIAL_DAYS || 0, 0, 365, 'TRIAL_DAYS गलत है');
  const APP = env.APP_NAME || 'Thali QR';
  const RZP = env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
    ? { id: env.RAZORPAY_KEY_ID, secret: env.RAZORPAY_KEY_SECRET, hook: env.RAZORPAY_WEBHOOK_SECRET, api: env.RAZORPAY_API || 'https://api.razorpay.com/v1' } : null;
  const one = async (sql, p, d = db) => (await d.query(sql, p)).rows[0];
  const all = async (sql, p, d = db) => (await d.query(sql, p)).rows;
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  /* एक ही सर्वर के लिए साधारण सीमा: गलत पासवर्ड और फर्जी ऑर्डर की बाढ़ रोकने को */
  const hits = new Map();
  const limit = (key, max, ms) => {
    const now = Date.now(), h = (hits.get(key) || []).filter(t => t > now - ms);
    if (h.length >= max) throw fail(429, 'बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कीजिए।');
    h.push(now); hits.set(key, h);
    if (hits.size > 20000) hits.clear();
  };

  app.use((q, s, next) => {
    s.set({
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://*.razorpay.com; frame-src https://*.razorpay.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self' https://*.razorpay.com"
    });
    next();
  });

  const settle = (where, params) => db.tx(async t => {
    const p = await one(`UPDATE payments SET status='paid',paid_at=now() WHERE ${where} AND status<>'paid' RETURNING hotel_id`, params, t);
    if (p) await t.query("UPDATE hotels SET active_until=greatest(now(),coalesce(active_until,now()))+interval '1 month' WHERE id=$1", [p.hotel_id]);
    return !!p;
  });

  /* Razorpay webhook को असली raw body चाहिए, इसलिए JSON parser से पहले */
  app.post('/api/razorpay/webhook', express.raw({ type: '*/*', limit: '200kb' }), async (q, s) => {
    if (!RZP?.hook) throw fail(404, 'बंद है');
    const sig = crypto.createHmac('sha256', RZP.hook).update(q.body).digest('hex');
    if (!sameHex(sig, q.get('x-razorpay-signature'))) throw fail(400, 'signature');
    const e = JSON.parse(q.body.toString('utf8'));
    const pay = e.payload?.payment?.entity;
    if ((e.event === 'payment.captured' || e.event === 'order.paid') && pay?.order_id) await settle("ref=$1 AND method='razorpay' AND amount*100=$2", [pay.order_id, pay.amount]);
    s.json({ ok: true });
  });

  app.use('/api', (q, s, next) => {
    s.set('Cache-Control', 'no-store');
    if (q.method === 'GET') return next();
    /* दूसरी वेबसाइट से फर्जी request रोकना */
    const o = q.get('origin');
    if (o && o.replace(/^https?:\/\//, '') !== q.get('host')) throw fail(403, 'यह request मान्य नहीं');
    if (!q.is('json')) throw fail(415, 'JSON चाहिए');
    next();
  }, express.json({ limit: '700kb' }));

  const cookie = q => /(?:^|;\s*)sid=([\w-]+)/.exec(q.get('cookie') || '')?.[1];
  const login = async (q, s, userId) => {
    const sid = crypto.randomBytes(32).toString('base64url');
    await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '60 days')", [sha(sid), userId]);
    await db.query('DELETE FROM sessions WHERE expires<now()');
    s.cookie('sid', sid, { httpOnly: true, sameSite: 'lax', secure: q.secure, maxAge: 60 * 864e5 });
  };
  const need = (...roles) => async (q, s, next) => {
    const sid = cookie(q);
    const u = sid && await one('SELECT u.id,u.role,u.name,u.phone,u.hotel_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=$1 AND s.expires>now()', [sha(sid)]);
    if (!u) throw fail(401, 'पहले लॉगिन कीजिए');
    if (!roles.includes(u.role)) throw fail(403, 'इसकी अनुमति नहीं है');
    q.user = u; q.h = u.hotel_id; next();
  };
  const owner = need('owner'), staff = need('owner', 'chef'), admin = need('admin');
  /* डेमो होटल में वे काम बंद जो दूसरों का नुकसान कर सकते हैं */
  const noDemo = async (q, s, next) => {
    if (q.h && (await one('SELECT demo FROM hotels WHERE id=$1', [q.h]))?.demo) throw fail(403, 'डेमो में यह बंद है। अपना होटल जोड़कर आज़माइए।');
    next();
  };
  const dupPhone = e => { throw e.code === '23505' ? fail(409, 'इस नंबर से अकाउंट पहले से बना है') : e; };

  /* ---------- लॉगिन ---------- */
  app.post('/api/signup', async (q, s) => {
    limit('su' + q.ip, 8, 3600e3);
    const hotel = text(q.body.hotel, 60, 'होटल का नाम'), name = text(q.body.name, 60, 'आपका नाम');
    const phone = phoneOf(q.body.phone), pass = await hashPass(passOf(q.body.password));
    const id = await db.tx(async t => {
      const h = await one("INSERT INTO hotels(name,active_until) VALUES($1,CASE WHEN $2::int>0 THEN now()+$2::int*interval '1 day' END) RETURNING id", [hotel, TRIAL], t);
      return (await one("INSERT INTO users(hotel_id,role,name,phone,pass) VALUES($1,'owner',$2,$3,$4) RETURNING id", [h.id, name, phone, pass], t)).id;
    }).catch(dupPhone);
    await login(q, s, id);
    s.json({ role: 'owner' });
  });
  app.post('/api/login', async (q, s) => {
    const phone = phoneOf(q.body.phone);
    limit('li' + q.ip, 40, 900e3); limit('lp' + phone, 10, 900e3);
    const u = await one('SELECT id,role,pass FROM users WHERE phone=$1', [phone]);
    if (!u || !(await checkPass(q.body.password ?? '', u.pass))) throw fail(401, 'नंबर या पासवर्ड गलत है');
    hits.delete('lp' + phone);
    await login(q, s, u.id);
    s.json({ role: u.role });
  });
  app.post('/api/logout', async (q, s) => {
    const sid = cookie(q);
    if (sid) await db.query('DELETE FROM sessions WHERE hash=$1', [sha(sid)]);
    s.clearCookie('sid'); s.json({ ok: true });
  });
  app.post('/api/password', need('owner', 'chef', 'admin'), noDemo, async (q, s) => {
    limit('pw' + q.user.id, 10, 900e3);
    const u = await one('SELECT pass FROM users WHERE id=$1', [q.user.id]);
    if (!(await checkPass(q.body.old ?? '', u.pass))) throw fail(400, 'पुराना पासवर्ड गलत है');
    await db.query('UPDATE users SET pass=$1 WHERE id=$2', [await hashPass(passOf(q.body.password)), q.user.id]);
    await db.query('DELETE FROM sessions WHERE user_id=$1 AND hash<>$2', [q.user.id, sha(cookie(q))]);
    s.json({ ok: true });
  });
  app.get('/api/me', need('owner', 'chef', 'admin'), async (q, s) => {
    const { id, role, name } = q.user;
    const hotel = q.h ? await one('SELECT id,name,tagline,chef_wa,active_until,demo,coalesce(active_until>now(),false) AS active FROM hotels WHERE id=$1', [q.h]) : null;
    if (role === 'chef') { delete hotel.chef_wa; delete hotel.active_until; }
    s.json({ id, role, name, hotel, price: PRICE });
  });
  app.put('/api/hotel', owner, noDemo, async (q, s) => {
    const wa = digits(q.body.chef_wa) ? phoneOf(q.body.chef_wa) : '';
    await db.query('UPDATE hotels SET name=$1,tagline=$2,chef_wa=$3 WHERE id=$4', [text(q.body.name, 60, 'होटल का नाम'), text(q.body.tagline, 80), wa, q.h]);
    s.json({ ok: true });
  });

  /* ---------- मेन्यू ---------- */
  const COLS = 'id,category,name,price,veg,available,photo_v';
  const itemOf = b => [text(b.category, 40, 'श्रेणी'), text(b.name, 60, 'डिश का नाम'), int(b.price, 1, 100000, 'रेट पूरे रुपये में डालिए'), b.veg !== false];
  app.get('/api/menu', owner, async (q, s) => s.json(await all(`SELECT ${COLS} FROM items WHERE hotel_id=$1 ORDER BY id`, [q.h])));
  app.post('/api/menu', owner, async (q, s) => {
    const list = Array.isArray(q.body.items) ? q.body.items : [q.body];
    if (!list.length || list.length > 200) throw fail(400, 'एक बार में 1 से 200 डिश जोड़िए');
    const rows = list.map(itemOf);
    const { n } = await one('SELECT count(*)::int AS n FROM items WHERE hotel_id=$1', [q.h]);
    if (n + rows.length > 500) throw fail(400, 'मेन्यू में ज़्यादा से ज़्यादा 500 डिश हो सकती हैं');
    const out = await db.tx(async t => {
      const r = [];
      for (const x of rows) r.push(await one(`INSERT INTO items(hotel_id,category,name,price,veg) VALUES($1,$2,$3,$4,$5) RETURNING ${COLS}`, [q.h, ...x], t));
      return r;
    });
    s.json(out);
  });
  const found = r => { if (!r) throw fail(404, 'नहीं मिला'); return r; };
  const idOf = v => int(v, 1, 2147483647, 'नहीं मिला');
  app.put('/api/menu/:id', owner, async (q, s) => s.json(found(await one(`UPDATE items SET category=$1,name=$2,price=$3,veg=$4 WHERE id=$5 AND hotel_id=$6 RETURNING ${COLS}`, [...itemOf(q.body), idOf(q.params.id), q.h]))));
  app.put('/api/menu/:id/available', staff, async (q, s) => s.json(found(await one(`UPDATE items SET available=$1 WHERE id=$2 AND hotel_id=$3 RETURNING ${COLS}`, [q.body.available === true, idOf(q.params.id), q.h]))));
  app.put('/api/menu/:id/photo', owner, async (q, s) => {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(q.body.photo || '');
    const buf = m && Buffer.from(m[1], 'base64');
    if (q.body.photo && (!buf || buf[0] !== 0xff || buf[1] !== 0xd8 || buf.length > 400000)) throw fail(400, 'यह फोटो नहीं लगी, दूसरी चुनिए');
    s.json(found(await one(`UPDATE items SET photo=$1,photo_v=CASE WHEN $1::bytea IS NULL THEN 0 ELSE photo_v+1 END WHERE id=$2 AND hotel_id=$3 RETURNING ${COLS}`, [buf || null, idOf(q.params.id), q.h])));
  });
  app.delete('/api/menu/:id', owner, async (q, s) => { found(await one('DELETE FROM items WHERE id=$1 AND hotel_id=$2 RETURNING id', [idOf(q.params.id), q.h])); s.json({ ok: true }); });
  app.get('/photo/:id', async (q, s) => {
    const r = found(await one('SELECT photo FROM items WHERE id=$1 AND photo IS NOT NULL', [idOf(q.params.id)]));
    s.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' }).send(Buffer.from(r.photo));
  });

  /* ---------- टेबल और QR ---------- */
  const base = q => (env.BASE_URL || q.protocol + '://' + q.get('host')).replace(/\/$/, '');
  const tables = async q => Promise.all((await all('SELECT id,no,token FROM dining_tables WHERE hotel_id=$1 ORDER BY no', [q.h])).map(async t => {
    const url = base(q) + '/t/' + t.token;
    return { id: t.id, no: t.no, url, qr: await QRCode.toDataURL(url, { margin: 4, width: 600, errorCorrectionLevel: 'M' }) };
  }));
  app.get('/api/tables', owner, async (q, s) => s.json(await tables(q)));
  app.put('/api/tables', owner, noDemo, async (q, s) => {
    const n = int(q.body.count, 1, 200, 'टेबल की गिनती 1 से 200 के बीच रखिए');
    await db.tx(async t => {
      /* पुराने टेबल का token नहीं बदलता, ताकि छपे हुए QR चलते रहें */
      await t.query('DELETE FROM dining_tables WHERE hotel_id=$1 AND no>$2', [q.h, n]);
      for (let i = 1; i <= n; i++) await t.query('INSERT INTO dining_tables(hotel_id,no,token) VALUES($1,$2,$3) ON CONFLICT(hotel_id,no) DO NOTHING', [q.h, i, crypto.randomBytes(9).toString('base64url')]);
    });
    s.json(await tables(q));
  });
  app.post('/api/tables/:id/new-qr', owner, noDemo, async (q, s) => {
    found(await one('UPDATE dining_tables SET token=$1 WHERE id=$2 AND hotel_id=$3 RETURNING id', [crypto.randomBytes(9).toString('base64url'), idOf(q.params.id), q.h]));
    s.json(await tables(q));
  });

  /* ---------- रसोइया ---------- */
  app.get('/api/chefs', owner, async (q, s) => s.json(await all("SELECT id,name,phone FROM users WHERE hotel_id=$1 AND role='chef' ORDER BY id", [q.h])));
  app.post('/api/chefs', owner, noDemo, async (q, s) => {
    const { n } = await one("SELECT count(*)::int AS n FROM users WHERE hotel_id=$1 AND role='chef'", [q.h]);
    if (n >= 10) throw fail(400, 'ज़्यादा से ज़्यादा 10 रसोइया लॉगिन बन सकते हैं');
    s.json(await one("INSERT INTO users(hotel_id,role,name,phone,pass) VALUES($1,'chef',$2,$3,$4) RETURNING id,name,phone", [q.h, text(q.body.name, 60, 'नाम'), phoneOf(q.body.phone), await hashPass(passOf(q.body.password))]).catch(dupPhone));
  });
  app.delete('/api/chefs/:id', owner, noDemo, async (q, s) => { found(await one("DELETE FROM users WHERE id=$1 AND hotel_id=$2 AND role='chef' RETURNING id", [idOf(q.params.id), q.h])); s.json({ ok: true }); });

  /* ---------- मेहमान: सिर्फ मेन्यू और ऑर्डर ---------- */
  const tableOf = async tok => {
    const t = await one('SELECT t.no,t.hotel_id,h.name,h.tagline,coalesce(h.active_until>now(),false) AS active FROM dining_tables t JOIN hotels h ON h.id=t.hotel_id WHERE t.token=$1', [String(tok)]);
    if (!t) throw fail(404, 'यह QR अब मान्य नहीं है। होटल के स्टाफ से पूछिए।');
    return t;
  };
  app.get('/api/t/:token', async (q, s) => {
    const t = await tableOf(q.params.token);
    s.json({ hotel: t.name, tagline: t.tagline, table: t.no, active: t.active, items: await all(`SELECT ${COLS} FROM items WHERE hotel_id=$1 ORDER BY id`, [t.hotel_id]) });
  });
  app.post('/api/t/:token/order', async (q, s) => {
    const t = await tableOf(q.params.token);
    if (!t.active) throw fail(402, 'इस होटल में QR ऑर्डर अभी बंद है। स्टाफ को बुलाकर ऑर्डर दीजिए।');
    const key = text(q.body.key, 60, 'key');
    if (!/^[\w-]{10,60}$/.test(key)) throw fail(400, 'ऑर्डर दोबारा भेजिए');
    const old = await one('SELECT no,total FROM orders WHERE hotel_id=$1 AND client_key=$2', [t.hotel_id, key]);
    if (old) return s.json({ ...old, key });
    limit('or' + q.params.token, 8, 300e3);
    const want = new Map();
    for (const l of Array.isArray(q.body.items) ? q.body.items.slice(0, 100) : []) want.set(idOf(l.id), int(l.qty, 1, 50, 'एक डिश की गिनती 1 से 50 के बीच रखिए'));
    if (!want.size) throw fail(400, 'पहले कोई डिश चुनिए');
    const note = text(q.body.note, 200);
    const rows = await all('SELECT id,name,price,available FROM items WHERE hotel_id=$1 AND id=ANY($2::int[])', [t.hotel_id, [...want.keys()]]);
    const gone = rows.find(r => !r.available);
    if (gone) throw fail(409, gone.name + ' अभी खत्म है। उसे हटाकर ऑर्डर दीजिए।');
    if (rows.length !== want.size) throw fail(409, 'मेन्यू बदल गया है। पेज दोबारा खोलिए।');
    /* रेट हमेशा डेटाबेस से, मेहमान के फोन से नहीं */
    const lines = rows.map(r => ({ name: r.name, price: r.price, qty: want.get(r.id) }));
    const total = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const o = await db.tx(async d => {
      await d.query('SELECT id FROM hotels WHERE id=$1 FOR UPDATE', [t.hotel_id]);
      const dup = await one('SELECT no,total FROM orders WHERE hotel_id=$1 AND client_key=$2', [t.hotel_id, key], d);
      if (dup) return dup;
      const { n } = await one(`SELECT coalesce(max(no),0)+1 AS n FROM orders WHERE hotel_id=$1 AND created_at>=${TODAY}`, [t.hotel_id], d);
      return one('INSERT INTO orders(hotel_id,no,table_no,client_key,lines,total,note) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING no,total', [t.hotel_id, n, t.no, key, JSON.stringify(lines), total, note], d);
    });
    s.json({ ...o, key });
  });
  app.get('/api/t/:token/order/:key', async (q, s) => {
    const t = await tableOf(q.params.token);
    s.json(found(await one('SELECT no,total,status,lines FROM orders WHERE hotel_id=$1 AND client_key=$2', [t.hotel_id, q.params.key])));
  });

  /* ---------- किचन ---------- */
  app.get('/api/orders', staff, async (q, s) => {
    const own = q.user.role === 'owner';
    const orders = await all(`SELECT id,no,table_no,lines,total,note,status,created_at FROM orders WHERE hotel_id=$1 AND (created_at>=${TODAY} OR (status IN('new','cooking','ready') AND created_at>now()-interval '1 day')) ORDER BY id DESC LIMIT 300`, [q.h]);
    if (!own) for (const o of orders) { delete o.total; for (const l of o.lines) delete l.price; }
    const out = { orders, active: (await one('SELECT coalesce(active_until>now(),false) AS a FROM hotels WHERE id=$1', [q.h])).a };
    if (own) out.sale = (await one(`SELECT coalesce(sum(total),0)::int AS n FROM orders WHERE hotel_id=$1 AND status<>'cancelled' AND created_at>=${TODAY}`, [q.h])).n;
    else out.items = await all('SELECT id,name,available FROM items WHERE hotel_id=$1 ORDER BY id', [q.h]);
    s.json(out);
  });
  app.put('/api/orders/:id', staff, async (q, s) => {
    const to = q.body.status;
    const from = { cooking: ['new'], ready: ['cooking'], served: ['ready'], cancelled: ['new', 'cooking'] }[to];
    if (!from || (to === 'cancelled' && q.user.role !== 'owner')) throw fail(400, 'यह बदलाव नहीं हो सकता');
    const id = idOf(q.params.id);
    const r = await one('UPDATE orders SET status=$1 WHERE id=$2 AND hotel_id=$3 AND status=ANY($4::text[]) RETURNING id,status', [to, id, q.h, from]);
    if (!r) throw fail(409, 'ऑर्डर पहले ही बदल चुका है');
    s.json(r);
  });

  /* ---------- रिचार्ज ---------- */
  app.get('/api/recharge', owner, async (q, s) => {
    /* डेमो में अपनी असली UPI ID नहीं दिखानी */
    if ((await one('SELECT demo FROM hotels WHERE id=$1', [q.h])).demo) return s.json({ price: PRICE, razorpay: false, upi: null, demo: true, support: null, history: [] });
    const upi = env.UPI_ID ? `upi://pay?pa=${encodeURIComponent(env.UPI_ID)}&pn=${encodeURIComponent(env.UPI_NAME || APP)}${env.UPI_FIXED_AMOUNT === '1' ? '&am=' + PRICE : ''}&cu=INR&tn=${encodeURIComponent('Hotel ' + q.h)}` : null;
    s.json({
      price: PRICE, razorpay: !!RZP, upi, upi_fixed: env.UPI_FIXED_AMOUNT === '1', upi_id: env.UPI_ID || null, qr: upi && await QRCode.toDataURL(upi, { margin: 3, width: 480 }), support: env.SUPPORT_PHONE || null,
      history: await all("SELECT id,method,ref,amount,status,created_at FROM payments WHERE hotel_id=$1 AND status<>'created' ORDER BY id DESC LIMIT 24", [q.h])
    });
  });
  app.post('/api/recharge/upi', owner, noDemo, async (q, s) => {
    if (!env.UPI_ID) throw fail(404, 'UPI रिचार्ज अभी चालू नहीं है');
    limit('utr' + q.h, 10, 3600e3);
    const utr = digits(q.body.utr);
    if (utr.length !== 12) throw fail(400, 'UTR नंबर 12 अंकों का होता है');
    await db.query("INSERT INTO payments(hotel_id,method,ref,amount) VALUES($1,'upi',$2,$3)", [q.h, utr, PRICE]).catch(e => { throw e.code === '23505' ? fail(409, 'यह UTR पहले भेजा जा चुका है') : e; });
    s.json({ ok: true });
  });
  const rzp = async (p, body) => {
    const r = await fetch(RZP.api + p, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Basic ' + Buffer.from(RZP.id + ':' + RZP.secret).toString('base64'), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    if (!r.ok) { console.error('razorpay', p, r.status, await r.text()); throw fail(502, 'पेमेंट सेवा से जवाब नहीं मिला। थोड़ी देर बाद कोशिश कीजिए।'); }
    return r.json();
  };
  app.post('/api/recharge/razorpay', owner, noDemo, async (q, s) => {
    if (!RZP) throw fail(404, 'ऑनलाइन रिचार्ज अभी चालू नहीं है');
    limit('rz' + q.h, 20, 3600e3);
    const o = await rzp('/orders', { amount: PRICE * 100, currency: 'INR', receipt: 'h' + q.h + '-' + Date.now() });
    await db.query("INSERT INTO payments(hotel_id,method,ref,amount,status) VALUES($1,'razorpay',$2,$3,'created')", [q.h, o.id, PRICE]);
    s.json({ key: RZP.id, order_id: o.id, amount: PRICE * 100, name: APP, phone: q.user.phone });
  });
  app.post('/api/recharge/razorpay/verify', owner, async (q, s) => {
    if (!RZP) throw fail(404, 'बंद है');
    const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = q.body;
    const good = crypto.createHmac('sha256', RZP.secret).update(oid + '|' + pid).digest('hex');
    if (!sameHex(good, sig) || !/^pay_\w+$/.test(pid)) throw fail(400, 'पेमेंट की पुष्टि नहीं हुई');
    let p = await rzp('/payments/' + pid);
    if (p.status === 'authorized') p = await rzp(`/payments/${pid}/capture`, { amount: p.amount, currency: 'INR' });
    if (p.status !== 'captured' || p.order_id !== oid || p.amount !== PRICE * 100) throw fail(400, 'पेमेंट अभी पूरा नहीं हुआ');
    await settle("ref=$1 AND method='razorpay' AND hotel_id=$2", [oid, q.h]);
    s.json({ ok: true });
  });

  /* ---------- एडमिन ---------- */
  app.get('/api/admin', admin, async (q, s) => s.json({
    price: PRICE,
    pending: await all("SELECT p.id,p.ref,p.amount,p.created_at,h.name AS hotel FROM payments p JOIN hotels h ON h.id=p.hotel_id WHERE p.status='pending' ORDER BY p.id"),
    hotels: await all("SELECT h.id,h.name,h.active_until,coalesce(h.active_until>now(),false) AS active,u.name AS owner,u.phone,(SELECT count(*)::int FROM orders o WHERE o.hotel_id=h.id AND o.created_at>now()-interval '30 days') AS orders FROM hotels h JOIN users u ON u.hotel_id=h.id AND u.role='owner' WHERE NOT h.demo ORDER BY h.id DESC"),
    income: (await one("SELECT coalesce(sum(amount),0)::int AS n FROM payments WHERE status='paid' AND method<>'free' AND paid_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'")).n
  }));
  app.post('/api/admin/payments/:id', admin, async (q, s) => {
    const id = idOf(q.params.id);
    if (q.body.ok === true) { if (!(await settle("id=$1 AND status='pending'", [id]))) throw fail(409, 'यह पहले ही निपट चुका है'); }
    else found(await one("UPDATE payments SET status='rejected' WHERE id=$1 AND status='pending' RETURNING id", [id]));
    s.json({ ok: true });
  });
  app.post('/api/admin/hotels/:id/month', admin, async (q, s) => {
    const h = idOf(q.params.id), method = q.body.free === true ? 'free' : 'cash';
    found(await one('SELECT id FROM hotels WHERE id=$1', [h]));
    const p = await one("INSERT INTO payments(hotel_id,method,ref,amount) VALUES($1,$2,$3,$4) RETURNING id", [h, method, method + '-' + crypto.randomUUID(), method === 'free' ? 0 : PRICE]);
    await settle('id=$1', [p.id]);
    s.json({ ok: true });
  });
  app.post('/api/admin/hotels/:id/password', admin, async (q, s) => {
    const u = found(await one("SELECT id FROM users WHERE hotel_id=$1 AND role='owner'", [idOf(q.params.id)]));
    const pw = String(crypto.randomInt(10000000, 99999999));
    await db.query('UPDATE users SET pass=$1 WHERE id=$2', [await hashPass(pw), u.id]);
    await db.query('DELETE FROM sessions WHERE user_id=$1', [u.id]);
    s.json({ password: pw });
  });

  /* ---------- डेमो: होटल वालों को दिखाने के लिए ---------- */
  const demo = async () => {
    const h = await one('SELECT id FROM hotels WHERE demo LIMIT 1');
    if (!h) throw fail(404, 'डेमो अभी चालू नहीं है');
    await db.query("DELETE FROM orders WHERE hotel_id=$1 AND created_at<now()-interval '3 hours'", [h.id]);
    if ((await one('SELECT count(*)::int AS n FROM items WHERE hotel_id=$1 AND available', [h.id])).n < 4) await seedMenu(db, h.id);
    return h.id;
  };
  app.get('/demo', async (q, s) => {
    const t = found(await one('SELECT token FROM dining_tables WHERE hotel_id=$1 ORDER BY no LIMIT 1', [await demo()]));
    s.redirect('/t/' + t.token);
  });
  app.post('/api/demo-login', async (q, s) => {
    limit('dl' + q.ip, 30, 3600e3);
    const role = q.body.as === 'chef' ? 'chef' : 'owner';
    const u = found(await one('SELECT id FROM users WHERE hotel_id=$1 AND role=$2 ORDER BY id LIMIT 1', [await demo(), role]));
    await login(q, s, u.id);
    s.json({ role });
  });

  /* ---------- पेज ---------- */
  const view = f => { const h = fs.readFileSync(path.join(__dirname, 'views', f), 'utf8').replaceAll('{{APP}}', APP.replace(/[&<>"]/g, '')).replaceAll('{{PRICE}}', PRICE); return (q, s) => s.type('html').set('Cache-Control', 'no-cache').send(h); };
  app.get('/', view('home.html')); app.get('/login', view('login.html')); app.get('/signup', view('login.html'));
  app.get('/app', view('app.html')); app.get('/admin', view('admin.html')); app.get('/t/:token', view('order.html'));
  app.get('/healthz', async (q, s) => { await db.query('SELECT 1'); s.send('ok'); });
  app.get('/manifest.webmanifest', (q, s) => s.type('application/manifest+json').send(JSON.stringify({
    id: '/app', name: APP + ': किचन और मेन्यू', short_name: APP, description: 'होटल के QR ऑर्डर, किचन और मेन्यू', lang: 'hi', dir: 'ltr', start_url: '/app', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#a3124f', theme_color: '#a3124f', categories: ['food', 'business'],
    icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: [{ name: 'ऑर्डर', url: '/app#orders' }, { name: 'मेन्यू', url: '/app#menu' }, { name: 'टेबल QR', url: '/app#qr' }]
  })));
  app.get('/sw.js', (q, s) => s.type('text/javascript').set({ 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' }).sendFile(path.join(__dirname, 'public', 'sw.js')));
  app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0 }));
  app.use((q, s) => s.status(404).json({ error: 'पेज नहीं मिला' }));
  app.use((e, q, s, next) => {
    if (s.headersSent) return next(e);
    const st = e.status || 500;
    if (st >= 500) console.error(e);
    s.status(st).json({ error: e.status && /[\u0900-\u097f]/.test(e.message) ? e.message : 'कुछ गड़बड़ हुई। दोबारा कोशिश कीजिए।' });
  });
  return app;
}

const DEMO_MENU = [
  ['नाश्ता', 'समोसा (2 पीस)', 30, true], ['नाश्ता', 'कचौड़ी सब्ज़ी', 50, true], ['नाश्ता', 'पोहा', 40, true], ['नाश्ता', 'मसाला चाय', 15, true],
  ['थाली', 'स्पेशल वेज थाली', 180, true], ['थाली', 'मिनी थाली', 120, true], ['थाली', 'चिकन थाली', 240, false],
  ['मेन कोर्स', 'पनीर बटर मसाला', 220, true], ['मेन कोर्स', 'दाल तड़का', 140, true], ['मेन कोर्स', 'मिक्स वेज', 160, true], ['मेन कोर्स', 'बटर चिकन', 280, false],
  ['रोटी और चावल', 'तंदूरी रोटी', 12, true], ['रोटी और चावल', 'बटर नान', 40, true], ['रोटी और चावल', 'जीरा राइस', 110, true],
  ['मीठा और ड्रिंक', 'गुलाब जामुन (2 पीस)', 50, true], ['मीठा और ड्रिंक', 'मीठी लस्सी', 60, true], ['मीठा और ड्रिंक', 'कोल्ड ड्रिंक', 40, true]
];
async function seedMenu(db, hotelId) {
  await db.query('DELETE FROM items WHERE hotel_id=$1', [hotelId]);
  for (const [c, n, p, v] of DEMO_MENU) await db.query('INSERT INTO items(hotel_id,category,name,price,veg) VALUES($1,$2,$3,$4,$5)', [hotelId, c, n, p, v]);
}
/* बिक्री के समय दिखाने वाला डेमो होटल: हमेशा चालू, हर बार नए पासवर्ड के साथ */
async function seedDemo(db) {
  const pass = await hashPass(crypto.randomBytes(18).toString('base64url'));
  let h = (await db.query('SELECT id FROM hotels WHERE demo LIMIT 1')).rows[0];
  if (!h) {
    h = (await db.query("INSERT INTO hotels(name,tagline,demo,active_until) VALUES('शुभ भोजनालय (डेमो)','शुद्ध देसी स्वाद, वाराणसी',true,now()+interval '100 years') RETURNING id")).rows[0];
    await seedMenu(db, h.id);
    for (let i = 1; i <= 6; i++) await db.query('INSERT INTO dining_tables(hotel_id,no,token) VALUES($1,$2,$3)', [h.id, i, crypto.randomBytes(9).toString('base64url')]);
  }
  await db.query("UPDATE hotels SET active_until=now()+interval '100 years' WHERE id=$1", [h.id]);
  for (const [role, name, phone] of [['owner', 'डेमो मालिक', '6000000000'], ['chef', 'डेमो रसोइया', '6000000001']]) {
    const r = await db.query("UPDATE users SET pass=$1 WHERE hotel_id=$2 AND role=$3 RETURNING id", [pass, h.id, role]);
    if (!r.rows.length) await db.query('INSERT INTO users(hotel_id,role,name,phone,pass) VALUES($1,$2,$3,$4,$5) ON CONFLICT(phone) DO NOTHING', [h.id, role, name, phone, pass]);
  }
}
async function setup(db, env = {}) {
  await db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  if (env.DEMO !== '0') await seedDemo(db);
  if (env.ADMIN_PHONE && env.ADMIN_PASSWORD) {
    const phone = phoneOf(env.ADMIN_PHONE);
    const r = await db.query("INSERT INTO users(role,name,phone,pass) VALUES('admin','एडमिन',$1,$2) ON CONFLICT(phone) DO UPDATE SET pass=excluded.pass WHERE users.role='admin' RETURNING id", [phone, await hashPass(passOf(env.ADMIN_PASSWORD))]);
    if (!r.rows.length) console.error('ADMIN_PHONE किसी होटल के अकाउंट में लगा है, दूसरा नंबर दीजिए');
  }
}
module.exports = { createApp, setup };
