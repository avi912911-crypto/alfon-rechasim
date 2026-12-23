/* אלפון רכסים, שלב 11: מחירים, רכישת מנוי, תנאי רכישה וביטול עסקה.
   כל עוד הפרטים חסרים או שהמכירה סגורה, המבקרים לא רואים כלום. מנהלים רואים טיוטה עם סימון של מה שחסר. */
(() => {
  const TERMS_VERSION = '2026-12-23';
  const sh = () => S.settings.shop || {};
  const num = v => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; };
  const nis = n => `${Number(n).toLocaleString('he-IL', { maximumFractionDigits: 2 })} ₪`;
  const PER = { 1: 'לחודש', 3: 'ל-3 חודשים', 6: 'לחצי שנה', 12: 'לשנה' };
  const per = m => PER[m] || `ל-${m} חודשים`;
  const mail = () => S.settings.contactEmail || '';
  const preview = () => !api.live || !!S.me.adminUser;
  const miss = t => `<mark class="miss">חסר: ${esc(t)}</mark>`;
  const val = (v, label) => v ? esc(v) : miss(label);

  function item(k) {
    const P = S.settings.printReq || {}, s = sh();
    return {
      sub: { price: num(S.settings.subPrice), link: safeUrl(S.settings.subLink), months: +s.subMonths || 12, supply: s.supplySub, title: 'מנוי לחיפוש לפי רחוב' },
      biz: { price: num(S.settings.bizPrice), link: safeUrl(S.settings.bizPayLink), months: +s.bizMonths || 12, supply: s.supplyBiz, title: 'רישום עסק, כרטיס רגיל' },
      promo: { price: num(s.promoPrice), link: safeUrl(s.promoLink), months: +s.bizMonths || 12, supply: s.supplyBiz, title: 'רישום עסק, נראות מוגברת' },
      print: { price: num(P.price), link: P.enabled ? safeUrl(P.payLink) : '', months: 0, supply: P.shipMsg, title: 'אלפון מודפס' }
    }[k];
  }
  function sellerMissing(st = S.settings) {
    const s = st.shop || {};
    return [[s.seller, 'שם הגוף המוכר'], [s.sellerId, 'מספר עמותה או עוסק'], [s.address, 'כתובת'], [s.phone, 'טלפון'], [st.contactEmail, 'מייל'], [s.vat, 'מע"מ'], [s.validUntil, 'תוקף המחירים']].filter(x => !x[0]).map(x => x[1]);
  }
  const expired = () => !!sh().validUntil && new Date(sh().validUntil + 'T23:59:59') < new Date();
  const isOpen = () => !!sh().open && !sellerMissing().length && !expired();
  const shown = () => isOpen() || preview();
  // אחרי שהמכירה נפתחה פעם אחת, התנאים והביטול נשארים זמינים לקונים גם אם היא נסגרת
  const after = () => shown() || !!(sh().opened && sh().seller && sh().address && sh().phone && mail());
  const on = k => { const i = item(k); return isOpen() && !!(i.price && i.link && i.supply); };
  window.shopOn = on; window.shopItem = item; window.shopOpen = isOpen; window.shopNis = nis; window.SHOP_TERMS = TERMS_VERSION;
  window.shopPrice = k => { const i = item(k); return i.price && isOpen() ? `<b class="amt">${nis(i.price)}</b> ${per(i.months)}` : 'המחיר יימסר בהמשך'; };

  // מנוי נמכר רק לתושב רשום ומאושר. השרת בודק זאת שוב
  const resident = () => ['member', 'paid'].includes(S.me.kind) || !!S.me.adminUser;
  const draft = () => isOpen() || !preview() ? '' : `<div class="note wait" style="margin-bottom:24px">${ic('eye')}<div><b>טיוטה. רק מנהלים רואים את העמוד הזה.</b><br>${sellerMissing().length ? 'הפרטים שחסרים מסומנים. ממלאים אותם בניהול, בלשונית "הגדרות".' : expired() ? 'תוקף המחירים עבר. מעדכנים אותו בניהול, בלשונית "הגדרות".' : 'כל פרטי המוכר מלאים. פותחים את המכירה בניהול, בלשונית "הגדרות".'}</div></div>`;
  const closed = title => `<div class="wrap page" style="max-width:720px"><div class="card"><h1>${title}</h1><div class="note wait">${ic('clock')}<div><b>המחירים יפורסמו כאן בקרוב.</b></div></div><div><a class="btn" href="#home">לעמוד הבית</a></div></div></div>`;
  const vatLine = () => ({ incl: 'המחירים סופיים וכוללים מע"מ.', none: 'המחירים סופיים. לא נוסף עליהם מע"מ.' })[sh().vat] || miss('האם המחיר כולל מע"מ');
  const validLine = () => `המחירים בתוקף עד ${sh().validUntil ? esc(fmtDate(sh().validUntil)) : miss('תאריך')}.`;
  const sellerHtml = () => { const s = sh(); return `<ul><li>שם: ${val(s.seller, 'שם הגוף')}</li><li>מספר רישום: ${val(s.sellerId, 'מספר עמותה או עוסק')}</li><li>כתובת: ${val(s.address, 'כתובת')}</li><li>טלפון: ${s.phone ? `<a href="tel:${esc(dig(s.phone))}"><bdi>${esc(s.phone)}</bdi></a>` : miss('טלפון')}</li><li>מייל: ${mail() ? `<a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : miss('מייל')}</li></ul>`; };

  /* ---------- מחירים ---------- */
  const priceBig = (k, small = '') => { const i = item(k); return `<div class="pbig">${small ? `<span class="small muted">${small}</span>` : ''}<span>${i.price ? `<b>${nis(i.price)}</b>` : miss('מחיר')} <span class="muted">${k === 'print' ? 'לעותק, כולל משלוח' : per(i.months)}</span></span></div>`; };
  const li = (icon, t) => `<li>${ic(icon)}<span>${t}</span></li>`;
  const visible = k => on(k) || !isOpen();
  function vPrices() {
    if (!shown()) return closed('מחירים');
    const cta = (k, href, label) => on(k) || !isOpen() ? `<a class="btn primary block" href="${href}">${label}</a>` : '';
    const cards = [
      visible('sub') ? `<section class="card pcard"><h2>מנוי לחיפוש לפי רחוב</h2><p class="muted">לתושבים שרוצים למצוא שכנים לפי כתובת.</p>${priceBig('sub')}
        <ul class="benefits">${li('home', 'למשפחות שנרשמו ואושרו באלפון')}${li('road', 'חיפוש וסינון משפחות לפי רחוב')}${li('users', 'עד 300 משפחות ביום עם פרטים מלאים, לפי מה שכל משפחה בחרה להציג')}${li('clock', `הפעלה: ${val(item('sub').supply, 'תוך כמה זמן מפעילים')}`)}${li('check', 'תשלום אחד, בלי חידוש אוטומטי')}</ul>${cta('sub', '#buy-sub', 'לרכישת מנוי')}</section>` : '',
      visible('biz') || visible('promo') ? `<section class="card pcard"><h2>רישום עסק</h2><p class="muted">לעסקים שרוצים שתושבי רכסים ימצאו אותם.</p>${visible('biz') ? priceBig('biz', 'כרטיס רגיל') : ''}${visible('promo') ? priceBig('promo', 'נראות מוגברת') : ''}
        <ul class="benefits">${li('store', 'כרטיס רגיל: שם, תחום, תיאור, טלפון וכתובת')}${li('star', 'נראות מוגברת: גם כרטיס מודגש, לוגו ומיקום בולט')}${li('clock', `עלייה לאתר: ${val(item('biz').supply, 'תוך כמה זמן מעלים')}, אחרי אישור מנהל`)}${li('check', 'תשלום אחד, בלי חידוש אוטומטי')}</ul>${cta(on('biz') ? 'biz' : 'promo', '#business', 'לרישום העסק')}</section>` : '',
      visible('print') ? `<section class="card pcard"><h2>אלפון מודפס</h2><p class="muted">למי שרוצה את האלפון ליד הטלפון בבית.</p>${priceBig('print')}
        <ul class="benefits">${li('book', 'המשפחות שהסכימו להופיע בהדפסה')}${li('store', 'מדריך עסקים ובעלי מקצוע')}${li('truck', `אספקה: ${val(item('print').supply, 'מתי שולחים')}`)}${li('check', 'עד 5 עותקים בהזמנה')}</ul>${cta('print', '#print-request', 'להזמנת עותק')}</section>` : ''
    ].filter(Boolean);
    return `<div class="wrap page"><div class="page-head"><h1>מחירים</h1><p class="muted" style="margin:0">החיפוש לפי שם וההרשמה של משפחות לאלפון נשארים בחינם.</p></div>${draft()}
      ${cards.length ? `<div class="pgrid">${cards.join('')}</div>` : `<div class="empty">${ic('clock')}<b>אין כרגע מוצרים למכירה.</b></div>`}
      <section class="card" style="margin-top:24px;gap:8px"><p style="margin:0">${vatLine()} ${validLine()}</p><p style="margin:0">התשלום בכרטיס אשראי, בדף מאובטח של חברת התשלומים. פרטי האשראי לא נשמרים באלפון.</p>
      <p style="margin:0">התחרטתם? אפשר לבטל. <a href="#terms">תנאי הרכישה והביטול</a> · <a href="#cancel">ביטול עסקה</a></p></section></div>`;
  }

  /* ---------- רכישת מנוי ---------- */
  const EMPTY_BUY = () => ({ name: '', phone: '', agree: false, errors: {}, busy: false, done: false });
  let B = EMPTY_BUY();
  function vBuySub() {
    const i = item('sub');
    if (!on('sub') && !preview()) return closed('רכישת מנוי');
    if (B.done) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1>נשאר רק התשלום</h1>
      <div class="summary"><div><span>מוצר</span><span>${i.title}</span></div><div><span>תקופה</span><span>${per(i.months)}</span></div><div><span>סך הכל לתשלום</span><span>${nis(i.price)}</span></div></div>
      <p style="margin:0">בדף התשלום כדאי למלא את המייל <bdi>${esc(S.me.email)}</bdi>, כדי שנזהה את התשלום. אחרי שנאשר אותו, המנוי יופעל ויגיע אליכם מייל עם פרטי העסקה.</p>
      <div class="actions"><a class="btn" href="#home">לעמוד הבית</a><a class="btn primary" href="${esc(i.link)}" target="_blank" rel="noopener">${ic('lock')}מעבר לתשלום מאובטח</a></div></div></div>`;
    const head = `<div class="page-head"><h1>רכישת מנוי</h1><p class="muted" style="margin:0">חיפוש משפחות לפי רחוב, ${per(i.months)}.</p></div>`;
    if (!S.me.real) return `<div class="wrap page">${head}${draft()}${loginBox('קודם נכנסים עם המייל', 'המנוי מיועד לתושבים רשומים. נכנסים עם המייל שאיתו נרשמה המשפחה.')}</div>`;
    if (!resident()) return `<div class="wrap page" style="max-width:760px">${head}${draft()}<section class="card"><div class="note wait">${ic('lock')}<div><b>המנוי מיועד לתושבים רשומים.</b><br>אפשר לקנות אותו אחרי שהמשפחה שלכם נרשמה ואושרה באלפון. ההרשמה בחינם.</div></div><div class="actions"><a class="btn" href="#prices">חזרה למחירים</a><a class="btn primary" href="#me">למצב ההרשמה שלי</a></div></section></div>`;
    const e = B.errors;
    return `<div class="wrap page" style="max-width:760px">${head}${draft()}
      ${S.me.subUntil ? `<div class="note ok" style="margin-bottom:24px">${ic('check')}<div>יש לכם מנוי עד ${esc(fmtDate(S.me.subUntil))}. רכישה נוספת תאריך אותו.</div></div>` : ''}
      <section class="card" aria-label="פרטי הרכישה">
      <div class="summary"><div><span>מוצר</span><span>${i.title}</span></div><div><span>חשבון</span><span><bdi>${esc(S.me.email)}</bdi></span></div><div><span>תקופה</span><span>${per(i.months)}, בלי חידוש אוטומטי</span></div><div><span>הפעלה</span><span>${val(i.supply, 'תוך כמה זמן מפעילים')}</span></div><div><span>סך הכל לתשלום</span><span>${i.price ? nis(i.price) : miss('מחיר')}</span></div></div>
      <p class="small muted" style="margin:0">${vatLine()} תשלום אחד בכרטיס אשראי.</p>
      <div class="two"><div class="f"><label for="sb-name">שם מלא</label><input id="sb-name" data-shb="name" autocomplete="name" maxlength="60" value="${esc(B.name)}" ${e.name ? 'aria-invalid="true" aria-describedby="sb-name-e"' : ''}>${err(e.name, 'sb-name-e')}</div>
      <div class="f"><label for="sb-phone">טלפון</label><input id="sb-phone" data-shb="phone" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(B.phone)}" ${e.phone ? 'aria-invalid="true" aria-describedby="sb-phone-e"' : ''}>${err(e.phone, 'sb-phone-e')}</div></div>
      <div class="f"><label class="check"><input type="checkbox" id="sb-agree" ${B.agree ? 'checked' : ''} ${e.agree ? 'aria-invalid="true" aria-describedby="sb-agree-e"' : ''}><span>קראתי ואני מאשר/ת את <a href="#terms" target="_blank">תנאי הרכישה והביטול</a> ואת <a href="#privacy" target="_blank">מדיניות הפרטיות</a></span></label>${err(e.agree, 'sb-agree-e')}</div>
      <div class="actions"><a class="btn" href="#prices">חזרה למחירים</a><button type="button" class="btn primary" data-sh-act="buy" ${B.busy || !on('sub') ? 'disabled' : ''}>${B.busy ? 'שומר…' : 'אישור והמשך לתשלום'}</button></div></section></div>`;
  }
  async function buy() {
    const er = {};
    if (!B.name.trim()) er.name = 'צריך למלא שם'; if (dig(B.phone).length < 9) er.phone = 'צריך מספר טלפון מלא'; if (!B.agree) er.agree = 'צריך לאשר את התנאים לפני התשלום';
    B.errors = er; if (Object.keys(er).length) { render(); focusErr(); return; }
    B.busy = true; render();
    try { await api.shopOrder({ kind: 'sub', name: B.name.trim(), phone: B.phone.trim(), terms_version: TERMS_VERSION }); B.done = true; } catch (e) { fail(e); }
    B.busy = false; render(true); window.scrollTo({ top: 0 });
  }
  window.shopSubCard = () => on('sub') && resident() ? `<section class="card"><h2>חיפוש לפי רחוב</h2><p class="muted" style="margin:0">מנויים יכולים לחפש באלפון גם לפי רחוב. ${nis(item('sub').price)} ${per(item('sub').months)}.</p><div><a class="btn" href="#buy-sub">לרכישת מנוי</a></div></section>` : '';

  /* ---------- תנאי רכישה וביטול ---------- */
  const waysHtml = () => { const s = sh(); return `<ul>
      <li>בטופס באתר: <a href="#cancel">ביטול עסקה</a></li>
      <li>במייל: ${mail() ? `<a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : miss('מייל')}</li>
      <li>בטלפון: ${s.phone ? `<a href="tel:${esc(dig(s.phone))}"><bdi>${esc(s.phone)}</bdi></a>` : miss('טלפון')}</li>
      <li>בדואר רשום: ${val(s.address, 'כתובת')}</li></ul>
      <p>בהודעה כותבים שם מלא ומספר זהות. כדאי להוסיף טלפון ומה קניתם, כדי שנטפל מהר.</p>`; };
  function vTerms() {
    if (!after()) return closed('תנאי רכישה וביטול');
    const s = sh();
    return `<div class="wrap page" style="max-width:760px"><div class="page-head"><h1>תנאי רכישה וביטול</h1></div>${draft()}<div class="card policy">
      <b>מי המוכר</b>${sellerHtml()}
      <b>מה אפשר לקנות</b><ul>
        <li>מנוי לחיפוש לפי רחוב: ${per(item('sub').months)}. נמכר רק לתושבים שהמשפחה שלהם רשומה ומאושרת באלפון. הפעלה: ${val(item('sub').supply, 'תוך כמה זמן מפעילים')}.</li>
        <li>רישום עסק, רגיל או בנראות מוגברת: ${per(item('biz').months)}. עלייה לאתר: ${val(item('biz').supply, 'תוך כמה זמן מעלים')}. עסק עולה רק אחרי אישור מנהל. אם לא נאשר אותו, נחזיר את כל התשלום.</li>
        <li>אלפון מודפס: עותק לשימוש אישי, במשלוח לכתובת שמסרתם. ${val(item('print').supply, 'מתי שולחים')}</li></ul>
      <b>מחיר ותשלום</b><p>המחירים מופיעים בעמוד <a href="#prices">המחירים</a>. ${vatLine()} ${validLine()} משלמים פעם אחת בכרטיס אשראי, בדף מאובטח של חברת התשלומים. פרטי האשראי לא נשמרים באלפון.</p>
      <b>בלי חידוש אוטומטי</b><p>מנוי ורישום עסק מסתיימים בסוף התקופה ששולמה. לא נחייב אתכם שוב בלי רכישה חדשה שלכם.</p>
      <b>אישור העסקה</b><p>אחרי שהתשלום מתקבל, נשלח אליכם מייל עם פרטי העסקה והדרכים לבטל אותה.</p>
      <b>ביטול מנוי או רישום עסק</b><ul>
        <li>אפשר לבטל תוך 14 ימים מיום העסקה או מיום קבלת מייל האישור, לפי המאוחר, גם אם כבר התחלתם להשתמש.</li>
        <li>נחזיר את התשלום תוך 14 ימים מקבלת הודעת הביטול. ננכה את החלק היחסי על הימים שבהם השירות פעל, ודמי ביטול של 5% מהמחיר או 100 ₪, הנמוך מביניהם.</li>
        <li>גם אחרי 14 ימים אפשר לבטל. השירות ייפסק תוך 3 ימי עסקים, או 6 ימי עסקים מיום המשלוח אם ביטלתם בדואר רשום, ונחזיר את החלק היחסי על התקופה שנשארה.</li></ul>
      <b>ביטול אלפון מודפס</b><p>אפשר לבטל מיום ההזמנה ועד 14 ימים מקבלת האלפון או מקבלת מייל האישור, לפי המאוחר. אם האלפון כבר הגיע, מחזירים אותו לכתובת שלמעלה. נחזיר את התשלום תוך 14 ימים, בניכוי דמי ביטול של 5% מהמחיר או 100 ₪, הנמוך מביניהם.</p>
      <b>פגם, איחור או אי התאמה</b><p>אם קיבלתם מוצר פגום, אם השירות לא ניתן בזמן או אם הוא שונה ממה שהובטח, אפשר לבטל ולקבל החזר בלי דמי ביטול.</p>
      <b>אזרח ותיק, אדם עם מוגבלות או עולה חדש</b><p>אם הרכישה כללה שיחה איתנו, גם בהודעות, אפשר לבטל תוך 4 חודשים, לפי התנאים שבחוק. ייתכן שנבקש תעודה מתאימה.</p>
      <b>איך מבטלים</b>${waysHtml()}
      <p>תנאים אלה לא גורעים מזכויות שהחוק נותן לכם.</p>
      <p class="small muted">עודכן ב-23.12.2026</p></div></div>`;
  }

  /* ---------- ביטול עסקה ---------- */
  const CK = { sub: 'מנוי לחיפוש לפי רחוב', biz: 'רישום עסק', print: 'אלפון מודפס' };
  const EMPTY_C = () => ({ kind: '', name: '', idn: '', phone: '', email: '', note: '', errors: {}, busy: false, done: false });
  let C = EMPTY_C();
  // ספרת ביקורת של תעודת זהות. דרכון או מספר אחר לא נחסמים, רק מספר בן 9 ספרות שגוי
  const idOk = v => { const d = dig(v); if (d.length < 5 || d.length > 10) return false; if (d.length !== 9) return true; return [...d].reduce((a, c, i) => { const x = +c * (i % 2 + 1); return a + (x > 9 ? x - 9 : x); }, 0) % 10 === 0; };
  function vCancel() {
    if (!after()) return closed('ביטול עסקה');
    if (C.done) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1>הודעת הביטול נשלחה</h1><div class="note ok">${ic('check')}<div><b>קיבלנו את הבקשה ב-${esc(fmtDate(new Date()))}.</b><br>נחזור אליכם אחרי הטיפול. אם שילמתם, ההחזר יבוצע לפי <a href="#terms">התנאים</a>, תוך 14 ימים.</div></div><div><a class="btn" href="#home">לעמוד הבית</a></div></div></div>`;
    const e = C.errors, F = (k, label, attrs, hint = '') => `<div class="f"><label for="cn-${k}">${label}</label><input id="cn-${k}" data-shc="${k}" ${attrs} value="${esc(C[k])}" ${e[k] ? 'aria-invalid="true"' : ''} aria-describedby="cn-${k}-h cn-${k}-e">${hint ? `<span class="hint" id="cn-${k}-h">${hint}</span>` : ''}${err(e[k], `cn-${k}-e`)}</div>`;
    return `<div class="wrap page" style="max-width:760px"><div class="page-head"><h1>ביטול עסקה</h1><p class="muted" style="margin:0">ממלאים את הפרטים, ואנחנו מטפלים בביטול ובהחזר. לא צריך להסביר למה.</p></div>${draft()}
      <section class="card" aria-label="טופס ביטול">
      <div class="f"><label for="cn-kind">מה לבטל?</label><select id="cn-kind" data-shc="kind" ${e.kind ? 'aria-invalid="true" aria-describedby="cn-kind-e"' : ''}><option value="">בוחרים מהרשימה</option>${Object.entries(CK).map(([k, l]) => `<option value="${k}" ${C.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${err(e.kind, 'cn-kind-e')}</div>
      <div class="two">${F('name', 'שם מלא', 'autocomplete="name" maxlength="60"')}${F('idn', 'מספר זהות', 'inputmode="numeric" maxlength="10" dir="ltr" autocomplete="off"', 'נדרש לפי החוק. נמחק אחרי שהבקשה מטופלת.')}</div>
      <div class="two">${F('phone', 'טלפון', 'inputmode="tel" autocomplete="tel" maxlength="20"')}${F('email', 'המייל שאיתו קניתם', 'type="email" dir="ltr" autocomplete="email" maxlength="120"')}</div>
      <div class="f"><label for="cn-note">משהו שכדאי שנדע <span class="hint">(לא חובה)</span></label><textarea id="cn-note" data-shc="note" rows="3" maxlength="500">${esc(C.note)}</textarea></div>
      <div class="actions"><a class="btn" href="#terms">תנאי הביטול</a><button type="button" class="btn primary" data-sh-act="cancel" ${C.busy ? 'disabled' : ''}>${C.busy ? 'שולח…' : 'שליחת הודעת ביטול'}</button></div></section>
      <section class="card policy" style="margin-top:24px"><h2 style="margin:0">דרכים נוספות לבטל</h2>${waysHtml()}</section></div>`;
  }
  async function cancel() {
    const er = {};
    if (!C.kind) er.kind = 'צריך לבחור מה לבטל'; if (!C.name.trim()) er.name = 'צריך למלא שם'; if (!idOk(C.idn)) er.idn = 'מספר הזהות לא תקין';
    if (dig(C.phone).length < 9) er.phone = 'צריך מספר טלפון מלא'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.email.trim())) er.email = 'צריך כתובת מייל מלאה';
    C.errors = er; if (Object.keys(er).length) { render(); focusErr(); return; }
    if (!(await needHuman())) return;
    C.busy = true; render();
    try { await api.cancelRequest({ kind: C.kind, name: C.name.trim(), id_number: dig(C.idn), phone: C.phone.trim(), email: C.email.trim(), note: C.note.trim() }); C = EMPTY_C(); C.done = true; } catch (e) { fail(e); }
    C.busy = false; render(true); window.scrollTo({ top: 0 });
  }

  /* ---------- קישורים בכל עמוד, ובעמוד הבית גם דרכי הביטול ---------- */
  window.shopFoot = () => after() ? (shown() ? '<span aria-hidden="true">·</span><a href="#prices">מחירים</a>' : '') + '<span aria-hidden="true">·</span><a href="#terms">תנאי רכישה</a><span aria-hidden="true">·</span><a href="#cancel"><b>ביטול עסקה</b></a>' : '';
  window.shopDrawer = item => after() ? (shown() ? item('#prices', 'cart', 'מחירים', ['#E3F0FA', '#1768A5']) : '') + item('#cancel', 'x', 'ביטול עסקה', ['#E3F0FA', '#1768A5']) : '';
  window.shopPolicy = () => after() ? `<b>רכישות וביטולים</b><p>כשקונים באתר נשמרים השם, הטלפון, המייל, המוצר, הסכום ומועד אישור התנאים, כדי לספק את השירות ולתעד את העסקה. בבקשת ביטול נשמר גם מספר זהות, כי החוק דורש אותו. הוא נמחק כשמנהל מסמן שהבקשה טופלה.</p>` : '';
  const home0 = VIEWS.home;
  VIEWS.home = () => home0() + (after() ? `<div class="wrap"><section class="card cancel-strip" aria-label="ביטול עסקה"><div><h2>קניתם באתר ורוצים לבטל?</h2><p>שולחים שם ומספר זהות באחת הדרכים: בטופס, במייל ${mail() ? `<a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : miss('מייל')}, בטלפון ${sh().phone ? `<a href="tel:${esc(dig(sh().phone))}"><bdi>${esc(sh().phone)}</bdi></a>` : miss('טלפון')} או בדואר רשום אל ${val(sh().address, 'כתובת')}.</p></div><a class="btn" href="#cancel">ביטול עסקה</a></section></div>` : '');
  Object.assign(VIEWS, { prices: vPrices, 'buy-sub': vBuySub, terms: vTerms, cancel: vCancel });
  Object.assign(NAVKEY, { prices: '', 'buy-sub': '', terms: '', cancel: '' });

  /* ---------- ניהול ---------- */
  const KIND = { sub: 'מנוי', biz: 'עסק רגיל', promo: 'עסק בנראות מוגברת', print: 'אלפון מודפס' };
  function admShop(d) {
    const o = d.shopOrders || [], c = d.cancels || [];
    const askBtn = (key, act, id, label, sure, cls = '') => A().confirm === key ? `<button type="button" class="btn danger sm" data-sh-act="${act}" data-id="${id}">${sure}</button>` : `<button type="button" class="btn sm ${cls}" data-askdel="${key}">${label}</button>`;
    return `<div style="display:grid;gap:24px"><section class="card"><h2>בקשות ביטול (${c.filter(x => x.status === 'new').length} ממתינות)</h2>
      <p class="muted" style="margin:0">מחזירים את הכסף באתר של חברת התשלומים, תוך 14 ימים מהבקשה. אחר כך מסמנים כאן שטופל. הסימון שולח מייל לקונה ומוחק את מספר הזהות.</p>
      <div class="tbl">${c.map(x => `<div class="trow biz"><div><b>${esc(x.name)}</b><div class="small muted">${esc(CK[x.kind] || '')} · ${esc(x.phone)} · <bdi>${esc(x.email)}</bdi>${x.id_number ? ` · זהות ${esc(x.id_number)}` : ''} · ${esc(fmtTime(x.created_at))}</div>${x.note ? `<p style="margin:6px 0 0">${esc(x.note)}</p>` : ''}</div>${x.status === 'new' ? `<span class="status wait">${ic('clock')}להחזיר עד ${esc(fmtDate(new Date(x.created_at).getTime() + 14 * 864e5))}</span>` : `<span class="status ok">${ic('check')}טופל</span>`}<div class="tacts">${x.status === 'new' ? askBtn('cancel:' + x.id, 'cancel-done', x.id, 'סימון שטופל', 'הכסף הוחזר, לסמן') : ''}</div></div>`).join('') || '<p class="muted">אין בקשות ביטול.</p>'}</div></section>
      <section class="card"><h2>רכישות של מנויים ועסקים (${o.length})</h2><p class="muted" style="margin:0">בודקים שהתשלום הגיע לחברת התשלומים, ואז מאשרים כאן. האישור מפעיל מנוי מיד, ושולח לקונה מייל עם פרטי העסקה. את כרטיס העסק מאשרים בלשונית "עסקים".</p>
      <div class="tbl">${o.map(x => `<div class="trow biz"><div><b>${esc(x.name)}</b> · ${esc(KIND[x.kind] || '')} · ${nis(x.amount)}<div class="small muted">${esc(x.phone)} · <bdi>${esc(x.email)}</bdi> · ${esc(fmtTime(x.created_at))}${x.until ? ` · בתוקף עד ${esc(fmtDate(x.until))}` : ''}</div></div>${stChip(x.status)}<div class="tacts">${x.status === 'new' ? askBtn('pay:' + x.id, 'paid', x.id, 'התשלום התקבל', 'כן, התקבל', 'primary') : ''}${x.status !== 'cancelled' ? askBtn('stop:' + x.id, 'stop', x.id, 'ביטול', 'לבטל את הרכישה') : ''}</div></div>`).join('') || '<p class="muted">עוד אין רכישות.</p>'}</div></section></div>`;
  }
  window.shopSettingsCard = sf => {
    const s = sf.shop || {}, m = sellerMissing(sf);
    const T = (path, label, v, attrs = '', hint = '') => { const id = 'sf-' + path.replace('.', '-'); return `<div class="f"><label for="${id}">${label}</label><input id="${id}" data-sf="${path}" value="${esc(v || '')}" ${attrs}>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`; };
    const Sel = (path, label, v, opts) => { const id = 'sf-' + path.replace('.', '-'); return `<div class="f"><label for="${id}">${label}</label><select id="${id}" data-sf="${path}">${opts.map(([k, l]) => `<option value="${k}" ${String(v || '') === String(k) ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`; };
    const money = 'inputmode="decimal" placeholder="סכום בשקלים"', url = 'type="url" dir="ltr" placeholder="https://"';
    const months = [[1, 'חודש'], [3, '3 חודשים'], [6, 'חצי שנה'], [12, 'שנה']];
    return `<section class="card"><h2>מחירים ותשלומים</h2>
      <h3 style="margin:0">מי המוכר</h3>
      <div class="two">${T('shop.seller', 'שם הגוף שמקבל את הכסף', s.seller, 'maxlength="80"')}${T('shop.sellerId', 'מספר עמותה או עוסק', s.sellerId, 'maxlength="20" inputmode="numeric"')}</div>
      <div class="two">${T('shop.address', 'כתובת למכתבים ולהחזרות', s.address, 'maxlength="120"')}${T('shop.phone', 'טלפון לביטולים', s.phone, 'maxlength="20" inputmode="tel"')}</div>
      <div class="two">${T('contactEmail', 'המייל של האלפון', sf.contactEmail, 'type="email" dir="ltr"', 'גם לפניות בנושא פרטיות ופרסום')}${Sel('shop.vat', 'מע"מ', s.vat, [['', 'עוד לא נקבע'], ['incl', 'המחיר כולל מע"מ'], ['none', 'לא נוסף מע"מ']])}</div>
      ${T('shop.validUntil', 'המחירים בתוקף עד', s.validUntil, 'type="date"', 'אחרי התאריך המכירה נסגרת לבד, עד שמעדכנים')}
      <h3 style="margin:0">מנוי לחיפוש לפי רחוב</h3>
      <div class="two">${T('subPrice', 'מחיר סופי', sf.subPrice, money)}${Sel('shop.subMonths', 'תקופה', s.subMonths || 12, months)}</div>
      ${T('subLink', 'קישור לתשלום', sf.subLink, url)}${T('shop.supplySub', 'תוך כמה זמן מפעילים', s.supplySub, 'maxlength="80" placeholder="למשל: תוך 2 ימי עסקים מהתשלום"')}
      <h3 style="margin:0">רישום עסק</h3>
      <div class="two">${T('bizPrice', 'מחיר כרטיס רגיל', sf.bizPrice, money)}${T('bizPayLink', 'קישור לתשלום', sf.bizPayLink, url)}</div>
      <div class="two">${T('shop.promoPrice', 'מחיר נראות מוגברת', s.promoPrice, money)}${T('shop.promoLink', 'קישור לתשלום', s.promoLink, url)}</div>
      <div class="two">${Sel('shop.bizMonths', 'תקופה', s.bizMonths || 12, months)}${T('shop.supplyBiz', 'תוך כמה זמן מעלים', s.supplyBiz, 'maxlength="80"')}</div>
      <p class="small muted" style="margin:0">המחיר והקישור של האלפון המודפס נמצאים בלשונית "אלפון מודפס".</p>
      <label class="check"><input type="checkbox" data-sfchk="shop.open" ${s.open ? 'checked' : ''}><span><b>לפתוח את המכירה באתר</b></span></label>
      ${m.length ? `<div class="note wait">${ic('alert')}<div>עוד חסרים: ${m.map(esc).join(', ')}. המכירה תיפתח רק אחרי שהכול מלא.</div></div>` : ''}
      <div class="actions"><a class="btn" href="#prices">לצפייה בעמוד המחירים</a><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>`;
  };
  if (window.ADM_X) {
    const t0 = window.ADM_X.tabs;
    window.ADM_X.tabs = d => { const n = (d.shopOrders || []).filter(x => x.status === 'new').length + (d.cancels || []).filter(x => x.status === 'new').length; return t0(d).concat([['shop', 'רכישות וביטולים' + (n ? ` (${n})` : '')]]); };
    window.ADM_X.bodies.shop = admShop;
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => { const d = e.target.dataset; if (d.shb) B[d.shb] = e.target.value; if (d.shc) C[d.shc] = e.target.value; });
  document.addEventListener('change', e => { if (e.target.id === 'sb-agree') B.agree = e.target.checked; if (e.target.dataset.sfchk === 'shop.open' && e.target.checked && A().setForm) setPath(A().setForm, 'shop.opened', true); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sh-act]'); if (!t) return;
    const id = t.dataset.id;
    switch (t.dataset.shAct) {
      case 'buy': buy(); return;
      case 'cancel': cancel(); return;
      case 'paid': adminDo(() => api.adminUpdate('shop_orders', id, { status: 'paid' }), 'התשלום אושר'); return;
      case 'stop': adminDo(() => api.adminUpdate('shop_orders', id, { status: 'cancelled' }), 'הרכישה בוטלה'); return;
      case 'cancel-done': adminDo(() => api.adminUpdate('cancel_requests', id, { status: 'done' }), 'סומן שטופל'); return;
    }
  });
  window.addEventListener('hashchange', () => { if (B.done && location.hash !== '#buy-sub') B = EMPTY_BUY(); if (C.done && location.hash !== '#cancel') C = EMPTY_C(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-act="logout"]')) { B = EMPTY_BUY(); C = EMPTY_C(); } }, true);
  if (['#prices', '#buy-sub', '#terms', '#cancel'].includes(location.hash)) render(true);
})();
