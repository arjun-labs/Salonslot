'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('crypto'), http = require('http');
const { createApp, setup } = require('../app');
let base, db, srv, fake, payStatus = 'authorized';
const env = { ADMIN_PHONE: '9000000001', ADMIN_PASSWORD: 'admin123', UPI_ID: 'x@upi', RAZORPAY_KEY_ID: 'k', RAZORPAY_KEY_SECRET: 's', RAZORPAY_WEBHOOK_SECRET: 'w' };
const client = () => {
  let ck = '';
  return async (m, p, b, h = {}) => {
    const r = await fetch(base + p, { method: m, headers: { 'content-type': 'application/json', cookie: ck, ...h }, body: m === 'GET' ? undefined : typeof b === 'string' ? b : JSON.stringify(b || {}) });
    const c = r.headers.get('set-cookie'); if (c) ck = c.split(';')[0];
    return { s: r.status, b: await r.json().catch(() => null) };
  };
};
const o = client(), o2 = client(), chef = client(), adm = client(), guest = client();
let token, dal, key = 'guest-key-000001';
test.before(async () => {
  fake = http.createServer((q, s) => { s.setHeader('content-type', 'application/json');
    if (q.url === '/orders') return s.end(JSON.stringify({ id: 'order_' + crypto.randomBytes(4).toString('hex') }));
    if (q.url.endsWith('/capture')) payStatus = 'captured';
    s.end(JSON.stringify({ status: payStatus, order_id: fake.oid, amount: 20000 })); }).listen(0);
  env.RAZORPAY_API = 'http://localhost:' + fake.address().port;
  db = await require('../dev-db')(); await setup(db, env);
  srv = createApp(db, env).listen(0); base = 'http://localhost:' + srv.address().port;
});
test.after(async () => { srv.closeAllConnections(); srv.close(); fake.closeAllConnections(); fake.close(); await db.close(); });
const active = async () => (await o('GET', '/api/me')).b.hotel;

test('मालिक खाता, मेन्यू और टेबल बनाता है', async () => {
  assert.equal((await o('GET', '/api/menu')).s, 401);
  assert.equal((await o('POST', '/api/signup', { hotel: 'क', name: 'र', phone: '+91 98765 43210', password: 'secret1' })).s, 200);
  assert.equal((await o2('POST', '/api/signup', { hotel: 'क', name: 'र', phone: '9876543210', password: 'secret1' })).s, 409);
  await o2('POST', '/api/signup', { hotel: 'ख', name: 'स', phone: '9876543211', password: 'secret1' });
  const r = await o('POST', '/api/menu', { items: [{ category: 'मेन', name: 'दाल', price: 150 }, { category: 'मेन', name: 'रोटी', price: 10 }] });
  dal = r.b[0].id;
  assert.equal((await o('POST', '/api/menu', { category: 'मेन', name: 'x', price: 1.5 })).s, 400);
  const t = (await o('PUT', '/api/tables', { count: 3 })).b;
  assert.deepEqual(t.map(x => x.no), [1, 2, 3]); token = t[1].url.split('/t/')[1];
  const again = (await o('PUT', '/api/tables', { count: 5 })).b;
  assert.equal(again[1].url, t[1].url, 'छपा हुआ QR वही रहे');
});
test('दूसरा होटल इसका डेटा नहीं छू सकता', async () => {
  for (const [m, p, b] of [['PUT', '/api/menu/' + dal, { category: 'a', name: 'b', price: 1 }], ['DELETE', '/api/menu/' + dal], ['PUT', '/api/menu/' + dal + '/available', { available: false }]]) assert.equal((await o2(m, p, b)).s, 404);
});
test('रिचार्ज से पहले ऑर्डर बंद, UPI मंज़ूरी के बाद चालू', async () => {
  const g = await guest('GET', '/api/t/' + token); assert.equal(g.b.table, 2); assert.equal(g.b.active, false);
  assert.equal((await guest('POST', `/api/t/${token}/order`, { key, items: [{ id: dal, qty: 1 }] })).s, 402);
  assert.equal((await o('POST', '/api/recharge/upi', { utr: '123' })).s, 400);
  assert.equal((await o('POST', '/api/recharge/upi', { utr: '123456789012' })).s, 200);
  assert.equal((await o2('POST', '/api/recharge/upi', { utr: '123456789012' })).s, 409);
  assert.equal((await active()).active, false);
  assert.equal((await o('GET', '/api/admin')).s, 403);
  await adm('POST', '/api/login', { phone: '9000000001', password: 'admin123' });
  const p = (await adm('GET', '/api/admin')).b.pending[0];
  assert.equal((await adm('POST', '/api/admin/payments/' + p.id, { ok: true })).s, 200);
  assert.equal((await adm('POST', '/api/admin/payments/' + p.id, { ok: true })).s, 409);
  const h = await active(); assert.equal(h.active, true);
  const days = (new Date(h.active_until) - Date.now()) / 864e5; assert.ok(days > 27 && days < 32);
});
test('ग्राहक का ऑर्डर: रेट सर्वर से, दोबारा दबाने पर एक ही ऑर्डर', async () => {
  const body = { key, items: [{ id: dal, qty: 2, price: 1 }], note: 'मिर्च कम' };
  const [a, b] = await Promise.all([guest('POST', `/api/t/${token}/order`, body), guest('POST', `/api/t/${token}/order`, body)]);
  assert.equal(a.b.total, 300); assert.equal(b.b.no, a.b.no);
  const l = (await o('GET', '/api/orders')).b; assert.equal(l.orders.length, 1); assert.equal(l.orders[0].table_no, 2); assert.equal(l.sale, 300);
  assert.equal((await o2('GET', '/api/orders')).b.orders.length, 0);
});
test('रसोइया लॉगिन: ऑर्डर दिखे, रेट और मालिक के काम नहीं', async () => {
  await o('POST', '/api/chefs', { name: 'र', phone: '9876500000', password: 'chef123' });
  assert.equal((await chef('POST', '/api/login', { phone: '9876500000', password: 'chef123' })).b.role, 'chef');
  const r = (await chef('GET', '/api/orders')).b; assert.equal(r.orders[0].total, undefined); assert.equal(r.orders[0].lines[0].price, undefined); assert.equal(r.sale, undefined);
  for (const p of ['/api/menu', '/api/tables', '/api/recharge', '/api/chefs', '/api/admin']) assert.equal((await chef('GET', p)).s, 403);
  const id = r.orders[0].id;
  assert.equal((await o2('PUT', '/api/orders/' + id, { status: 'cooking' })).s, 409);
  assert.equal((await chef('PUT', '/api/orders/' + id, { status: 'cancelled' })).s, 400);
  assert.equal((await chef('PUT', '/api/orders/' + id, { status: 'cooking' })).s, 200);
  assert.equal((await guest('GET', `/api/t/${token}/order/${key}`)).b.status, 'cooking');
  await chef('PUT', `/api/menu/${dal}/available`, { available: false });
  assert.equal((await guest('POST', `/api/t/${token}/order`, { key: 'guest-key-000002', items: [{ id: dal, qty: 1 }] })).s, 409);
  const c = (await o('GET', '/api/chefs')).b[0]; await o('DELETE', '/api/chefs/' + c.id);
  assert.equal((await chef('GET', '/api/orders')).s, 401);
});
test('Razorpay: सही signature पर एक ही महीना जुड़े', async () => {
  const before = new Date((await active()).active_until);
  const r = (await o('POST', '/api/recharge/razorpay', {})).b; fake.oid = r.order_id;
  const v = { razorpay_order_id: r.order_id, razorpay_payment_id: 'pay_1', razorpay_signature: 'bad' };
  assert.equal((await o('POST', '/api/recharge/razorpay/verify', v)).s, 400);
  v.razorpay_signature = crypto.createHmac('sha256', 's').update(r.order_id + '|pay_1').digest('hex');
  assert.equal((await o('POST', '/api/recharge/razorpay/verify', v)).s, 200);
  const hook = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { order_id: r.order_id, amount: 20000 } } } });
  assert.equal((await guest('POST', '/api/razorpay/webhook', hook, { 'x-razorpay-signature': 'bad' })).s, 400);
  assert.equal((await guest('POST', '/api/razorpay/webhook', hook, { 'x-razorpay-signature': crypto.createHmac('sha256', 'w').update(hook).digest('hex') })).s, 200);
  const days = (new Date((await active()).active_until) - before) / 864e5; assert.ok(days >= 28 && days <= 31, String(days));
});
test('दूसरी साइट से आई request और गलत पासवर्ड की बाढ़ रुके', async () => {
  assert.equal((await o('POST', '/api/logout', {}, { origin: 'https://evil.example' })).s, 403);
  let last; for (let i = 0; i < 11; i++) last = await guest('POST', '/api/login', { phone: '9876543211', password: 'galat' + i });
  assert.equal(last.s, 429);
});
test('डेमो होटल: हमेशा चालू, ऑर्डर चले, नुकसान वाले काम बंद', async () => {
  const d = client();
  const r = await fetch(base + '/demo', { redirect: 'manual' }); assert.equal(r.status, 302);
  const tok = r.headers.get('location').split('/t/')[1];
  const m = (await d('GET', '/api/t/' + tok)).b; assert.equal(m.active, true); assert.equal(m.table, 1); assert.ok(m.items.length > 10);
  assert.equal((await d('POST', `/api/t/${tok}/order`, { key: 'demo-key-0000001', items: [{ id: m.items[0].id, qty: 2 }] })).b.total, m.items[0].price * 2);
  assert.equal((await d('POST', '/api/demo-login', { as: 'owner' })).b.role, 'owner');
  const me = (await d('GET', '/api/me')).b; assert.equal(me.hotel.demo, true);
  assert.equal((await d('GET', '/api/orders')).b.orders.length, 1);
  for (const [mt, p, b] of [['POST', '/api/password', { old: 'x', password: 'yyyyyy' }], ['POST', '/api/chefs', { name: 'a', phone: '9811111111', password: 'abcdef' }], ['POST', '/api/recharge/upi', { utr: '999999999999' }], ['PUT', '/api/hotel', { name: 'x' }], ['PUT', '/api/tables', { count: 1 }]]) assert.equal((await d(mt, p, b)).s, 403, p);
  assert.equal((await d('POST', '/api/demo-login', { as: 'chef' })).b.role, 'chef');
  assert.equal((await d('GET', '/api/menu')).s, 403);
  assert.ok(!(await adm('GET', '/api/admin')).b.hotels.some(h => h.name.includes('डेमो')));
  await setup(db, env); assert.equal((await d('GET', '/api/me')).s, 200, 'दोबारा चालू होने पर डेमो बना रहे');
});
test('डेमो के रिचार्ज पेज पर असली UPI ID नहीं', async () => {
  const d = client(); await d('POST', '/api/demo-login', { as: 'owner' });
  const r = (await d('GET', '/api/recharge')).b; assert.equal(r.upi, null); assert.equal(r.upi_id, undefined); assert.equal(r.demo, true);
});
