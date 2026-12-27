'use strict';
{
  const su = location.pathname === '/signup';
  $('title').textContent = su ? 'अपना होटल जोड़ें' : 'लॉगिन';
  $('sub').textContent = su ? 'मेन्यू और QR अभी बना सकते हैं। ग्राहक के ऑर्डर रिचार्ज के बाद चालू होंगे।' : 'मालिक और रसोइया, दोनों यहीं से लॉगिन करें।';
  $('extra').hidden = !su; $('hotel').required = $('name').required = su;
  $('password').autocomplete = su ? 'new-password' : 'current-password';
  $('go').textContent = su ? 'खाता बनाएँ' : 'लॉगिन करें';
  $('other').textContent = su ? 'पहले से खाता है? लॉगिन करें' : 'नया होटल? खाता बनाएँ'; $('other').href = su ? '/login' : '/signup';
  $('f').onsubmit = e => { e.preventDefault(); run($('go'), async () => {
    const b = { phone: $('phone').value, password: $('password').value }; if (su) { b.hotel = $('hotel').value; b.name = $('name').value; }
    const r = await api('POST', su ? '/signup' : '/login', b); location.href = r.role === 'admin' ? '/admin' : '/app';
  }); };
}
