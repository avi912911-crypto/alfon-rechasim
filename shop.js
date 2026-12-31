/* אלפון רכסים, שלב 11: מחירים, תנאי רכישה וביטול עסקה.
   כל עוד הפרטים חסרים או שהמכירה סגורה, המבקרים לא רואים כלום. מנהלים רואים טיוטה עם סימון של מה שחסר. */
(() => {
  const TERMS_VERSION = '2026-12-31';
  const sh = () => S.settings.shop || {};
  const num = v => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; };
  const nis = n => `${Number(n).toLocaleString('he-IL', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₪`;
  const PER = { 1: 'לחודש', 3: 'ל-3 חודשים', 6: 'לחצי שנה', 12: 'לשנה' };
  const per = m => PER[m] || `ל-${m} חודשים`;
  const mail = () => S.settings.contactEmail || '';
  const preview = () => !api.live || !!S.me.adminUser;
  const miss = t => `<mark class="miss">חסר: ${esc(t)}</mark>`;
  const val = (v, label) => v ? esc(v) : miss(label);

  const adPrice = s => s.adPrice == null ? '50' : s.adPrice;
  function item(k) {
    const P = S.settings.printReq || {}, s = sh();
    return {
      biz: { price: num(S.settings.bizPrice), link: safeUrl(S.settings.bizPayLink), months: +s.bizMonths || 12, supply: s.supplyBiz, title: 'רישום עסק, כרטיס רגיל' },
      promo: { price: num(s.promoPrice), link: safeUrl(s.promoLink), months: +s.bizMonths || 12, supply: s.supplyBiz, title: 'רישום עסק, נראות מוגברת' },
      // פרסומת: אותה תקופה כמו רישום עסק, אלא אם נקבעה אחרת בניהול
      ad: { price: num(adPrice(s)), link: '', months: +s.adMonths || +s.bizMonths || 12, supply: s.supplyBiz, title: 'פרסומת באתר' },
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
  const hyp = (s = sh()) => s.hyp === true;
  const on = k => { const i = item(k); return isOpen() && !!(i.price && (i.link || (hyp() && k !== 'print')) && i.supply); };
  // מה חסר לכל מוצר כדי שיוצג למכירה
  function notReady(st = S.settings) {
    const s = st.shop || {}, P = st.printReq || {}, need = a => a.filter(x => !x[0]).map(x => x[1]);
    return [['עסק, כרטיס רגיל', need([[num(st.bizPrice), 'מחיר'], [hyp(s) || safeUrl(st.bizPayLink), 'קישור לתשלום'], [s.supplyBiz, 'תוך כמה זמן מעלים']])], ['עסק, נראות מוגברת', need([[num(s.promoPrice), 'מחיר'], [hyp(s) || safeUrl(s.promoLink), 'קישור לתשלום'], [s.supplyBiz, 'תוך כמה זמן מעלים']])], ['אלפון מודפס', P.enabled ? need([[num(P.price), 'מחיר'], [safeUrl(P.payLink), 'קישור לתשלום'], [P.shipMsg, 'מתי שולחים']]) : ['פתיחת ההזמנות בלשונית "אלפון מודפס"']]].filter(x => x[1].length);
  }
  const readyHtml = st => { const l = notReady(st); return l.length ? `<div class="note wait">${ic('alert')}<div><b>מוצרים שעוד אי אפשר לשלם עליהם באתר, ומה חסר:</b><ul style="margin:6px 0 0;padding-inline-start:20px">${l.map(([n, m]) => `<li>${n}: ${m.join(', ')}</li>`).join('')}</ul></div></div>` : `<div class="note ok">${ic('check')}<div>כל המוצרים מוכנים למכירה.</div></div>`; };
  window.shopOn = on; window.shopItem = item; window.shopOpen = isOpen; window.shopHyp = () => isOpen() && hyp(); window.shopNis = nis; window.SHOP_TERMS = TERMS_VERSION;
  window.shopPrice = k => { const i = item(k); return i.price && isOpen() ? `<b class="amt">${nis(i.price)}</b> ${per(i.months)}` : 'המחיר יימסר בהמשך'; };

  const draft = () => isOpen() || !preview() ? '' : `<div class="note wait" style="margin-bottom:24px">${ic('eye')}<div><b>טיוטה. רק מנהלים רואים את העמוד הזה.</b><br>${sellerMissing().length ? 'הפרטים שחסרים מסומנים. ממלאים אותם בניהול, בלשונית "הגדרות".' : expired() ? 'תוקף המחירים עבר. מעדכנים אותו בניהול, בלשונית "הגדרות".' : 'כל פרטי המוכר מלאים. פותחים את המכירה בניהול, בלשונית "הגדרות".'}</div></div>`;
  const closed = title => `<div class="wrap page" style="max-width:720px"><div class="card"><h1>${title}</h1><div class="note wait">${ic('clock')}<div><b>המחירים יפורסמו כאן בקרוב.</b></div></div><div><a class="btn" href="#home">לעמוד הבית</a></div></div></div>`;
  const vatLine = () => ({ incl: 'המחירים סופיים וכוללים מע"מ.', none: 'המחירים סופיים. לא נוסף עליהם מע"מ.' })[sh().vat] || miss('האם המחיר כולל מע"מ');
  const validLine = () => `המחירים בתוקף עד ${sh().validUntil ? esc(fmtDate(sh().validUntil)) : miss('תאריך')}, ולא ישתנו עד אז. אחרי התאריך הזה הם עשויים להשתנות. שינוי לא חל על מי שכבר שילם.`;
  const priceList = () => `<ul>${[['biz', 'רישום עסק, כרטיס רגיל'], ['promo', 'רישום עסק, נראות מוגברת'], ['ad', 'פרסומת באתר'], ['print', 'אלפון מודפס']].filter(([k]) => item(k).price).map(([k, l]) => `<li>${l}: <strong>${nis(item(k).price)}</strong> ${k === 'print' ? 'לעותק, כולל משלוח' : per(item(k).months)}</li>`).join('')}</ul>`;
  const sellerHtml = () => { const s = sh(); return `<ul><li>שם: ${val(s.seller, 'שם הגוף')}</li><li>מספר רישום: ${val(s.sellerId, 'מספר עמותה או עוסק')}</li><li>כתובת: ${val(s.address, 'כתובת')}</li><li>טלפון: ${s.phone ? `<a href="tel:${esc(dig(s.phone))}"><bdi>${esc(s.phone)}</bdi></a>` : miss('טלפון')}</li><li>מייל: ${mail() ? `<a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : miss('מייל')}</li></ul>`; };

  /* ---------- מחירים ---------- */
  const priceBig = (k, small = '') => { const i = item(k); return `<div class="pbig">${small ? `<span class="small muted">${small}</span>` : ''}<span>${i.price ? `<b>${nis(i.price)}</b>` : miss('מחיר')} <span class="muted">${k === 'print' ? 'לעותק, כולל משלוח' : per(i.months)}</span></span></div>`; };
  const li = (icon, t) => `<li>${ic(icon)}<span>${t}</span></li>`;
  // מחיר שנקבע מוצג לכולם גם לפני שיש קישור לתשלום
  const visible = k => on(k) || !isOpen() || (k !== 'print' && item(k).price > 0);
  function vPrices() {
    if (!shown()) return closed('מחירים');
    const cta = (k, href, label) => visible(k) ? `<a class="btn primary block" href="${href}">${label}</a>` : '';
    const cards = [
      visible('biz') || visible('promo') ? `<section class="card pcard"><h2>רישום עסק</h2><p class="muted">לעסקים שרוצים שתושבי רכסים ימצאו אותם.</p>${visible('biz') ? priceBig('biz', 'כרטיס רגיל') : ''}${visible('promo') ? priceBig('promo', 'נראות מוגברת') : ''}
        <ul class="benefits">${li('store', 'כרטיס רגיל: שם, תחום, תיאור, טלפון וכתובת')}${li('star', 'נראות מוגברת: גם כרטיס מודגש, לוגו ומיקום בולט')}${li('clock', `עלייה לאתר: ${val(item('biz').supply, 'תוך כמה זמן מעלים')}, אחרי אישור מנהל`)}${li('check', 'תשלום אחד, בלי חידוש אוטומטי')}</ul>${cta(visible('biz') ? 'biz' : 'promo', '#business', 'לרישום העסק')}</section>` : '',
      `<section class="card pcard"><h2>בעלי מקצוע</h2><p class="muted">לחשמלאים, אינסטלטורים, טכנאים וכל מי שנותן שירות.</p><div class="pbig"><span class="small muted">כרטיס רגיל</span><span><b>בחינם</b></span></div>${visible('promo') ? priceBig('promo', 'נראות מוגברת, למי שרוצה') : ''}
        <ul class="benefits">${li('wrench', 'הופעה בעמוד בעלי המקצוע ובחיפוש')}${li('phone', 'כרטיס עם מקצוע, אזור שירות וחיוג בלחיצה')}${li('check', 'הכרטיס הרגיל בלי תשלום, גם בהמשך')}</ul><a class="btn primary block" href="#add-pro">להצטרפות בחינם</a></section>`,
      visible('ad') ? `<section class="card pcard"><h2>פרסומת באתר</h2><p class="muted">לעסקים שרוצים להופיע במקום בולט בעמודי האלפון.</p>${priceBig('ad')}
        <ul class="benefits">${li('eye', 'תמונת פרסומת שלכם בשטחי הפרסום באתר')}${li('clock', `עלייה לאתר: ${val(item('ad').supply, 'תוך כמה זמן מעלים')}, אחרי אישור מנהל`)}${li('check', 'תשלום אחד, בלי חידוש אוטומטי')}</ul>${mail() ? `<a class="btn primary block" href="mailto:${esc(mail())}?subject=${encodeURIComponent('פרסומת באלפון רכסים')}">להזמנת פרסומת במייל</a>` : ''}</section>` : '',
      visible('print') ? `<section class="card pcard"><h2>אלפון מודפס</h2><p class="muted">למי שרוצה את האלפון ליד הטלפון בבית.</p>${priceBig('print')}
        <ul class="benefits">${li('book', 'המשפחות שהסכימו להופיע בהדפסה')}${li('store', 'מדריך עסקים ובעלי מקצוע')}${li('truck', `אספקה: ${val(item('print').supply, 'מתי שולחים')}`)}${li('check', 'עד 5 עותקים בהזמנה')}</ul>${cta('print', '#print-request', 'להזמנת עותק')}</section>` : ''
    ].filter(Boolean);
    return `<div class="wrap page"><div class="page-head"><h1>מחירים</h1><p class="muted" style="margin:0">החיפוש לפי שם, ההרשמה של משפחות והכרטיס הרגיל של בעלי מקצוע הם בחינם.</p></div>${draft()}
      ${isOpen() && S.me.adminUser && notReady().length ? `<div style="margin-bottom:24px">${readyHtml(S.settings)}<p class="small muted">רק מנהלים רואים את ההודעה הזו.</p></div>` : ''}
      ${cards.length ? `<div class="pgrid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${cards.join('')}</div>` : `<div class="empty">${ic('clock')}<b>המוצרים יעלו למכירה בקרוב.</b></div>`}
      <section class="card" style="margin-top:24px;gap:8px"><p style="margin:0">${vatLine()} ${validLine()}</p><p style="margin:0">התשלום בכרטיס אשראי, בדף מאובטח של חברת התשלומים. פרטי האשראי לא נשמרים באלפון.</p>
      <p style="margin:0">התחרטתם? אפשר לבטל. <a href="#terms">תנאי הרכישה והביטול</a> · <a href="#cancel">ביטול עסקה</a></p></section></div>`;
  }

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
        <li>רישום עסק, רגיל או בנראות מוגברת: ${per(item('biz').months)}. עלייה לאתר: ${val(item('biz').supply, 'תוך כמה זמן מעלים')}. עסק עולה רק אחרי אישור מנהל. אם לא נאשר אותו, נחזיר את כל התשלום.</li>
        <li>בעלי מקצוע: הכרטיס הרגיל בחינם. נראות מוגברת היא בתשלום, למי שרוצה, ובאותו מחיר ובאותה תקופה כמו לעסק. בסוף התקופה הכרטיס נשאר באתר ככרטיס רגיל, בחינם.</li>
        <li>פרסומת באתר: תמונה בשטחי הפרסום, ${per(item('ad').months)}. גם פרסומת עולה רק אחרי אישור מנהל, ואם לא נאשר אותה, נחזיר את כל התשלום.</li>
        <li>אלפון מודפס: עותק לשימוש אישי, במשלוח לכתובת שמסרתם. ${val(item('print').supply, 'מתי שולחים')}</li></ul>
      <b>מחיר ותשלום</b>${priceList()}<p>המחירים מופיעים גם בעמוד <a href="#prices">המחירים</a>. ${vatLine()} ${validLine()} משלמים פעם אחת בכרטיס אשראי, בדף מאובטח של חברת התשלומים. פרטי האשראי לא נשמרים באלפון.</p>
      <b>קוד קופון</b><p>מי שקיבל מאיתנו קוד קופון יכול להקליד אותו ברישום העסק, לפני השליחה. המחיר אחרי ההנחה מוצג לפני האישור. ההנחה חלה על רכישה אחת, אפשר להשתמש בקוד אחד בכל רכישה, ורק כל עוד הוא בתוקף. אם מבטלים, ההחזר ודמי הביטול מחושבים לפי הסכום ששולם בפועל.</p>
      <b>בלי חידוש אוטומטי</b><p>רישום עסק או פרסומת מסתיימים בסוף התקופה ששולמה. לא נחייב אתכם שוב בלי רכישה חדשה שלכם. לפני סוף התקופה של רישום עסק נשלח תזכורת במייל, ואפשר לחדש באזור האישי. עסק שלא חודש יורד מהאתר, וחוזר אחרי חידוש. בעל מקצוע שלא חידש נראות מוגברת נשאר באתר ככרטיס רגיל. חידוש לפני הסוף מוסיף זמן על הימים שנשארו.</p>
      <b>אישור העסקה</b><p>אחרי שהתשלום מתקבל, נשלח אליכם מייל עם פרטי העסקה והדרכים לבטל אותה.</p>
      <b>ביטול רישום עסק או פרסומת</b><ul>
        <li>אפשר לבטל תוך 14 ימים מיום העסקה או מיום קבלת מייל האישור, לפי המאוחר, גם אם כבר התחלתם להשתמש.</li>
        <li>נחזיר את התשלום תוך 14 ימים מקבלת הודעת הביטול. ננכה את החלק היחסי על הימים שבהם השירות פעל, ודמי ביטול של 5% מהמחיר או 100 ₪, הנמוך מביניהם.</li>
        <li>גם אחרי 14 ימים אפשר לבטל. השירות ייפסק תוך 3 ימי עסקים, או 6 ימי עסקים מיום המשלוח אם ביטלתם בדואר רשום, ונחזיר את החלק היחסי על התקופה שנשארה.</li></ul>
      <b>ביטול אלפון מודפס</b><p>אפשר לבטל מיום ההזמנה ועד 14 ימים מקבלת האלפון או מקבלת מייל האישור, לפי המאוחר. אם האלפון כבר הגיע, מחזירים אותו לכתובת שלמעלה. נחזיר את התשלום תוך 14 ימים, בניכוי דמי ביטול של 5% מהמחיר או 100 ₪, הנמוך מביניהם.</p>
      <b>פגם, איחור או אי התאמה</b><p>אם קיבלתם מוצר פגום, אם השירות לא ניתן בזמן או אם הוא שונה ממה שהובטח, אפשר לבטל ולקבל החזר בלי דמי ביטול.</p>
      <b>אזרח ותיק, אדם עם מוגבלות או עולה חדש</b><p>אם הרכישה כללה שיחה איתנו, גם בהודעות, אפשר לבטל תוך 4 חודשים, לפי התנאים שבחוק. ייתכן שנבקש תעודה מתאימה.</p>
      <b>איך מבטלים</b>${waysHtml()}
      <p>תנאים אלה לא גורעים מזכויות שהחוק נותן לכם.</p>
      <p class="small muted">עודכן ב-31.12.2026</p></div></div>`;
  }

  /* ---------- ביטול עסקה ---------- */
  const CK = { biz: 'רישום עסק או פרסומת', print: 'אלפון מודפס' };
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
  window.shopPolicy = () => after() ? `<b>רכישות וביטולים</b><p>כשקונים באתר נשמרים השם, הטלפון, המייל, המוצר, הסכום ומועד אישור התנאים, כדי לספק את השירות ולתעד את העסקה. בבקשת ביטול נשמר גם מספר זהות, כי החוק דורש אותו. הוא נמחק כשמנהל מסמן שהבקשה טופלה.${hyp() ? ' כשעוברים לתשלום, השם, הטלפון, המייל והסכום נשלחים לחברת הסליקה כדי לפתוח את דף התשלום ולהפיק חשבונית. פרטי האשראי נמסרים רק לה.' : ''}</p>` : '';
  const home0 = VIEWS.home;
  VIEWS.home = () => home0() + (after() ? `<div class="wrap"><section class="card cancel-strip" aria-label="ביטול עסקה"><div><h2>קניתם באתר ורוצים לבטל?</h2><p>שולחים שם ומספר זהות באחת הדרכים: בטופס, במייל ${mail() ? `<a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : miss('מייל')}, בטלפון ${sh().phone ? `<a href="tel:${esc(dig(sh().phone))}"><bdi>${esc(sh().phone)}</bdi></a>` : miss('טלפון')} או בדואר רשום אל ${val(sh().address, 'כתובת')}.</p></div><a class="btn" href="#cancel">ביטול עסקה</a></section></div>` : '');
  /* ---------- תשלום בדף של חברת הסליקה ---------- */
  let payBusy = false, myO = null, myB = [], myFor = '';
  async function payGo(id) {
    if (payBusy) return; payBusy = true; toast('פותחים את דף התשלום…');
    try {
      const u = await api.payStart(id); if (!String(u).startsWith('https://pay.hyp.co.il/p/?') && api.live) throw new Error('pay_refused');
      location.href = u;
    } catch (e) { fail(e); }
    setTimeout(() => { payBusy = false; }, 1500);
  }
  window.addEventListener('pageshow', e => { if (e.persisted) { payBusy = false; myO = null; } });
  // ביציאה מהאזור האישי הרשימה נשכחת, כדי שבכניסה הבאה תיטען מחדש
  window.addEventListener('hashchange', () => { if (location.hash !== '#me') myO = null; });
  // תשלום שהתחיל ולא הושלם מחכה באזור האישי
  const me0 = VIEWS.me, FRESH = 6.5 * 864e5;
  const isoToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
  const daysTo = d => Math.round((new Date(d) - new Date(isoToday())) / 864e5);
  const kindOf = b => b.plan === 'promoted' ? 'promo' : 'biz';
  const isFree = b => b.cat === 'pro' && b.plan !== 'promoted';
  const renewable = b => !isFree(b) && window.shopHyp() && b.status === 'approved' && !!b.paid_until && daysTo(b.paid_until) <= 10 && item(kindOf(b)).price > 0;
  // חידוש: רכישה פתוחה באותו מחיר משמשת שוב, כדי שלא יצטברו רכישות
  async function renewGo(id) {
    const b = myB.find(x => x.id === id); if (!b || payBusy) return; payBusy = true;
    try {
      const k = kindOf(b), o = (myO || []).find(x => x.ref === id && x.status === 'new' && x.kind === k && +x.amount === item(k).price && Date.now() - new Date(x.created_at) < FRESH);
      const oid = o ? o.id : (await api.shopOrder({ kind: k, name: b.name, phone: b.phone, ref: id, terms_version: TERMS_VERSION })).id;
      payBusy = false; await payGo(oid);
    } catch (e) { payBusy = false; fail(e); }
  }
  function bizCards() {
    if (!myB.length) return '';
    return `<section class="card" aria-labelledby="mb-t"><h2 id="mb-t">${myB.every(b => b.cat === 'pro') ? 'הכרטיס המקצועי שלי' : 'העסקים שלי'}</h2><div class="tbl">${myB.map(b => {
      const pro = b.cat === 'pro', d = b.paid_until && !isFree(b) ? daysTo(b.paid_until) : null, over = d !== null && d < 0, k = kindOf(b);
      const st = b.status === 'pending' ? ['wait', 'clock', 'ממתין לאישור מנהל'] : b.status === 'rejected' ? ['bad', 'x', 'לא אושר'] : b.status !== 'approved' ? ['wait', 'clock', 'מושהה'] : over ? (pro ? ['ok', 'check', 'מוצג ככרטיס רגיל'] : ['bad', 'alert', 'הסתיים, לא מוצג באתר']) : d !== null && d <= 10 ? ['wait', 'clock', d === 0 ? 'מסתיים היום' : d === 1 ? 'מסתיים מחר' : `מסתיים בעוד ${d} ימים`] : ['ok', 'check', 'מוצג באתר'];
      return `<div class="trow"><div><b>${esc(b.name)}</b><div class="small muted">${isFree(b) ? 'בעל מקצוע, בחינם' : pro ? 'בעל מקצוע, נראות מוגברת' : KIND[k]}${d !== null ? ` · ${over ? 'היה בתוקף' : 'בתוקף'} עד ${esc(fmtDate(b.paid_until))}` : ''}</div></div><span class="status ${st[0]}">${ic(st[1])}${st[2]}</span><div class="tacts">${renewable(b) ? `<button type="button" class="btn primary sm" data-sh-act="renew" data-id="${esc(b.id)}">${ic('lock')}חידוש ב-${nis(item(k).price)} ${per(item(k).months)}</button>` : ''}</div></div>`;
    }).join('')}</div>${myB.some(renewable) ? '<p class="small muted" style="margin:0">תשלום אחד, בלי חידוש אוטומטי. הלחיצה על חידוש היא אישור של <a href="#terms">תנאי הרכישה והביטול</a>. הימים שנשארו לא הולכים לאיבוד.</p>' : ''}</section>`;
  }
  VIEWS.me = () => {
    if (!S.me.real) return me0();
    const who = S.me.userId || S.me.email;
    if (myO === null || myFor !== who) { myO = []; if (myFor !== who) myB = []; myFor = who; Promise.all([api.myOrders(), api.myBusinesses()]).then(([o, b]) => { if (myFor !== who) return; myO = o || []; myB = b || []; if ((myO.length || myB.length) && S.view === 'me') render(); }).catch(() => { }); }
    const l = !window.shopHyp() ? [] : myO.filter(o => o.status === 'new' && +o.amount > 0 && Date.now() - new Date(o.created_at) < FRESH && !myB.some(b => b.id === o.ref && (renewable(b) || isFree(b))));
    const bz = bizCards();
    return (l.length || bz ? `<div class="wrap page" style="max-width:820px;padding-bottom:0;display:grid;gap:24px">${l.length ? `<section class="card" aria-labelledby="po-t"><h2 id="po-t">ממתין לתשלום</h2><div class="tbl">${l.map(o => `<div class="trow"><div><b>${esc(o.name)}</b><div class="small muted">${esc(KIND[o.kind] || '')} · ${nis(o.amount)} · ${esc(fmtDate(o.created_at))}</div></div><span></span><div class="tacts"><button type="button" class="btn primary sm" data-sh-act="pay" data-id="${esc(o.id)}">${ic('lock')}לתשלום</button></div></div>`).join('')}</div><p class="small muted" style="margin:0">כבר שילמתם? האישור יכול להתעכב כמה דקות. אם הוא לא הגיע, כתבו לנו לפני שמשלמים שוב.</p></section>` : ''}${bz}</div>` : '') + me0();
  };
  // חזרה מדף התשלום: הפרטים שבכתובת נבדקים בשרת, ונמחקים מהכתובת
  const PKEY = 'alfon-pay'; let PR = null;
  const isPay = q => ['Id', 'CCode', 'Order', 'Sign'].every(k => new RegExp('[?&]' + k + '=').test(q));
  if (isPay(location.search)) { try { sessionStorage.setItem(PKEY, location.search.slice(1)); } catch (e) { } PR = { q: location.search.slice(1), state: 'busy' }; history.replaceState(null, '', location.pathname + '#paid'); }
  else { try { const q = sessionStorage.getItem(PKEY); if (q) PR = { q, state: 'login' }; } catch (e) { } }
  async function payDone() {
    if (!PR || PR.run) return; PR.run = true; PR.state = 'busy'; render();
    try { const r = await api.payVerify(PR.q); Object.assign(PR, r); } catch (e) { PR.state = 'retry'; PR.msg = api.friendly(e); }
    PR.run = false; if (!['retry', 'login'].includes(PR.state)) { try { sessionStorage.removeItem(PKEY); } catch (e) { } myO = null; if (PR.state === 'ok') loadPublic(); }
    render(true);
  }
  function vPaid() {
    const box = (h, cls, i, b, t, btns) => `<div class="wrap page" style="max-width:720px"><div class="card"><h1 style="font-size:24px">${h}</h1><div class="note ${cls}" role="status">${ic(i)}<div><b>${b}</b>${t ? '<br>' + t : ''}</div></div>${btns ? `<div class="actions" style="justify-content:flex-start">${btns}</div>` : ''}</div></div>`;
    const me = '<a class="btn" href="#me">לאזור שלי</a>', homeB = '<a class="btn" href="#home">לעמוד הבית</a>', ask = mail() ? ` אפשר לכתוב אלינו: <a href="mailto:${esc(mail())}"><bdi dir="ltr">${esc(mail())}</bdi></a>` : '';
    if (!PR) return box('תשלום', 'wait', 'clock', 'אין כאן תשלום לבדיקה.', '', me + homeB);
    switch (PR.state) {
      case 'busy': return box('בודקים את התשלום', 'wait', 'clock', 'עוד רגע…', 'לא סוגרים את הדף.', '');
      case 'ok': return box('התשלום התקבל', 'ok', 'check', `תודה! קיבלנו ${nis(PR.amount || 0)}.`, `${PR.until ? 'הרישום בתוקף עד ' + esc(fmtDate(PR.until)) + '. ' : ''}פרטי העסקה נשלחים אליכם במייל. עסק חדש עולה לאתר אחרי אישור מנהל.`, '<a class="btn primary" href="#businesses">לעסקים</a>' + homeB);
      case 'review': return box('התשלום התקבל', 'wait', 'clock', 'התשלום נרשם, ומנהל צריך לבדוק אותו.', 'לא צריך לשלם שוב. נחזור אליכם.' + ask, homeB);
      case 'failed': return box('התשלום לא הושלם', 'wait', 'alert', 'חברת הסליקה לא אישרה את התשלום.', 'אפשר לנסות שוב מהאזור האישי.' + ask, '<a class="btn primary" href="#me">לאזור שלי</a>' + homeB);
      case 'login': return `<div class="wrap page" style="max-width:560px"><h1 style="font-size:24px">נשאר לאמת את התשלום</h1><p class="muted">נכנסים עם המייל שאיתו נרשמתם, ואנחנו משלימים את הרישום. לא צריך לשלם שוב.</p>${loginBox('כניסה', 'נשלח אליכם קוד למייל.')}</div>`;
      case 'retry': return box('הבדיקה לא הושלמה', 'wait', 'alert', 'לא הצלחנו לבדוק את התשלום כרגע.', esc(PR.msg || '') + ' לא צריך לשלם שוב.' + ask, '<button type="button" class="btn primary" data-sh-act="pay-again">בדיקה חוזרת</button>' + homeB);
      default: return box('לא הצלחנו לאמת את התשלום', 'wait', 'alert', 'אם חויבתם, לא משלמים שוב.', 'מנהל יבדוק מול חברת הסליקה.' + ask, me + homeB);
    }
  }
  Object.assign(VIEWS, { prices: vPrices, terms: vTerms, cancel: vCancel, paid: vPaid });
  Object.assign(NAVKEY, { prices: '', terms: '', cancel: '', paid: '' });
  if (PR && location.hash === '#paid') setTimeout(async () => { try { await api.init(); } catch (e) { } await payDone(); }, 0);
  // אחרי כניסה מתוך עמוד האימות, הבדיקה ממשיכה לבד
  setInterval(() => { if (PR && PR.state === 'login' && S.view === 'paid' && S.me.real && !PR.run) payDone(); }, 1500);

  /* ---------- ניהול ---------- */
  const KIND = { biz: 'עסק רגיל', promo: 'עסק בנראות מוגברת', print: 'אלפון מודפס' };
  function admShop(d) {
    const o = d.shopOrders || [], c = d.cancels || [];
    const askBtn = (key, act, id, label, sure, cls = '') => A().confirm === key ? `<button type="button" class="btn danger sm" data-sh-act="${act}" data-id="${id}">${sure}</button>` : `<button type="button" class="btn sm ${cls}" data-askdel="${key}">${label}</button>`;
    return `<div style="display:grid;gap:24px"><section class="card"><h2>בקשות ביטול (${c.filter(x => x.status === 'new').length} ממתינות)</h2>
      <p class="muted" style="margin:0">מחזירים את הכסף באתר של חברת התשלומים, תוך 14 ימים מהבקשה. אחר כך מסמנים כאן שטופל. הסימון שולח מייל לקונה ומוחק את מספר הזהות.</p>
      <div class="tbl">${c.map(x => `<div class="trow biz"><div><b>${esc(x.name)}</b><div class="small muted">${esc(CK[x.kind] || '')} · ${esc(x.phone)} · <bdi>${esc(x.email)}</bdi>${x.id_number ? ` · זהות ${esc(x.id_number)}` : ''} · ${esc(fmtTime(x.created_at))}</div>${x.note ? `<p style="margin:6px 0 0">${esc(x.note)}</p>` : ''}</div>${x.status === 'new' ? `<span class="status wait">${ic('clock')}להחזיר עד ${esc(fmtDate(new Date(x.created_at).getTime() + 14 * 864e5))}</span>` : `<span class="status ok">${ic('check')}טופל</span>`}<div class="tacts">${x.status === 'new' ? askBtn('cancel:' + x.id, 'cancel-done', x.id, 'סימון שטופל', 'הכסף הוחזר, לסמן') : ''}</div></div>`).join('') || '<p class="muted">אין בקשות ביטול.</p>'}</div></section>
      <section class="card"><h2>רכישות של עסקים (${o.length})</h2><p class="muted" style="margin:0">${hyp() ? 'תשלום שהושלם באתר מאושר כאן לבד. אם רכישה נשארה "חדשה" והתשלום מופיע בחברת התשלומים, מאשרים ידנית.' : 'בודקים שהתשלום הגיע לחברת התשלומים, ואז מאשרים כאן.'} האישור שולח לקונה מייל עם פרטי העסקה. את כרטיס העסק מאשרים בלשונית "עסקים". בעלי מקצוע בכרטיס רגיל לא משלמים ולא מופיעים כאן.</p>
      <div class="tbl">${o.map(x => `<div class="trow biz"><div><b>${esc(x.name)}</b> · ${esc(KIND[x.kind] || '')} · ${nis(x.amount)}${x.coupon ? ` <span class="small muted">במקום ${nis(x.full_amount)}, קופון <bdi>${esc(x.coupon)}</bdi></span>` : ''}<div class="small muted">${esc(x.phone)} · <bdi>${esc(x.email)}</bdi> · ${esc(fmtTime(x.created_at))}${x.until ? ` · בתוקף עד ${esc(fmtDate(x.until))}` : ''}</div></div>${stChip(x.status)}<div class="tacts">${x.status === 'new' ? askBtn('pay:' + x.id, 'paid', x.id, 'התשלום התקבל', 'כן, התקבל', 'primary') : ''}${x.status !== 'cancelled' ? askBtn('stop:' + x.id, 'stop', x.id, 'ביטול', 'לבטל את הרכישה') : ''}</div></div>`).join('') || '<p class="muted">עוד אין רכישות.</p>'}</div></section></div>`;
  }
  let payChk = null;
  const MISS = { hyp_masof: 'מספר המסוף', hyp_key: 'מפתח החיבור', hyp_passp: 'סיסמת החיבור' };
  async function payCheck() {
    try {
      const r = await api.payCheck();
      payChk = r.ok ? ['ok', '<b>החיבור תקין.</b> אפשר לסמן את התשלום הישיר ולשמור.'] : ['wait', r.why === 'missing' ? 'עוד חסרים בכספת של מסד הנתונים: ' + r.missing.map(k => `${MISS[k]} (<bdi>${esc(k)}</bdi>)`).join(', ') + '.' : r.why === 'masof' ? 'מספר המסוף צריך להיות בן 10 ספרות.' : r.why === 'down' ? 'חברת הסליקה לא עונה כרגע. אפשר לנסות שוב.' : `חברת הסליקה דחתה את פרטי החיבור${r.code ? ', קוד ' + esc(r.code) : ''}. כדאי לבדוק שהועתקו במלואם.`];
    } catch (e) { payChk = ['wait', esc(api.friendly(e))]; }
    render();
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
      <h3 style="margin:0">תשלום בכרטיס אשראי</h3>
      <label class="check"><input type="checkbox" data-sfchk="shop.hyp" ${s.hyp ? 'checked' : ''}><span><b>תשלום ישיר דרך "הייפ"</b><br><span class="small muted">האתר פותח דף תשלום בסכום הנכון, כולל קופונים, ומאשר את הרכישה לבד. לא צריך קישורים.</span></span></label>
      <div><button type="button" class="btn sm" data-sh-act="pay-check">בדיקת החיבור</button> <span class="small muted">הבדיקה לא מחייבת אף אחד.</span></div>${payChk ? `<div class="note ${payChk[0]}" role="status">${ic(payChk[0] === 'ok' ? 'check' : 'alert')}<div>${payChk[1]}</div></div>` : ''}
      <h3 style="margin:0">רישום עסק</h3>
      <div class="two">${T('bizPrice', 'מחיר כרטיס רגיל', sf.bizPrice, money)}${hyp(s) ? '' : T('bizPayLink', 'קישור לתשלום', sf.bizPayLink, url)}</div>
      <div class="two">${T('shop.promoPrice', 'מחיר נראות מוגברת', s.promoPrice, money)}${hyp(s) ? '' : T('shop.promoLink', 'קישור לתשלום', s.promoLink, url)}</div>
      <div class="two">${Sel('shop.bizMonths', 'תקופה', s.bizMonths || 12, months)}${T('shop.supplyBiz', 'תוך כמה זמן מעלים', s.supplyBiz, 'maxlength="80" placeholder="למשל: תוך 2 ימי עסקים"', /^\s*\d+\s*$/.test(s.supplyBiz || '') ? 'כתוב כאן רק מספר. כדאי להוסיף ימים או שעות' : '')}</div>
      <h3 style="margin:0">פרסומת באתר</h3>
      <div class="two">${T('shop.adPrice', 'מחיר פרסומת', adPrice(s), money)}${Sel('shop.adMonths', 'תקופה', s.adMonths, [['', 'כמו רישום עסק'], ...months])}</div>
      <p class="small muted" style="margin:0">המחיר והקישור של האלפון המודפס נמצאים בלשונית "אלפון מודפס".</p>
      <label class="check"><input type="checkbox" data-sfchk="shop.open" ${s.open ? 'checked' : ''}><span><b>לפתוח את המכירה באתר</b></span></label>
      ${m.length ? `<div class="note wait">${ic('alert')}<div>עוד חסרים: ${m.map(esc).join(', ')}. המכירה תיפתח רק אחרי שהכול מלא.</div></div>` : ''}
      ${readyHtml(sf)}
      <div class="actions"><a class="btn" href="#prices">לצפייה בעמוד המחירים</a><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>`;
  };
  if (window.ADM_X) {
    const t0 = window.ADM_X.tabs;
    window.ADM_X.tabs = d => { const n = (d.shopOrders || []).filter(x => x.status === 'new').length + (d.cancels || []).filter(x => x.status === 'new').length; return t0(d).concat([['shop', 'רכישות וביטולים' + (n ? ` (${n})` : '')], ['coupons', 'קופונים']]); };
    window.ADM_X.bodies.coupons = admCoupons;
    window.ADM_X.bodies.shop = admShop;
  }

  /* ---------- קופונים: ברישום העסק ---------- */
  const WHY = { bad: 'לא מצאנו קופון כזה. בדקו שהקוד הוקלד נכון.', ended: 'התוקף של הקופון הסתיים.', kind: 'הקופון לא מתאים למסלול שבחרתם.', mine: 'כבר השתמשתם בקופון הזה.', used: 'הקופון כבר נוצל עד הסוף.', tries: 'הוקלדו יותר מדי קודים. אפשר לנסות שוב מחר.' };
  const cpNorm = v => String(v || '').replace(/[\s-]/g, '').toUpperCase();
  // קופון שנבדק תקף רק למסלול ולמחיר שלפיהם נבדק
  window.shopCoupon = (b, k) => { const c = b.cp; if (!c || c.kind !== k || !isOpen() || c.full !== item(k).price) return null; return { code: c.code, amount: c.amount, link: c.amount ? safeUrl(c.link) : '', html: `<s class="muted" aria-label="מחיר לפני הנחה">${nis(c.full)}</s> <b class="amt">${nis(c.amount)}</b> ${per(item(k).months)}` }; };
  window.shopCouponBox = (b, k) => {
    if (!isOpen() || !item(k).price) return ''; const c = window.shopCoupon(b, k);
    if (c) return `<div class="note ok">${ic('check')}<div style="flex:1"><b>הקופון <bdi>${esc(c.code)}</bdi> הופעל.</b> חסכתם ${nis(item(k).price - c.amount)}.</div><button type="button" class="btn sm" data-sh-act="cp-off">הסרה</button></div>`;
    return `<div class="f"><label for="b-coupon">קוד קופון <span class="hint">(לא חובה)</span></label><div style="display:flex;gap:8px"><input id="b-coupon" data-bcp maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" style="flex:1;min-width:0" value="${esc(b.cpText || '')}" ${b.cpErr ? 'aria-invalid="true"' : ''} aria-describedby="b-coupon-e"><button type="button" class="btn" data-sh-act="cp-on" ${b.cpBusy ? 'disabled' : ''}>${b.cpBusy ? 'בודק…' : 'הפעלה'}</button></div>${err(b.cpErr, 'b-coupon-e')}</div>`;
  };
  async function cpOn() {
    const b = S.biz2, k = b.plan === 'promoted' ? 'promo' : 'biz', focus = () => { const x = document.getElementById('b-coupon'); if (x) x.focus(); };
    if (b.cpBusy) return; if (cpNorm(b.cpText).length < 3) { b.cpErr = 'צריך להקליד את הקוד'; render(); focus(); return; }
    b.cpBusy = true; b.cpErr = ''; render();
    try { const r = await api.couponCheck(b.cpText, k); if (r.ok) { b.cp = r; b.cp.full = Number(r.full); b.cp.amount = Number(r.amount); toast('הקופון הופעל'); } else b.cpErr = WHY[r.why] || WHY.bad; } catch (e) { b.cpErr = api.friendly(e); }
    b.cpBusy = false; render(); if (b.cpErr) focus();
  }

  /* ---------- קופונים: ניהול ---------- */
  const EMPTY_K = () => ({ id: '', code: '', note: '', off_kind: 'pct', off_value: '', applies: 'all', until: '', max_uses: '', link_biz: '', link_promo: '', errors: {} });
  let K = null;
  const APP = { all: 'כרטיס רגיל ונראות מוגברת', biz: 'כרטיס רגיל בלבד', promo: 'נראות מוגברת בלבד' };
  const todayIL = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
  const offTxt = c => c.off_kind === 'pct' ? (+c.off_value === 100 ? 'חינם' : `${+c.off_value}% הנחה`) : `${nis(c.off_value)} הנחה`;
  const cpPrice = (c, k) => { const f = item(k).price; return Math.max(0, Math.round((c.off_kind === 'pct' ? f * (100 - c.off_value) / 100 : f - c.off_value) * 100) / 100); };
  const kindsOf = c => ['biz', 'promo'].filter(k => (c.applies === 'all' || c.applies === k) && item(k).price);
  const usedOf = (d, c) => (d.shopOrders || []).filter(o => o.coupon === c.code && o.status !== 'cancelled' && o.created_at >= c.created_at).length;
  function cpPreview() { // המחיר שהלקוח ישלם
    const v = +K.off_value; if (!(v > 0) || (K.off_kind === 'pct' && v > 100)) return 'כשתמלאו את ההנחה, יופיע כאן המחיר שהלקוח ישלם.';
    return kindsOf(K).map(k => `${KIND[k]}: ${nis(cpPrice(K, k))} במקום ${nis(item(k).price)}`).join('<br>') || 'עוד לא נקבעו מחירים בהגדרות.';
  }
  function randCode() { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = []; while (out.length < 8) crypto.getRandomValues(new Uint8Array(16)).forEach(x => { if (x < 248 && out.length < 8) out.push(L[x % 31]); }); return out.join(''); }
  function admCoupons(d) {
    if (!d.coupons) return `<div class="note wait">${ic('alert')}<div>הקופונים לא נטענו. לוחצים על "רענון נתונים" למטה.</div></div>`;
    const row = c => {
      const n = usedOf(d, c), over = c.until && c.until < todayIL(), full = c.max_uses && n >= c.max_uses, key = 'coupons:' + c.id, noLink = c.active && !over && !full && !hyp() ? kindsOf(c).filter(k => cpPrice(c, k) && !c['link_' + k]) : [];
      return `<div class="trow biz"><div style="min-width:0;overflow-wrap:anywhere"><b><bdi style="font-size:18px;letter-spacing:.04em">${esc(c.code)}</bdi></b> · ${offTxt(c)}<div class="small muted">${APP[c.applies]} · ${c.until ? 'עד ' + esc(fmtDate(c.until + 'T12:00:00')) : 'בלי תאריך סיום'} · ${c.max_uses ? `נוצל ${n} מתוך ${c.max_uses}` : !n ? 'עוד לא נוצל' : n === 1 ? 'נוצל פעם אחת' : `נוצל ${n} פעמים`}</div>${c.note ? `<div class="small">${esc(c.note)}</div>` : ''}${noLink.length ? `<div class="small muted">חסר קישור לתשלום מוזל: ${noLink.map(k => KIND[k]).join(', ')}. בלעדיו מנהל יוצר קשר עם הלקוח.</div>` : ''}</div>
        ${!c.active ? `<span class="status bad">${ic('x')}כבוי</span>` : over ? `<span class="status wait">${ic('clock')}פג תוקף</span>` : full ? `<span class="status wait">${ic('check')}נוצל עד הסוף</span>` : `<span class="status ok">${ic('check')}פעיל</span>`}
        <div class="tacts"><button type="button" class="btn sm" data-sh-act="cp-copy" data-id="${esc(c.code)}">העתקת הקוד</button><button type="button" class="btn sm" data-sh-act="cp-edit" data-id="${c.id}">עריכה</button><button type="button" class="btn sm" data-sh-act="cp-toggle" data-id="${c.id}">${c.active ? 'כיבוי' : 'הפעלה'}</button>${delBtn(key)}</div></div>`;
    };
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:24px">${K ? cpForm() : '<div><button type="button" class="btn primary" data-sh-act="cp-new">יצירת קופון</button></div>'}
      <section class="card"><h2>הקופונים (${d.coupons.length})</h2><p class="small muted" style="margin:0">הלקוח מקליד את הקוד ברישום העסק. כל לקוח יכול להשתמש בכל קוד פעם אחת, וההנחה חלה על רכישה אחת.</p>
      <div class="tbl">${d.coupons.map(row).join('') || '<p class="muted">עוד אין קופונים.</p>'}</div></section></div>`;
  }
  function cpForm() {
    const e = K.errors, I = (k, label, attrs = '', hint = '') => `<div class="f"><label for="ck-${k}">${label}</label><input id="ck-${k}" data-ck="${k}" ${attrs} value="${esc(K[k])}" ${e[k] ? 'aria-invalid="true"' : ''} aria-describedby="ck-${k}-h ck-${k}-e">${hint ? `<span class="hint" id="ck-${k}-h">${hint}</span>` : ''}${err(e[k], `ck-${k}-e`)}</div>`;
    const Sel = (k, label, opts) => `<div class="f"><label for="ck-${k}">${label}</label><select id="ck-${k}" data-ck="${k}">${opts.map(([v, l]) => `<option value="${v}" ${K[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
    const opt = ' <span class="hint">(לא חובה)</span>', url = 'type="url" dir="ltr" maxlength="500" placeholder="https://"';
    return `<section class="card" aria-labelledby="ck-t"><h2 id="ck-t">${K.id ? 'עריכת הקופון ' + esc(K.code) : 'קופון חדש'}</h2>
      ${K.id ? '' : `<div>${I('code', 'הקוד', 'maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false"', 'אותיות ומספרים, מ-3 עד 20 תווים')}<button type="button" class="btn sm" data-sh-act="cp-rand" style="margin-top:8px">יצירת קוד אקראי</button></div>`}
      <div class="two">${Sel('off_kind', 'סוג ההנחה', [['pct', 'באחוזים'], ['sum', 'סכום בשקלים']])}${I('off_value', K.off_kind === 'pct' ? 'כמה אחוזים' : 'כמה שקלים', 'inputmode="decimal" autocomplete="off"', K.off_kind === 'pct' ? '100 נותן רישום חינם' : '')}</div>
      <div class="two">${Sel('applies', 'למה הקופון מתאים', Object.entries(APP))}${I('until', 'בתוקף עד' + opt, 'type="date"', 'היום הזה עדיין כלול')}</div>
      <div class="note ok">${ic('check')}<div id="ck-pv" aria-live="polite">${cpPreview()}</div></div>
      <div class="two">${I('max_uses', 'כמה פעמים אפשר להשתמש' + opt, 'inputmode="numeric" autocomplete="off"', 'ריק: בלי הגבלה')}${I('note', 'הערה בשבילכם' + opt, 'maxlength="80"', 'הלקוח לא רואה אותה')}</div>
      ${hyp() ? '' : `<div class="two">${K.applies !== 'promo' ? I('link_biz', 'קישור לתשלום מוזל, כרטיס רגיל' + opt, url) : ''}${K.applies !== 'biz' ? I('link_promo', 'קישור לתשלום מוזל, נראות מוגברת' + opt, url) : ''}</div>
      <p class="small muted" style="margin:0">קישור תשלום של חברת האשראי הוא בסכום קבוע, ולכן צריך קישור נפרד במחיר המוזל. בלי קישור הרכישה נרשמת עם ההנחה, ומנהל יוצר קשר עם הלקוח.</p>`}
      <div class="actions"><button type="button" class="btn" data-sh-act="cp-close">ביטול</button><button type="button" class="btn primary" data-sh-act="cp-save">שמירה</button></div></section>`;
  }
  function cpSave() {
    const er = {}, code = cpNorm(K.code), v = String(K.off_value).trim(), mx = String(K.max_uses).trim();
    if (!K.id) { if (!/^[A-Z0-9א-ת]{3,20}$/.test(code)) er.code = 'צריך 3 עד 20 אותיות ומספרים, בלי סימנים'; else if (A().data.coupons.some(c => c.code === code)) er.code = 'כבר יש קופון עם הקוד הזה'; }
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(v) || !+v) er.off_value = 'צריך מספר גדול מאפס'; else if (K.off_kind === 'pct' && +v > 100) er.off_value = 'אי אפשר יותר מ-100 אחוז';
    if (K.until && K.until < todayIL()) er.until = 'התאריך כבר עבר'; if (mx && (!/^\d{1,6}$/.test(mx) || +mx < 1 || +mx > 100000)) er.max_uses = 'צריך מספר שלם, או להשאיר ריק';
    const L = {}; [['link_biz', 'promo'], ['link_promo', 'biz']].forEach(([k, no]) => { L[k] = K.applies === no ? '' : K[k].trim(); if (L[k] && !/^https:\/\/[^\s.]+\.\S+$/.test(L[k])) er[k] = 'הקישור צריך להתחיל ב-https://'; });
    K.errors = er; if (Object.keys(er).length) { render(); const x = document.getElementById('ck-' + Object.keys(er)[0]); if (x) x.focus(); return; }
    const row = { note: K.note.trim(), off_kind: K.off_kind, off_value: +v, applies: K.applies, until: K.until || null, max_uses: mx ? +mx : null, ...L }, id = K.id;
    adminDo(async () => { if (id) await api.adminUpdate('coupons', id, row); else await api.adminInsert('coupons', { code, active: true, ...row }); K = null; }, id ? 'הקופון עודכן' : 'הקופון נוצר');
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.bcp !== undefined) S.biz2.cpText = t.value; if (t.dataset.ck && K) { K[t.dataset.ck] = t.value; const p = document.getElementById('ck-pv'); if (p) p.innerHTML = cpPreview(); } });
  document.addEventListener('change', e => { const k = e.target.dataset.ck; if (K && (k === 'off_kind' || k === 'applies')) { K[k] = e.target.value; render(); const x = document.getElementById('ck-' + k); if (x) x.focus(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'b-coupon') { e.preventDefault(); cpOn(); } });
  document.addEventListener('input', e => { const d = e.target.dataset; if (d.shc) C[d.shc] = e.target.value; });
  document.addEventListener('change', e => { if (e.target.dataset.sfchk === 'shop.open' && e.target.checked && A().setForm) setPath(A().setForm, 'shop.opened', true); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sh-act]'); if (!t) return;
    const id = t.dataset.id;
    switch (t.dataset.shAct) {
      case 'cancel': cancel(); return;
      case 'pay': payGo(id); return;
      case 'renew': renewGo(id); return;
      case 'pay-again': payDone(); return;
      case 'pay-check': payCheck(); return;
      case 'cp-on': cpOn(); return;
      case 'cp-off': S.biz2.cp = null; S.biz2.cpText = ''; render(); return;
      case 'cp-new': K = EMPTY_K(); render(); document.getElementById('ck-code').focus(); return;
      case 'cp-close': K = null; render(); return;
      case 'cp-rand': K.code = randCode(); K.errors.code = ''; render(); return;
      case 'cp-save': cpSave(); return;
      case 'cp-copy': navigator.clipboard.writeText(id).then(() => toast('הקוד הועתק'), () => toast('לא הצלחנו להעתיק')); return;
      case 'cp-toggle': { const c = A().data.coupons.find(x => x.id === id); adminDo(() => api.adminUpdate('coupons', id, { active: !c.active }), c.active ? 'הקופון כובה' : 'הקופון הופעל'); return; }
      case 'cp-edit': { const c = A().data.coupons.find(x => x.id === id); K = Object.assign(EMPTY_K(), c, { off_value: String(+c.off_value), until: c.until || '', max_uses: c.max_uses ? String(c.max_uses) : '', errors: {} }); render(); const x = document.getElementById('ck-off_value'); if (x) { x.focus(); x.scrollIntoView({ block: 'center' }); } return; }
      case 'paid': adminDo(() => api.adminUpdate('shop_orders', id, { status: 'paid' }), 'התשלום אושר'); return;
      case 'stop': adminDo(() => api.adminUpdate('shop_orders', id, { status: 'cancelled' }), 'הרכישה בוטלה'); return;
      case 'cancel-done': adminDo(() => api.adminUpdate('cancel_requests', id, { status: 'done' }), 'סומן שטופל'); return;
    }
  });
  window.addEventListener('hashchange', () => { if (C.done && location.hash !== '#cancel') C = EMPTY_C(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-act="logout"]')) { C = EMPTY_C(); K = null; myO = null; myB = []; payChk = null; } }, true);
  if (['#prices', '#terms', '#cancel', '#paid'].includes(location.hash)) render(true);
})();
