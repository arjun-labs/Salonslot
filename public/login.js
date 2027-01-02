'use strict';
{
  const su = location.pathname === '/signup';
  $('title').textContent = su ? 'अपना होटल जोड़ें' : 'वापस स्वागत है';
  $('sub').textContent = su ? 'मेन्यू और QR अभी बना सकते हैं। मेहमान के ऑर्डर रिचार्ज के बाद चालू होंगे।' : 'मालिक और रसोइया, दोनों यहीं से लॉगिन करें।';
  (su ? $('tSign') : $('tLogin')).setAttribute('aria-current', 'page');
  $('extra').hidden = !su; $('hotel').required = $('name').required = su;
  $('password').autocomplete = su ? 'new-password' : 'current-password';
  $('go').textContent = su ? 'खाता बनाएँ' : 'लॉगिन करें';
  $('help').textContent = su ? 'पासवर्ड कम से कम 6 अक्षर का रखिए।' : 'पासवर्ड भूल गए? जिनसे ऐप लिया है उन्हें फोन कीजिए, वे नया पासवर्ड बना देंगे।';
  $('eye').onclick = () => { const p = $('password'), s = p.type === 'password'; p.type = s ? 'text' : 'password'; $('eye').textContent = s ? 'छिपाएँ' : 'दिखाएँ'; };
  $('f').onsubmit = e => { e.preventDefault(); run($('go'), async () => {
    const b = { phone: $('phone').value, password: $('password').value }; if (su) { b.hotel = $('hotel').value; b.name = $('name').value; }
    const r = await api('POST', su ? '/signup' : '/login', b); location.href = r.role === 'admin' ? '/admin' : su ? '/app#menu' : '/app';
  }); };
}
