'use strict';
/* हिंदी / English: पेज हिंदी में लिखे हैं, English चुनने पर हर लिखावट यहाँ से बदलती है */
const LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  try { if (q === 'en' || q === 'hi') localStorage.setItem('lang', q); return localStorage.getItem('lang') === 'en' ? 'en' : 'hi'; } catch (e) { return q === 'en' ? 'en' : 'hi'; }
})();
document.documentElement.lang = LANG;
const EN = {
  /* होम */
  'Thali QR: होटल के लिए QR मेन्यू और ऑर्डर ऐप': 'Thali QR: QR menu and ordering app for hotels', 'Thali QR: होटल के लिए QR मेन्यू': 'Thali QR: QR menu for hotels',
  'मेहमान टेबल का QR स्कैन करे, ऑर्डर सीधे किचन में पहुँचे। सिर्फ {n} रुपये महीना।': 'Guests scan the table QR and the order goes straight to the kitchen. Only ₹{n} a month.',
  'टेबल का QR स्कैन करो, ऑर्डर सीधे किचन में। {n} महीना।': 'Scan the table QR, order goes straight to the kitchen. {n} a month.',
  'लॉगिन': 'Login', 'स्कैन करें, ऑर्डर सीधे किचन में': 'Scan, and the order goes straight to the kitchen',
  'होटल और रेस्टोरेंट के लिए QR मेन्यू ऐप। हर टेबल का अपना QR, टेबल नंबर अपने आप। मेहमान को कोई ऐप डाउनलोड नहीं करना।': 'A QR menu app for hotels and restaurants. Every table gets its own QR, and the table number comes in by itself. Guests don\'t need to download any app.',
  'अपना होटल जोड़ें': 'Add your hotel', 'डेमो देखें': 'See the demo', 'भोजन की थाली': 'A thali of food', 'खुद आज़माकर देखिए': 'Try it yourself',
  'एक नमूना होटल चालू है। तीनों तरफ से देखिए, कुछ भी टूटेगा नहीं।': 'A sample hotel is running. Look at it from all three sides, nothing will break.',
  'मेहमान का मेन्यू': 'Guest menu', 'टेबल {n} का QR स्कैन करने पर जो खुलता है। डिश चुनिए और ऑर्डर भेजिए।': 'What opens when a guest scans the table {n} QR. Pick dishes and send an order.',
  'मेन्यू खोलें': 'Open the menu', 'मालिक का ऐप': 'Owner app', 'ऑर्डर, आज की बिक्री, मेन्यू, टेबल QR, रिचार्ज और रसोइया के लॉगिन।': 'Orders, today\'s sales, menu, table QRs, recharge and kitchen staff logins.',
  'मालिक बनकर देखें': 'Try as owner', 'रसोइया का ऐप': 'Kitchen app', 'सिर्फ ऑर्डर और "खत्म" डिश। रेट और कमाई नहीं दिखती।': 'Only orders and "sold out" dishes. Prices and earnings stay hidden.',
  'रसोइया बनकर देखें': 'Try as kitchen staff', 'कैसे चलता है': 'How it works', 'मेन्यू बनाइए': 'Make your menu',
  'डिश, रेट और फोटो अपने फोन से डालिए। पूरा मेन्यू एक साथ चिपका भी सकते हैं।': 'Add dishes, prices and photos from your phone. You can also paste the whole menu at once.',
  'QR छापिए': 'Print the QRs', 'टेबल की गिनती लिखिए, हर टेबल का QR कार्ड बन जाएगा। A4 पर 4 कार्ड छपते हैं।': 'Type how many tables you have and each table gets a QR card. 4 cards print on one A4 sheet.',
  'मेहमान ऑर्डर देता है': 'The guest orders', 'स्कैन करते ही मेन्यू खुलता है, और ऑर्डर का हाल वहीं दिखता है।': 'The menu opens on scanning, and the order status shows right there.',
  'किचन में घंटी बजती है': 'The kitchen bell rings', 'मालिक और रसोइया, दोनों के फोन पर ऑर्डर आता है। शेफ को WhatsApp भी कर सकते हैं।': 'The order reaches both the owner\'s and the kitchen staff\'s phones. You can also WhatsApp it to the chef.',
  'महीना, एक होटल का': 'a month, per hotel', 'जितने चाहें टेबल और डिश': 'As many tables and dishes as you like', 'मालिक और रसोइया के अलग लॉगिन': 'Separate logins for owner and kitchen',
  'शेफ को WhatsApp, बिल प्रिंट': 'WhatsApp to chef, bill printing', 'खत्म हुई डिश एक दबाव में बंद': 'Turn off a sold-out dish in one tap', 'शुरू करें': 'Get started',
  'Thali QR · होटल और रेस्टोरेंट के लिए': 'Thali QR · for hotels and restaurants',
  /* लॉगिन */
  'लॉगिन: Thali QR': 'Login: Thali QR', 'नया होटल': 'New hotel', 'होटल का नाम': 'Hotel name', 'जैसे: शर्मा भोजनालय': 'e.g. Sharma Bhojnalaya', 'आपका नाम': 'Your name',
  'मोबाइल नंबर': 'Mobile number', '{n} अंक': '{n} digits', 'पासवर्ड': 'Password', 'दिखाएँ': 'Show', 'छिपाएँ': 'Hide', '← Thali QR के बारे में': '← About Thali QR',
  'अपना होटल जोड़ें ': 'Add your hotel', 'वापस स्वागत है': 'Welcome back', 'मेन्यू और QR अभी बना सकते हैं। मेहमान के ऑर्डर रिचार्ज के बाद चालू होंगे।': 'You can make the menu and QRs now. Guest orders start after recharge.',
  'मालिक और रसोइया, दोनों यहीं से लॉगिन करें।': 'Owner and kitchen staff both log in here.', 'खाता बनाएँ': 'Create account', 'लॉगिन करें': 'Log in',
  'पासवर्ड कम से कम {n} अक्षर का रखिए।': 'Keep the password at least {n} characters long.', 'पासवर्ड भूल गए? जिनसे ऐप लिया है उन्हें फोन कीजिए, वे नया पासवर्ड बना देंगे।': 'Forgot your password? Call whoever gave you the app and they\'ll set a new one.',
  /* मालिक का ऐप */
  'Thali QR: किचन और मेन्यू': 'Thali QR: kitchen and menu', 'ऐप फोन में लगाएँ': 'Install app on phone', 'नए ऑर्डर की घंटी चालू करें': 'Turn on the new order bell', 'लॉगआउट': 'Log out',
  'रिचार्ज नहीं है, इसलिए मेहमान के QR ऑर्डर बंद हैं।': 'No recharge, so guest QR orders are off.', '{n} रिचार्ज करें': 'Recharge {n}',
  'यह डेमो होटल है। यहाँ जो चाहें आज़माइए।': 'This is a demo hotel. Try anything here.', 'आज क्या खत्म है?': 'What\'s sold out today?',
  'डिश दबाइए, मेहमान के मेन्यू में "खत्म" दिखेगी। दोबारा दबाने पर फिर चालू।': 'Tap a dish and it shows as "sold out" on the guest menu. Tap again to turn it back on.',
  'मेन्यू': 'Menu', 'एक साथ जोड़ें': 'Add many', 'डिश खोजें': 'Search dishes', 'नई डिश': 'New dish', 'टेबल के QR': 'Table QRs',
  'हर टेबल का अलग QR है, टेबल नंबर अपने आप जाता है। छपा हुआ QR हमेशा चलेगा, मेन्यू या रेट बदलने पर भी।': 'Each table has its own QR and the table number goes in by itself. A printed QR keeps working even when the menu or prices change.',
  'कितने टेबल हैं?': 'How many tables?', 'QR बनाएँ': 'Make QRs', 'सब प्रिंट करें': 'Print all', 'होटल की जानकारी': 'Hotel details', 'नाम के नीचे की लाइन': 'Line under the name',
  'जैसे: शुद्ध शाकाहारी': 'e.g. Pure vegetarian', 'शेफ का WhatsApp नंबर': 'Chef\'s WhatsApp number', 'हर ऑर्डर पर "शेफ को WhatsApp" बटन इसी नंबर पर मैसेज तैयार करता है।': 'The "Send to chef" button on each order prepares a WhatsApp message to this number.',
  'सेव करें': 'Save', 'रसोइया के लॉगिन': 'Kitchen staff logins', 'रसोइया को सिर्फ ऑर्डर और "खत्म" डिश दिखती है। रेट और कमाई नहीं।': 'Kitchen staff see only orders and "sold out" dishes, not prices or earnings.',
  'नाम': 'Name', 'लॉगिन बनाएँ': 'Create login', 'खाता': 'Account', 'मालिक': 'Owner', 'पासवर्ड बदलें': 'Change password', 'मुख्य मेन्यू': 'Main menu',
  'ऑर्डर': 'Orders', 'टेबल QR': 'Table QR', 'रिचार्ज': 'Recharge', 'सेटिंग': 'Settings', 'श्रेणी': 'Category', 'जैसे: नाश्ता': 'e.g. Breakfast', 'डिश का नाम': 'Dish name',
  'रेट (₹)': 'Price (₹)', 'शाकाहारी': 'Veg', 'मांसाहारी': 'Non-veg', 'फोटो (ज़रूरी नहीं)': 'Photo (optional)', 'डिश हटाएँ': 'Delete dish', 'बंद करें': 'Close', 'एक साथ कई डिश': 'Many dishes at once',
  'हर लाइन में डिश और रेट लिखिए। बिना रेट की लाइन श्रेणी का नाम बनेगी।': 'Write a dish and its price on each line. A line without a price becomes a category name.',
  'डिश और रेट': 'Dishes and prices', 'नाश्ता\nसमोसा 20\nकचौड़ी सब्ज़ी 60\nमेन कोर्स\nदाल तड़का 150': 'Breakfast\nSamosa 20\nKachori Sabzi 60\nMain Course\nDal Tadka 150',
  'मेन्यू में जोड़ें': 'Add to menu', 'रहने दें': 'Cancel', 'पुराना पासवर्ड': 'Old password', 'नया पासवर्ड': 'New password', 'बदलें': 'Change',
  'बनाना शुरू करें': 'Start cooking', 'तैयार हो गया': 'Mark ready', 'परोस दिया': 'Served', 'नया ऑर्डर': 'New order', 'बन रहा है': 'Cooking', 'तैयार है': 'Ready', 'रद्द': 'Cancelled',
  'चालू': 'Active', 'नए': 'New', 'नए ({n})': 'New ({n})', 'बन रहे': 'Cooking', 'तैयार': 'Ready', 'पूरे': 'Done', 'सब': 'All', 'नया ऑर्डर आया है': 'A new order came in',
  'चालू ऑर्डर': 'Active orders', 'आज के ऑर्डर': 'Today\'s orders', 'आज की बिक्री': 'Today\'s sales', 'बिल': 'Bill', 'शेफ को भेजें': 'Send to chef', 'रद्द करें': 'Cancel',
  'अभी कोई चालू ऑर्डर नहीं': 'No active orders right now', 'यहाँ कोई ऑर्डर नहीं': 'No orders here', 'मेहमान QR से ऑर्डर देगा तो यहाँ अपने आप दिखेगा और घंटी बजेगी।': 'When a guest orders by QR, it shows up here by itself and the bell rings.',
  'धन्यवाद, फिर पधारें!': 'Thank you, visit again!', 'कुल': 'Total', 'यह डिश नहीं मिली।': 'Dish not found.', 'यह डिश नहीं मिली': 'Dish not found', 'मेन्यू अभी खाली है': 'The menu is empty',
  'पूरा मेन्यू जल्दी डालने के लिए "एक साथ जोड़ें" दबाइए और डिश के साथ रेट लिखते जाइए।': 'To put in the whole menu quickly, tap "Add many" and write each dish with its price.',
  'डिश बदलें': 'Edit dish', 'डिश सेव हो गई': 'Dish saved', 'हाँ, हटाएँ': 'Yes, delete', 'डिश जुड़ गईं': 'dishes added', '{n} डिश जुड़ गईं': '{n} dishes added', 'प्रिंट': 'Print', 'सेव': 'Save', 'देखें': 'View', 'नया QR': 'New QR',
  'अभी कोई QR नहीं बना': 'No QRs made yet', 'ऊपर टेबल की गिनती लिखकर "QR बनाएँ" दबाइए।': 'Type the number of tables above and tap "Make QRs".', '{n} टेबल के QR तैयार हैं': 'QRs for {n} tables are ready',
  'हाँ': 'Yes', 'जाँच चल रही है': 'Being checked', 'सफल': 'Successful', 'पैसा नहीं मिला': 'Payment not received', 'डेमो': 'Demo', 'चालू है': 'Active', 'बंद है': 'Off',
  'हमेशा चालू': 'Always on', '{n} दिन बाकी': '{n} days left', 'रिचार्ज कीजिए': 'Please recharge', 'असली होटल में यहाँ बचे हुए दिन दिखते हैं।': 'A real hotel sees its remaining days here.',
  'रिचार्ज के बाद मेहमान QR से ऑर्डर दे पाएँगे। मेन्यू दिखता रहता है।': 'After recharge, guests can order by QR. The menu stays visible meanwhile.',
  '{n} में एक महीना। बचे हुए दिन नए महीने में जुड़ जाते हैं।': 'One month for {n}. Leftover days carry over to the new month.', 'में एक महीना। बचे हुए दिन नए महीने में जुड़ जाते हैं।': 'for one month. Leftover days carry over to the new month.',
  'UPI से {n} भेजिए': 'Send {n} by UPI', 'नीचे का QR GPay, PhonePe या Paytm से स्कैन कीजिए और रकम में': 'Scan the QR below with GPay, PhonePe or Paytm and enter', 'लिखिए।': 'as the amount.',
  'नीचे का QR GPay, PhonePe या Paytm से स्कैन कीजिए।': 'Scan the QR below with GPay, PhonePe or Paytm.',
  'पैसे भेजने के बाद {n} अंकों का UTR नंबर नीचे डालिए।': 'After paying, enter the {n}-digit UTR number below.', 'पैसा मिलते ही ऐप चालू हो जाएगा।': 'The app turns on as soon as the payment arrives.',
  'UPI ID कॉपी करें': 'Copy UPI ID', 'UTR नंबर ({n} अंक)': 'UTR number ({n} digits)', 'जैसे: {n}': 'e.g. {n}', 'जाँच के लिए भेजें': 'Send for checking', 'पिछले रिचार्ज': 'Past recharges', 'मुफ्त': 'Free',
  'इसी फोन से {n} भेजें': 'Pay {n} from this phone', 'मदद चाहिए? फोन कीजिए:': 'Need help? Call:', 'ऑनलाइन रिचार्ज अभी चालू नहीं है।': 'Online recharge isn\'t on yet.', 'रिचार्ज के लिए फोन कीजिए:': 'Call to recharge:',
  'असली होटल में यहाँ रिचार्ज का UPI QR दिखता है। पैसे भेजकर UTR नंबर डालिए, पैसा पहुँचते ही ऐप एक महीने के लिए चालू हो जाता है।': 'A real hotel sees the recharge UPI QR here. Pay, enter the UTR number, and the app turns on for a month once the money arrives.',
  'अभी कोई रसोइया लॉगिन नहीं है।': 'No kitchen staff logins yet.', 'हटाएँ': 'Remove', 'रसोइया का लॉगिन बन गया': 'Kitchen staff login created', 'सेव हो गया': 'Saved', 'पासवर्ड बदल गया': 'Password changed',
  'घंटी चालू है। नया ऑर्डर आने पर बजेगी।': 'Bell is on. It rings when a new order comes in.', 'UPI ID कॉपी हो गई': 'UPI ID copied', 'कॉपी नहीं हुई, ID खुद लिखिए': 'Couldn\'t copy, please type the ID',
  'मिल गया। पैसे की पुष्टि होते ही ऐप चालू हो जाएगा।': 'Received. The app turns on once the payment is confirmed.', 'रिचार्ज हो गया, ऐप चालू है': 'Recharged, the app is on', 'पेमेंट पेज नहीं खुला। इंटरनेट देखिए।': 'The payment page didn\'t open. Check your internet.',
  'रिचार्ज बाकी है': 'Recharge due', 'डेमो होटल': 'Demo hotel', 'रसोइया': 'Kitchen', 'डेमो मालिक': 'Demo owner', 'डेमो रसोइया': 'Demo kitchen staff', 'यह फोटो नहीं खुली, JPG या PNG चुनिए': 'This photo didn\'t open, choose a JPG or PNG',
  'हाँ, रद्द करें': 'Yes, cancel', 'यह ऑर्डर रद्द करें?': 'Cancel this order?', 'हाँ, बदलें': 'Yes, change', 'रसोई': 'Kitchen', 'नोट:': 'Note:', 'स्कैन करें और ऑर्डर दें': 'Scan and order',
  /* मेहमान */
  'मेन्यू और ऑर्डर': 'Menu and order', 'मेन्यू खुल रहा है': 'Opening the menu', 'QR ऑर्डर अभी बंद है। मेन्यू देखकर स्टाफ को ऑर्डर दीजिए।': 'QR ordering is off right now. Please look at the menu and order with the staff.',
  'डिश खोजें, जैसे पनीर': 'Search dishes, e.g. paneer', 'सिर्फ शाकाहारी': 'Veg only', 'Thali QR से ऑर्डर': 'Ordering by Thali QR', 'कार्ट देखें': 'View cart', 'आपका ऑर्डर': 'Your order',
  'किचन के लिए नोट': 'Note for the kitchen', 'जैसे: मिर्च कम': 'e.g. less spicy', 'ऑर्डर भेजें': 'Send order', 'और डिश जोड़ें': 'Add more dishes', 'जोड़ें +': 'Add +', 'खत्म': 'Sold out',
  'आपका ऑर्डर किचन में पहुँच गया। यहीं पेज पर उसका हाल दिखता रहेगा।': 'Your order reached the kitchen. Its status keeps showing right here on this page.', 'ठीक है': 'OK',
  'होटल को मिल गया': 'Hotel received it', 'होटल ने रद्द किया': 'Hotel cancelled it', 'मिल गया': 'Received', 'बन रहा': 'Cooking', 'परोसा': 'Served', 'होटल ने अभी मेन्यू नहीं डाला है': 'The hotel hasn\'t added its menu yet',
  'मेन्यू नहीं खुला': 'The menu didn\'t open', '{n} आइटम · {n}': '{n} items · {n}', 'टेबल {n} पर': 'at table {n}', 'टेबल {n}': 'Table {n}', 'टेबल {n} का QR': 'QR for table {n}',
  'ऑर्डर #{n} भेज दिया': 'Order #{n} sent', 'ऑर्डर #{n} · {n} ·': 'Order #{n} · {n} ·', 'अभी': 'just now', '{n} मिनट पहले': '{n} min ago', '{n} घंटे पहले': '{n} hr ago',
  /* एडमिन */
  'एडमिन: Thali QR': 'Admin: Thali QR', 'एडमिन': 'Admin', 'Thali QR · सारे होटल': 'Thali QR · all hotels', 'डेमो मेन्यू': 'Demo menu', 'रिचार्ज जाँचना है': 'Recharges to check',
  'होटल': 'Hotels', 'होटल, मालिक या नंबर खोजें': 'Search hotel, owner or number', 'होटल खोजें': 'Search hotels', 'चालू होटल': 'Active hotels', 'बंद होटल': 'Stopped hotels', 'जाँच बाकी': 'To check',
  'इस महीने की कमाई': 'This month\'s income', 'कोई रिचार्ज बाकी नहीं है।': 'No recharges waiting.', 'अपने बैंक या UPI ऐप में यही UTR और पूरी रकम देखकर ही चालू कीजिए।': 'Turn it on only after you see this UTR and the full amount in your bank or UPI app.',
  'पैसा मिला': 'Payment received', 'नहीं मिला': 'Not received', 'बंद': 'Off', 'अभी तक रिचार्ज नहीं': 'Not recharged yet', 'नकद मिला, +{n} महीना': 'Cash received, +{n} month', 'मुफ्त +{n} महीना': 'Free +{n} month',
  'पासवर्ड रीसेट': 'Reset password', 'कोई होटल नहीं मिला।': 'No hotel found.', 'हो गया': 'Done', 'हाँ, चालू करें': 'Yes, turn on', 'हाँ, जोड़ें': 'Yes, add', 'हाँ, दें': 'Yes, give', 'हाँ, रीसेट करें': 'Yes, reset',
  'क्या यह UTR आपके बैंक या UPI ऐप में दिख रहा है और पूरी रकम आ गई है?': 'Does this UTR show in your bank or UPI app, with the full amount?', 'इस रिचार्ज को "पैसा नहीं मिला" मानें?': 'Mark this recharge as "payment not received"?',
  '{n} दिन में {n} ऑर्डर': '{n} orders in {n} days',
  /* सर्वर के संदेश */
  'UPI रिचार्ज अभी चालू नहीं है': 'UPI recharge isn\'t on yet', 'UTR नंबर {n} अंकों का होता है': 'A UTR number has {n} digits', 'इस नंबर से अकाउंट पहले से बना है': 'An account already exists with this number',
  'इस होटल में QR ऑर्डर अभी बंद है। स्टाफ को बुलाकर ऑर्डर दीजिए।': 'QR ordering is off at this hotel right now. Please call the staff to order.', 'इसकी अनुमति नहीं है': 'Not allowed',
  'एक बार में {n} से {n} डिश जोड़िए': 'Add {n} to {n} dishes at a time', 'ऑनलाइन रिचार्ज अभी चालू नहीं है': 'Online recharge isn\'t on yet', 'ऑर्डर दोबारा भेजिए': 'Please send the order again', 'ऑर्डर पहले ही बदल चुका है': 'This order has already changed',
  'ज़्यादा से ज़्यादा {n} रसोइया लॉगिन बन सकते हैं': 'At most {n} kitchen staff logins', 'डेमो अभी चालू नहीं है': 'The demo isn\'t running right now', 'डेमो में यह बंद है। अपना होटल जोड़कर आज़माइए।': 'This is off in the demo. Add your own hotel to try it.',
  'नंबर या पासवर्ड गलत है': 'Wrong number or password', 'पहले कोई डिश चुनिए': 'Please choose a dish first', 'पहले लॉगिन कीजिए': 'Please log in first', 'पासवर्ड कम से कम {n} अक्षर का रखिए': 'Keep the password at least {n} characters long',
  'पुराना पासवर्ड गलत है': 'The old password is wrong', 'पेमेंट अभी पूरा नहीं हुआ': 'The payment isn\'t complete yet', 'पेमेंट की पुष्टि नहीं हुई': 'The payment couldn\'t be confirmed', 'पेमेंट सेवा से जवाब नहीं मिला। थोड़ी देर बाद कोशिश कीजिए।': 'No reply from the payment service. Please try again in a while.',
  'बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कीजिए।': 'Too many tries. Please try again in a while.', 'मेन्यू बदल गया है। पेज दोबारा खोलिए।': 'The menu has changed. Please reopen the page.', 'मेन्यू में ज़्यादा से ज़्यादा {n} डिश हो सकती हैं': 'A menu can have at most {n} dishes',
  'यह QR अब मान्य नहीं है। होटल के स्टाफ से पूछिए।': 'This QR is no longer valid. Please ask the hotel staff.', 'यह UTR पहले भेजा जा चुका है': 'This UTR was already sent', 'यह request मान्य नहीं': 'This request isn\'t valid', 'यह पहले ही निपट चुका है': 'This was already settled',
  'यह फोटो नहीं लगी, दूसरी चुनिए': 'This doesn\'t look like a photo, choose another', 'यह बदलाव नहीं हो सकता': 'This change isn\'t possible', 'सही {n} अंकों का मोबाइल नंबर डालिए': 'Enter a correct {n}-digit mobile number',
  'टेबल की गिनती {n} से {n} के बीच रखिए': 'Keep the table count between {n} and {n}', 'रेट पूरे रुपये में डालिए': 'Enter the price in whole rupees', 'एक डिश की गिनती {n} से {n} के बीच रखिए': 'Keep each dish count between {n} and {n}',
  'कुछ गड़बड़ हुई। दोबारा कोशिश कीजिए।': 'Something went wrong. Please try again.', 'कुछ गड़बड़ हुई': 'Something went wrong', 'पेज नहीं मिला': 'Page not found', 'इंटरनेट नहीं चल रहा। दोबारा कोशिश कीजिए।': 'The internet isn\'t working. Please try again.',
  'iPhone में: नीचे Share दबाइए, फिर "Add to Home Screen" चुनिए': 'On iPhone: tap Share at the bottom, then choose "Add to Home Screen"', 'ऐप फोन में लग गया': 'App installed on the phone',
  'इंटरनेट नहीं है': 'No internet', 'इंटरनेट नहीं चल रहा': 'The internet isn\'t working', 'इंटरनेट चालू करके पेज दोबारा खोलिए।': 'Turn on the internet and open the page again.', 'दोबारा खोलें': 'Reopen',
  'होटल का नाम खाली है': 'Hotel name is empty', 'आपका नाम खाली है': 'Your name is empty', 'डिश का नाम खाली है': 'Dish name is empty', 'श्रेणी खाली है': 'Category is empty', 'नाम खाली है': 'Name is empty',
  /* डेमो होटल का मेन्यू */
  'शुभ भोजनालय (डेमो)': 'Shubh Bhojnalaya (Demo)', 'शुद्ध देसी स्वाद, वाराणसी': 'Pure desi taste, Varanasi', 'नाश्ता': 'Breakfast', 'थाली': 'Thali', 'मेन कोर्स': 'Main Course', 'रोटी और चावल': 'Breads and Rice', 'मीठा और ड्रिंक': 'Sweets and Drinks',
  'समोसा ({n} पीस)': 'Samosa ({n} pcs)', 'कचौड़ी सब्ज़ी': 'Kachori Sabzi', 'पोहा': 'Poha', 'मसाला चाय': 'Masala Chai', 'स्पेशल वेज थाली': 'Special Veg Thali', 'मिनी थाली': 'Mini Thali', 'चिकन थाली': 'Chicken Thali',
  'पनीर बटर मसाला': 'Paneer Butter Masala', 'दाल तड़का': 'Dal Tadka', 'मिक्स वेज': 'Mixed Veg', 'बटर चिकन': 'Butter Chicken', 'तंदूरी रोटी': 'Tandoori Roti', 'बटर नान': 'Butter Naan', 'जीरा राइस': 'Jeera Rice',
  'गुलाब जामुन ({n} पीस)': 'Gulab Jamun ({n} pcs)', 'मीठी लस्सी': 'Sweet Lassi', 'कोल्ड ड्रिंक': 'Cold Drink'
};
/* नाम या तारीख़ के साथ बनने वाले वाक्य */
const RX = [
  [/^(.+) (जोड़ें)$/, m => 'Add ' + t(m[1])], [/^(.+) (घटाएँ)$/, m => 'Remove one ' + t(m[1])], [/^(.+) (बढ़ाएँ)$/, m => 'Add one more ' + t(m[1])],
  [/^नोट: (.+)$/s, m => 'Note: ' + m[1]], [/^(.+) × (\d+)$/, m => t(m[1]) + ' × ' + m[2]], [/^ऑर्डर #(\d+): (.+)$/, m => 'Order #' + m[1] + ': ' + t(m[2])], [/^रसोई: (.+)$/, m => 'Kitchen: ' + m[1]],
  [/^(.+) तक चालू$/, m => 'Active till ' + m[1]], [/^(.+) को बंद हुआ$/, m => 'Stopped on ' + m[1]], [/^(.+) तक मेहमान QR से ऑर्डर दे सकते हैं।$/, m => 'Guests can order by QR till ' + m[1] + '.'],
  [/^(.+) खाली है$/, m => t(m[1]) + ' is empty'], [/^(.+) बहुत लंबा है$/, m => t(m[1]) + ' is too long'], [/^(.+) अभी खत्म है। उसे हटाकर ऑर्डर दीजिए।$/, m => t(m[1]) + ' is sold out right now. Remove it and order.'],
  [/^(.+) का लॉगिन हटाएँ\?$/, m => 'Remove the login of ' + m[1] + '?'], [/^(.+): मालिक का पासवर्ड रीसेट करें\?$/, m => m[1] + ': reset the owner\'s password?'],
  [/^(.+): नकद लेकर एक महीना जोड़ें\?$/, m => m[1] + ': add one month for cash received?'], [/^(.+): एक महीना मुफ्त दें\?$/, m => m[1] + ': give one month free?'],
  [/^"(.+)" को मेन्यू से हटाएँ\?$/, m => 'Delete "' + t(m[1]) + '" from the menu?'], [/^नया पासवर्ड: (\d+)\. मालिक को बता दीजिए।$/, m => 'New password: ' + m[1] + '. Tell it to the owner.'],
  [/^टेबल (\d+) से (\d+) के QR बंद हो जाएँगे। आगे बढ़ें\?$/, m => 'QRs for tables ' + m[1] + ' to ' + m[2] + ' will stop working. Go ahead?'],
  [/^टेबल (\d+) का पुराना छपा QR काम करना बंद कर देगा और नया छापना होगा। QR बदलें\?$/, m => 'The old printed QR of table ' + m[1] + ' will stop working and you\'ll need to print a new one. Change the QR?'],
  [/^(\d+) डिश मिलीं। आखिरी: (.+)$/, m => m[1] + ' dishes found. Last one: ' + m[2]], [/^(.+) \((डेमो)\)$/, m => t(m[1]) + ' (Demo)']
];
const NUM = /₹?\d[\d,]*(?::\d\d)?(?:\s?[ap]m)?/g;
function t(s) {
  if (LANG !== 'en' || !s || !/[\u0900-\u097f]/.test(s)) return s;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], k = s.trim().replace(/[ \t\r]+/g, ' ');
  const out = (() => {
    if (EN[k] !== undefined) return EN[k];
    const nums = []; const key = k.replace(NUM, x => (nums.push(x), '{n}'));
    if (nums.length && EN[key] !== undefined) { let i = 0; return EN[key].replace(/\{n\}/g, () => nums[i++]); }
    for (const [r, f] of RX) { const m = k.match(r); if (m) return f(m); }
    if (k.includes(' · ')) return k.split(' · ').map(t).join(' · ');
    const parts = k.split(/(?<=[।?!])\s+/); if (parts.length > 1) return parts.map(t).join(' ');
    return k;
  })();
  return lead + out + tail;
}
/* पेज पर लिखी हर चीज़ English में, नया जुड़ा हिस्सा भी */
if (LANG === 'en') {
  const ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  const skip = n => n.parentElement?.closest('script,style,[data-noi18n]');
  const fix = root => {
    if (root.nodeType === 3) { if (!skip(root)) { const v = t(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || root.closest?.('script,style,[data-noi18n]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (!skip(n)) { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    for (const e of [root, ...root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')]) for (const a of ATTR) { const o = e.getAttribute?.(a); if (o) { const v = t(o); if (v !== o) e.setAttribute(a, v); } }
  };
  const go = () => { document.title = t(document.title); fix(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else if (m.type === 'attributes') fix(m.target); else m.addedNodes.forEach(fix); } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  document.body ? go() : document.addEventListener('DOMContentLoaded', go);
}
/* भाषा बदलने का बटन */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lang]'); if (!b) return;
  try { localStorage.setItem('lang', LANG === 'en' ? 'hi' : 'en'); } catch (x) {}
  const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u);
});
const langBtn = () => `<button class="lang" data-lang aria-label="${LANG === 'en' ? 'हिंदी में देखें' : 'Switch to English'}"><span${LANG === 'hi' ? ' class="on"' : ''}>हिं</span><span${LANG === 'en' ? ' class="on"' : ''}>EN</span></button>`;
document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-lang-slot]').forEach(s => s.outerHTML = langBtn()));
