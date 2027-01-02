'use strict';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-demo]'); if (!b) return;
  run(b, async () => { await api('POST', '/demo-login', { as: b.dataset.demo }); location.href = '/app'; });
});
