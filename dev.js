'use strict';
const { createApp, setup } = require('./app');
const env = { ADMIN_PHONE: '9000000001', ADMIN_PASSWORD: 'admin123', UPI_ID: 'demo@upi', ...process.env };
require('./dev-db')(env.DEV_DB || '.data').then(async db => {
  await setup(db, env);
  const port = env.PORT || 3000;
  createApp(db, env).listen(port, () => console.log(`http://localhost:${port}  (सिर्फ जाँच के लिए: एडमिन ${env.ADMIN_PHONE})`));
});
