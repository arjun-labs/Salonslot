'use strict';
const { Pool } = require('pg');
const { createApp, setup } = require('./app');
const env = process.env;
if (!env.DATABASE_URL) { console.error('DATABASE_URL नहीं दिया। README.md देखिए, या जाँचने के लिए "npm run dev" चलाइए।'); process.exit(1); }
const pool = new Pool({ connectionString: env.DATABASE_URL, max: 10 });
pool.on('error', e => console.error('db', e.message));
const db = {
  query: (s, p) => pool.query(s, p), exec: s => pool.query(s),
  async tx(fn) {
    const c = await pool.connect();
    try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
    catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  }
};
setup(db, env).then(() => {
  const port = env.PORT || 3000;
  createApp(db, env).listen(port, () => console.log('चालू है: port ' + port));
}).catch(e => { console.error(e); process.exit(1); });
