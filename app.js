/* אלפון רכסים: המסכים והפעולות. הנתונים מגיעים מ-api.js */
const api = window.AlfonAPI;
const CFG = window.ALFON_CONFIG || {};
const ic = (n, extra = '') => `<svg class="i" ${extra} aria-hidden="true"><use href="#i-${n}"/></svg>`;
const EXTRA_STREETS = ['חזון איש']; // רחובות קיימים שחסרים במאגר הרשמי
const STREETS = ['האלה', 'הארז', 'הברוש', 'הגפן', 'הדקל', 'הזית', 'החרוב', 'התאנה', 'השקד', 'הרימון'];
const CATS = [['pro', 'בעלי מקצוע', 'wrench'], ['food', 'מזון', 'cart'], ['books', 'ספרים ויודאיקה', 'book'], ['pc', 'מחשבים', 'monitor'], ['move', 'הובלות', 'truck'], ['edu', 'חינוך', 'pencil'], ['car', 'רכב', 'car'], ['other', 'שונות', 'store'], ['all', 'כל התחומים', 'grid']];
const catName = k => (CATS.find(c => c[0] === k) || CATS[7])[1];
// סוגי בעלי מקצוע (לפי קובץ ההנחיות)
const TRADES = ['חשמלאי', 'אינסטלטור', 'טכנאי מזגנים', 'נגר', 'מנעולן', 'צבע ושיפוצים', 'תיקון מכשירי חשמל', 'טכנאי מחשבים', 'מתקין מצלמות', 'טכנאי תקשורת', 'הובלות', 'תיקונים כלליים'];
// צבע פסטל ייחודי לכל תחום: [רקע, צבע האייקון]
const CAT_COLORS = { pro: ['#E3F0FA', '#1768A5'], food: ['#E3F0FA', '#103B70'], books: ['#E3F0FA', '#103B70'], pc: ['#E3F0FA', '#1768A5'], move: ['#E3F0FA', '#103B70'], edu: ['#D8EAF7', '#14598F'], car: ['#E3F0FA', '#1768A5'], other: ['#E3F0FA', '#1768A5'], all: ['#D8EAF7', '#103B70'] };
const tint = k => { const c = CAT_COLORS[k] || CAT_COLORS.all; return `style="--tbg:${c[0]};--tic:${c[1]}"`; };
// שישה קיצורי דרך בדף הבית. mod = חלק שהמנהל יכול להסתיר, ואז מוצג "בקרוב"
const HOME_TILES = [
  { l: 'אלפון משפחות', i: 'users', href: '#families', c: ['#D8EAF7', '#103B70'] },
  { l: 'עסקים ברכסים', i: 'store', href: '#businesses', c: ['#E3F0FA', '#103B70'] },
  { l: 'בעלי מקצוע', i: 'wrench', href: '#pros', mod: 'pros', c: ['#E3F0FA', '#1768A5'] },
  { l: 'שבת ברכסים', i: 'candle', href: '#shabbat', mod: 'shabbat', c: ['#FFE7B5', '#8A5A06'] },
  { l: 'בתי כנסת', i: 'shul', href: '#shuls', mod: 'shuls', c: ['#E3F0FA', '#103B70'] },
  { l: 'גמ"חים ושירותים', i: 'hand', href: '#gmachim', mod: 'gmachim', c: ['#E3F0FA', '#1768A5'] },
  { l: 'מספרים חשובים', i: 'phone', href: '#numbers', mod: 'numbers', c: ['#E3F0FA', '#103B70'] }];
const modOn = m => !m || ((S.settings.modules || {})[m] !== false);
const tileSoon = t => !modOn(t.mod) && t.mod !== 'shabbat';
// לשונית שבת: כשהיא מוסתרת היא נעלמת מכל התפריטים, גם למנהלים. מנהל נכנס אליה מלוח הניהול. עד שההגדרות נטענות זוכרים את המצב האחרון
const SBKEY = 'alfon_sb';
const sbOn = () => { if (S.setLoaded) return modOn('shabbat'); try { return localStorage.getItem(SBKEY) === '1'; } catch (e) { return false; } };
const tilesOn = () => HOME_TILES.filter(t => t.mod !== 'shabbat' || sbOn());
// מועדפים: נשמרים במכשיר, ולמי שמחובר גם בחשבון (extras.js)
const FKEY = 'alfon_favs';
const favs = () => { try { return new Set(JSON.parse(localStorage.getItem(FKEY) || '[]')); } catch (e) { return new Set(); } };
const isFav = k => favs().has(k);
function toggleFav(k) { const s = favs(); s.has(k) ? s.delete(k) : s.add(k); try { localStorage.setItem(FKEY, JSON.stringify([...s])); } catch (e) { } if (window.favSync) window.favSync(k, s.has(k)); return s.has(k); }
const starBtn = (k, label) => `<button type="button" class="star" data-fav="${esc(k)}" aria-pressed="${isFav(k)}" aria-label="שמירה במועדפים: ${esc(label)}">${ic('star')}</button>`;
// רשומות שהוצגו על המסך, לשמירה באנשי קשר ולדיווח על טעות (רק מה שמותר לראות)
const REC = {};
const moreBtn = (k, label) => `<button type="button" class="mini morebtn" data-more="${esc(k)}" aria-label="עוד אפשרויות: ${esc(label)}">${ic('more')}</button>`;
const avColor = s => { const c = (s || '').charCodeAt(0) || 0; return 'c' + (c % 5); };
const DEF_SETTINGS = { adSeconds: 8, heroSeconds: 120, printReq: { enabled: false, price: '', payLink: '', shipMsg: '' }, bizPrice: '', bizPayLink: '', subPrice: '', subLink: '', contactEmail: '' };
// ברירות מחדל עד ש-shop.js נטען, כדי שהאתר יעבוד גם בלעדיו
window.shopFoot = window.shopDrawer = window.shopPolicy = window.shopSettingsCard = () => '';
window.shopOpen = window.shopOn = () => false; window.shopItem = () => ({}); window.shopNis = String; window.shopPrice = () => 'המחיר יימסר בהמשך'; window.SHOP_TERMS = ''; window.shopCoupon = () => null; window.shopCouponBox = () => ''; window.shopHyp = () => false;
const EMPTY_REG = () => ({ step: -1, editId: null, last: '', first: '', street: '', manualStreet: false, num: '', home: '', m1: '', m1n: '', m2: '', m2n: '', fax: '', email: '', vis: { addr: 'p', home: 'm', m1: 'm', m2: 'm', fax: 'm', email: 'm' }, print: true, printPhone: true, agree: false, updates: false, offers: false, errors: {}, showPv: false, done: false, busy: false, pendingAgain: false });
const EMPTY_BIZ = () => ({ step: -1, pro: false, plan: 'basic', name: '', cat: '', desc: '', phone: '', phone2: '', phoneName: '', phone2Name: '', addr: '', web: '', trade: '', area: '', emergency: false, logo: null, errors: {}, agree: false, done: false, busy: false });

const S = {
  view: 'home', me: { kind: 'guest', real: false, email: '' }, q: '', homeKind: 'family', street: '', letter: '', cat: 'all', bq: '', sheet: false,
  heroIdx: 0, adIdx: 0, pvAs: 'human',
  fam: { rows: [], total: 0, loading: true, err: '', seq: 0 }, home: { rows: [], total: 0, loading: false, seq: 0 },
  letters: [], biz: [], ads: [], hero: [], settings: DEF_SETTINGS,
  streets: { list: STREETS.slice(), src: 'local', status: 'טוען רחובות מהמאגר הרשמי…' },
  login: { step: 'email', email: '', code: '', err: '', busy: false },
  reg: EMPTY_REG(), biz2: EMPTY_BIZ(),
  my: { family: null, loaded: false, confirmDelete: false, deleted: false },
  preq: { name: '', phone: '', addr: '', copies: 1, errors: {}, done: false, busy: false },
  admin: { stage: 'loading', email: '', factorId: '', enroll: null, code: '', err: '', busy: false, tab: 'requests', data: null, famQ: '', bizF: 'all', sheet: null, confirm: '', adForm: null, adminEmail: '', setForm: null }
};

/* ---------- עזרים ---------- */
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const norm = s => (s || '').replace(/[֑-ׇ]/g, '').replace(/["'״׳\-.]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/[וי]/g, '').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dig = p => String(p || '').replace(/\D/g, '');
const human = () => S.me.kind !== 'guest';
const paid = () => S.me.kind === 'paid'; // מותר לחפש לפי רחוב: מנהל, או בעל עסק שמנהל פתח לו
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
function hl(text, q) {
  text = String(text || ''); const t = esc(text); q = (q || '').trim(); if (!q) return t;
  const i = text.indexOf(q); if (i < 0) return t;
  return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}
function toast(m) { if (!m) return; const t = document.getElementById('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200); }
const fail = e => toast(api.friendly(e));
const err = (m, id) => m ? `<span class="err" id="${id}">${ic('alert')}${esc(m)}</span>` : '';
const fmtDate = d => d ? new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtTime = d => d ? new Date(d).toLocaleString('he-IL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const imgOk = f => f && /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 512000;
const addr = f => f.street ? `${f.street} ${f.num || ''}`.trim() : '';

/* ---------- כרטיס משפחה ---------- */
// f: רשומה כפי שהשרת שולח (רק מה שמותר לראות)
function famRec(f, q = '', opt = {}) {
  const gated = !opt.preview && !human();
  const as = opt.as || S.me.kind;
  const a = addr(f);
  const ph = [['home', 'בית'], ['m1', null], ['m2', null], ['fax', 'פקס']].filter(([k]) => f[k]).map(([k, l]) => [l || f[k + 'n'] || 'נייד', f[k], k === 'fax']);
  let side = '', lines = '';
  if (gated) {
    side = `<button type="button" class="gate-btn" data-act="human" aria-label="הצגת הפרטים של משפחת ${esc(f.last)}">${ic('eye')}הצגה</button>`;
  } else {
    const main = ph.find(p => !p[2]);
    if (f.held) side = `<span class="lockline">${ic('lock')}${f.held === 'quota' ? 'זמין מחר' : 'חפשו שם מלא'}</span>`;
    else if (main) side = `<a class="call" href="tel:${dig(main[1])}" aria-label="חיוג למשפחת ${esc(f.last)}, ${esc(main[1])}">${ic('phone')}<span class="lbl">חיוג</span></a>`;
    else if (f.locked) side = `<span class="lockline">${ic('lock')}${as === 'human' ? 'לרשומים' : 'לא מוצג לכם'}</span>`;
    else side = `<span class="lockline">${ic('eye')}טלפון לא מוצג</span>`;
    const items = ph.map(([l, n, fx]) => fx ? `<span><span class="k">${esc(l)}</span><span class="n">${esc(n)}</span></span>` : `<a href="tel:${dig(n)}"><span class="k">${esc(l)}</span><span class="n">${esc(n)}</span></a>`);
    if (f.email) items.push(`<a href="mailto:${esc(f.email)}"><span class="k">מייל</span><span class="n">${esc(f.email)}</span></a>`);
    if (items.length) lines = `<div class="phs">${items.join('')}</div>`;
  }
  const adLine = gated ? `<span>פרטים אחרי אימות קצר</span>` : (f.held ? `<span>${f.held === 'quota' ? 'הפרטים יוצגו שוב מחר' : 'הפרטים מוצגים בחיפוש של שתי אותיות ומעלה'}</span>` : a ? hl(a, paid() ? q : '') : '<span>כתובת לא מוצגת</span>');
  const main = !gated && ph.find(p => !p[2]);
  const copy = main && !opt.preview ? `<button type="button" class="mini copybtn" data-copy="${esc(main[1])}" aria-label="העתקת המספר ${esc(main[1])}">${ic('copy')}</button>` : '';
  const star = f.id && !opt.preview ? starBtn('f:' + f.id, 'משפחת ' + f.last) : '';
  const more = f.id && !opt.preview ? moreBtn('f:' + f.id, 'משפחת ' + f.last) : '';
  if (f.id && !opt.preview) REC['f:' + f.id] = f;
  return `<div class="rec"><span class="av ${avColor(f.last)}" aria-hidden="true">${esc((f.last || '?')[0])}</span><div><div class="nm">משפחת ${hl(f.last, q)}${f.first ? ', ' + hl(f.first, q) : ''}</div><div class="ad">${ic('pin')}${adLine}</div>${lines}</div><div class="side">${side}${copy}${star}${more}</div></div>`;
}

function bizCard(b, q = '') {
  const where = b.address ? `${b.address}${/רכסים/.test(b.address) ? '' : ', רכסים'}` : 'רכסים והסביבה';
  const role = b.trade || b.role || catName(b.cat);
  const web = safeUrl(b.web) ? `<a class="btn sm" href="${esc(b.web)}" target="_blank" rel="noopener noreferrer nofollow">${ic('monitor')}לאתר העסק</a>` : '';
  const mob = [b.phone, b.phone2].find(x => /^05/.test(x || ''));
  const wa = mob ? `<a class="btn sm" href="https://wa.me/972${dig(mob).slice(1)}" target="_blank" rel="noopener">${ic('chat')}וואטסאפ</a>` : '';
  // ניווט: פותח את הכתובת באפליקציית המפות של הטלפון
  const navLink = b.address ? `<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}" target="_blank" rel="noopener">${ic('nav')}ניווט</a>` : '';
  if (b.id) REC['b:' + b.id] = b;
  const acts = `<div class="acts">${b.phone2 || b.phone_name ? [[b.phone, b.phone_name], [b.phone2, b.phone2_name]].filter(x => x[0]).map(([x, n]) => `<a class="btn sm telb" href="tel:${dig(x)}" aria-label="חיוג אל ${esc(n || b.name)}, ${esc(x)}">${ic('phone')}<span>${n ? `<b>${esc(n)}</b> ` : ''}<bdi dir="ltr">${esc(x)}</bdi></span></a>`).join('') : ''}${wa}${navLink}${web}${b.id ? starBtn('b:' + b.id, b.name) + moreBtn('b:' + b.id, b.name) : ''}</div>`;
  const img = b.logo_url ? `<div class="bimg"><img src="${esc(b.logo_url)}" alt="" loading="lazy"></div>` : `<div class="bimg" aria-hidden="true" ${tint(b.cat)}><span style="color:var(--tic)">${esc((b.name || '?')[0])}</span></div>`;
  // "מאושר": כל עסק שמוצג באלפון אושר על ידי המנהלים. "ממומן": עסק ששילם על קידום
  const badges = `<div class="badges"><span class="okb">${ic('badge')}${b.cat === 'pro' ? 'בעל מקצוע מאושר' : 'עסק מאושר'}</span>${b.sponsored ? '<span class="spb">ממומן</span>' : ''}${b.emergency ? `<span class="emb">${ic('clock')}שירות חירום</span>` : ''}</div>`;
  const area = b.area ? `<div class="where">${ic('pin')}אזור שירות: ${esc(b.area)}</div>` : '';
  return `<article class="bcard${b.sponsored ? ' sponsored' : ''}">${img}<div><div class="nm">${hl(b.name, q)}</div><div class="role">${hl(role, q)} · ${esc(where)}</div>${b.descr ? `<p>${esc(b.descr)}</p>` : ''}${area}${badges}</div><a class="call" href="tel:${dig(b.phone)}" aria-label="חיוג אל ${esc(b.name)}">${ic('phone')}</a>${acts}</article>`;
}

/* ---------- פרסומות ---------- */
function pickAd(slot, k) {
  const list = S.ads.filter(a => (a.slots || []).includes(slot));
  return list.length ? list[(S.adIdx + k) % list.length] : null;
}
// פרסומת שהלחיצה עליה פותחת מייל לאלפון. הכתובת נלקחת מההגדרות, ולכן מתעדכנת בכל הפרסומות יחד
const MAIL_LINK = 'https://rechasim.alfon.co.il/#mail';
const isMailAd = x => (x.link || '') === MAIL_LINK;
const mailHref = () => S.settings.contactEmail ? `mailto:${S.settings.contactEmail}?subject=${encodeURIComponent('פרסום באלפון רכסים')}` : '';
const adHref = x => isMailAd(x) ? mailHref() : safeUrl(x.link) || (x.phone ? `tel:${dig(x.phone)}` : '');
function adImg(x, cls, tag) {
  const h = adHref(x);
  const inner = `<img src="${esc(x.image_url)}" alt="${esc(x.name)}${x.line ? ' · ' + esc(x.line) : ''}" loading="lazy"><span class="adtag ontop">פרסומת${tag ? ' · ' + tag : ''}</span>`;
  return h ? `<a class="${cls} ad-img" href="${esc(h)}" ${/^https?:/.test(h) ? 'target="_blank" rel="noopener sponsored"' : ''} aria-label="פרסומת: ${esc(x.name)}">${inner}</a>` : `<aside class="${cls} ad-img" aria-label="פרסומת: ${esc(x.name)}">${inner}</aside>`;
}
const phoneBtn = (x, label) => isMailAd(x) ? (mailHref() ? `<a class="btn sm" href="${esc(mailHref())}">כתבו לנו</a>` : '') : x.phone ? `<a class="btn sm" href="tel:${dig(x.phone)}">${ic('phone')}${esc(label || x.phone)}</a>` : (safeUrl(x.link) ? `<a class="btn sm" href="${esc(x.link)}" target="_blank" rel="noopener sponsored">לפרטים</a>` : '');
const AD_A = () => { const x = pickAd('A', 0); if (!x) return ''; if (x.image_url) return adImg(x, 'ad-a', 'A'); return `<aside class="ad-a" aria-label="פרסומת: ${esc(x.name)}"><div class="ad-logo" aria-hidden="true">${esc(x.name[0])}</div><div><span class="adtag">פרסומת</span><div class="t">${esc(x.name)}</div><div class="muted small">${esc(x.line)}</div></div>${phoneBtn(x)}</aside>`; };
const AD_B = () => { const x = pickAd('B', 1); if (!x) return ''; if (x.image_url) return adImg(x, 'ad-b', ''); return `<div class="ad-b" role="group" aria-label="פרסומת: ${esc(x.name)}"><span class="adtag">פרסומת</span><div class="big">${esc(x.name)}</div><div class="muted small">${esc(x.line)}</div>${phoneBtn(x, 'התקשרו')}</div>`; };
const AD_C = n => { const l = S.ads.filter(a => (a.slots || []).includes('C')); if (!l.length) return ''; const x = l[(n + S.adIdx) % l.length]; if (x.image_url) return adImg(x, 'ad-c', ''); return `<div class="ad-c" role="group" aria-label="פרסומת: ${esc(x.name)}"><div><span class="adtag">פרסומת</span><div><b>${esc(x.name)}</b> · ${esc(x.line)}</div></div>${phoneBtn(x)}</div>`; };
function renderFixedAds() {
  const hide = S.view === 'admin-panel';
  const side = (id, x) => {
    const el = document.getElementById(id);
    if (!x || hide) { el.hidden = true; return; }
    el.hidden = false; const h = adHref(x); el.href = h || '#businesses';
    if (/^https?:/.test(h)) { el.target = '_blank'; el.rel = 'noopener sponsored'; } else { el.removeAttribute('target'); }
    el.classList.toggle('ad-img', !!x.image_url);
    el.setAttribute('aria-label', `פרסומת: ${x.name}${x.phone ? ', ' + x.phone : ''}`);
    el.innerHTML = x.image_url ? `<img src="${esc(x.image_url)}" alt="${esc(x.name)}"><span class="adtag ontop">פרסומת</span>`
      : `<span class="adtag">פרסומת</span><div class="ad-logo" aria-hidden="true">${esc(x.name[0])}</div><div class="big">${esc(x.name)}</div><div class="muted small">${esc(x.line)}</div>${x.phone ? `<span class="btn sm primary">${ic('phone')}${esc(x.phone)}</span>` : ''}`;
  };
  side('side-r', pickAd('side', 0)); side('side-l', pickAd('side', 1));
  const d = pickAd('D', 3), el = document.getElementById('ad-d');
  document.body.classList.toggle('has-ad-d', !!d && !hide);
  if (!d || hide) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = d.image_url ? `<div class="wrap">${adImg(d, 'ad-d-img', '')}</div>` : `<div class="wrap"><div><span class="adtag">פרסומת</span> <span class="t">${esc(d.name)}</span> <span class="muted small">· ${esc(d.line)}</span></div>${phoneBtn(d)}</div>`;
}

/* ---------- ראש העמוד ---------- */
// בלי תמונות מהניהול: איור של רכסי הרים ירוקים ושמש. כשמעלים צילומים אמיתיים, הם מחליפים אותו
const houses = (xs, y) => xs.map(x => `<g transform="translate(${x} ${y})"><rect x="0" y="10" width="26" height="18" fill="#FFFFFF"/><path d="M-3 11 L13 0 L29 11z" fill="#E07A1F"/><rect x="10" y="17" width="6" height="11" fill="#9DB7CC"/></g>`).join('');
const HERO_ART_SVG = `<svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8EAF7"/><stop offset="1" stop-color="#FFF1E0"/></linearGradient></defs><rect width="1200" height="400" fill="url(#sky)"/><circle cx="860" cy="120" r="54" fill="#F58A18"/><path fill="#A9CFEA" d="M0 230 L160 150 L330 210 L520 120 L700 200 L900 140 L1200 210 V400 H0z"/><path fill="#5B9FCE" d="M0 280 L200 210 L420 265 L640 195 L860 260 L1040 215 L1200 250 V400 H0z"/>${houses([250, 300, 350, 700, 750, 960], 238)}<path fill="#1768A5" d="M0 330 C200 290 380 300 600 320 C820 340 1000 300 1200 315 V400 H0z"/><path fill="#103B70" d="M0 370 C260 345 520 360 760 372 C960 382 1100 360 1200 366 V400 H0z"/></svg>`;
const heroCount = () => S.hero.length || 1;
const homePh = () => { const pre = innerWidth < 768 ? '' : 'חיפוש לפי '; return S.homeKind === 'info' ? 'בית כנסת, בית הוראה או מוקד...' : S.homeKind === 'services' ? 'עסק, בעל מקצוע או גמ"ח...' : pre + (paid() ? 'שם משפחה, שם פרטי או רחוב...' : 'שם משפחה או שם פרטי...'); };
function heroHtml() {
  const n = heroCount(), cur = S.heroIdx % n;
  const slides = S.hero.length
    ? S.hero.map((h, i) => `<div class="slide ${i === cur ? 'on' : ''}" style="background-image:url('${esc(h.url)}')"></div>`).join('')
    : `<div class="slide on">${HERO_ART_SVG}</div>`;
  const ctrl = n > 1 ? `<button type="button" class="hbtn small hero-pause" data-act="hero-pause" aria-pressed="${!!S.heroPaused}" aria-label="${S.heroPaused ? 'המשך החלפת התמונות' : 'עצירת החלפת התמונות'}">${ic(S.heroPaused ? 'play' : 'pause')}</button>` : '';
  return `<section class="hero" aria-labelledby="hero-t"><div class="wrap hero-txt"><h1 class="hero-title" id="hero-t">את מי מחפשים היום?</h1><p class="hero-sub">אלפון התושבים של רכסים – מוצאים בקלות, נשארים בקשר.</p></div>
  <div class="hero-mid"><div class="slides" aria-hidden="true">${slides}</div><div class="shade"></div>
    <div class="wrap hero-search"><div class="search" role="search"><label class="sr" for="hq">${'חיפוש ' + HOME_KINDS.find(k => k[0] === S.homeKind)[1]}</label><input id="hq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hsug" placeholder="${esc(homePh())}" value="${esc(S.q)}" autocomplete="off"><button type="button" class="go" data-act="home-go">${ic('search')}<span>חיפוש</span></button><ul id="hsug" class="sug" role="listbox" aria-label="הצעות" hidden></ul></div>
    <div class="seg kinds" role="group" aria-label="מה לחפש">${HOME_KINDS.map(([k, l]) => `<button type="button" id="hk-${k}" data-homekind="${k}" aria-pressed="${S.homeKind === k}">${l}</button>`).join('')}</div></div>${ctrl}</div></section>`;
}
function heroGo(d) {
  const n = heroCount(); if (n < 2) return; S.heroIdx = (S.heroIdx + d + n) % n;
  document.querySelectorAll('.hero .slide').forEach((el, i) => el.classList.toggle('on', i === S.heroIdx));
}

/* ---------- עמוד הבית ---------- */
// חיפושים אחרונים: נשמרים רק במכשיר הזה
const RKEY = 'alfon_recent';
function recentList() { try { return JSON.parse(localStorage.getItem(RKEY) || '[]').slice(0, 6); } catch (e) { return []; } }
function saveRecent(q) {
  q = (q || '').trim(); if (q.length < 2) return;
  try { const l = recentList().filter(x => x !== q); l.unshift(q); localStorage.setItem(RKEY, JSON.stringify(l.slice(0, 6))); } catch (e) { }
}
function matchBiz(b, nq) { if (!nq) return true; return [b.name, b.role, b.descr, b.address, b.trade, b.area, b.phone_name, b.phone2_name, catName(b.cat)].some(h => norm(h).includes(nq)); }
function vHome() {
  return `${heroHtml()}<div class="wrap"><div id="home-results">${homeResults()}</div>${AD_A()}</div>`;
}
// ברירת המחדל היא משפחות. עסקים ושירותים הם אפשרות משנית
const HOME_KINDS = [['family', 'משפחות ותושבים'], ['services', 'עסקים ושירותים'], ['info', 'מידע שימושי']];
const famKind = () => S.homeKind === 'family';
function homeResults() {
  const nq = norm(S.q);
  if (!nq && window.homeIdle) return window.homeIdle();
  if (!nq) {
    const rec = recentList();
    const spons = S.biz.filter(b => b.sponsored).slice(0, 4);
    return `<section class="section" aria-label="קיצורי דרך"><div class="tiles">
    ${tilesOn().map(t => {
      const st = `style="--tbg:${t.c[0]};--tic:${t.c[1]}"`, inner = `${ic(t.i)}<span>${t.l}</span>`;
      if (tileSoon(t)) return `<button type="button" class="tile2" ${st} data-soon="${esc(t.l)}">${inner}<span class="soon-tag">בקרוב</span></button>`;
      return `<a class="tile2" ${st} href="${t.href}">${inner}</a>`;
    }).join('')}</div></section>
  ${spons.length ? `<section class="section" aria-label="עסקים בחסות"><div class="section-head"><h2 class="sec-title">${ic('badge')}עסקים בחסות</h2><a class="btn ghost sm" href="#businesses">לכל העסקים</a></div><div class="bgrid">${spons.map(b => bizCard(b)).join('')}</div></section>` : ''}
  ${rec.length ? `<section class="section" aria-label="חיפושים אחרונים"><div class="section-head"><h2>חיפשת לאחרונה</h2><button type="button" class="btn ghost sm" data-act="clear-recent">ניקוי</button></div><div class="recent">${rec.map(q => `<button type="button" class="pill" data-recent="${esc(q)}">${ic('clock')}${esc(q)}</button>`).join('')}</div></section>` : ''}
  <section class="section" aria-label="פעולות"><div class="section-head"><h2>מה עוד אפשר לעשות</h2></div><div class="acts-list">
    <a class="act-row" href="#register"><span class="ico">${ic('plus')}</span><span><b>הרשמת המשפחה</b><span>מצטרפים לאלפון, ובוחרים מה מוצג</span></span></a>
    <a class="act-row" href="#business"><span class="ico">${ic('store')}</span><span><b>רישום עסק</b><span>שהשכנים ימצאו אתכם</span></span></a>
    <a class="act-row" href="#add-pro"><span class="ico">${ic('wrench')}</span><span><b>הצטרפות בעל מקצוע</b><span>הרישום בחינם</span></span></a>
    ${S.settings.printReq && S.settings.printReq.enabled ? `<a class="act-row" href="#print-request"><span class="ico">${ic('print')}</span><span><b>אלפון מודפס</b><span>הזמנת עותק הביתה</span></span></a>` : ''}
    <a class="act-row" href="#me"><span class="ico">${ic('user')}</span><span><b>האזור שלי</b><span>עדכון או מחיקה של הפרטים</span></span></a></div></section>`;
  }
  const H = S.home;
  const K = S.homeKind;
  const fams = famKind() ? H.rows : [];
  const famTotal = famKind() ? H.total : 0;
  const hits = S.biz.filter(b => matchBiz(b, nq));
  const biz = K === 'services' ? hits.filter(b => b.cat !== 'pro') : [];
  const pros = K === 'services' && modOn('pros') ? hits.filter(b => b.cat === 'pro') : [];
  // גמ"חים, בתי כנסת ומספרים חשובים (modules.js)
  const more = window.moreResults ? window.moreResults(nq, K) : { count: 0, html: '' };
  const total = famTotal + biz.length + pros.length + more.count;
  const grp = (title, href, n, html) => `<div class="rgroup"><div class="section-head"><h3>${title}${n ? ` <span class="count">${n}</span>` : ''}</h3>${href ? `<a class="btn ghost sm" href="${href}">לכולם</a>` : ''}</div>${html}</div>`;
  if (H.loading && !fams.length && !biz.length && !pros.length && !more.count) return `<section class="section"><div class="list" role="status" aria-busy="true" aria-label="טוען">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div></section>`;
  return `<section class="section" aria-label="תוצאות"><div class="section-head"><h2>תוצאות</h2><span class="count" aria-live="polite">${famKind() ? '' : total === 1 ? 'תוצאה אחת' : total + ' תוצאות'}</span></div>${
    total ? `${fams.length ? grp('משפחות', famTotal > fams.length ? '#families' : '', 0, `${human() ? quotaBar(fams) : gateBar()}<div class="list">${fams.map(f => famRec(f, S.q)).join('')}</div>`) : ''}${biz.length ? grp('עסקים', biz.length > 4 ? '#businesses' : '', biz.length, `<div class="bgrid">${biz.slice(0, 4).map(b => bizCard(b, S.q)).join('')}</div>`) : ''}${pros.length ? grp('בעלי מקצוע', pros.length > 4 ? '#pros' : '', pros.length, `<div class="bgrid">${pros.slice(0, 4).map(b => bizCard(b, S.q)).join('')}</div>`) : ''}${more.html}`
      : `<div class="empty">${ic('search')}<b>לא מצאנו את "${esc(S.q)}"</b><span class="muted">${famKind() ? 'אפשר לנסות כתיב אחר או רק שם משפחה.' : 'אפשר לנסות מילה אחרת.'}</span>${HOME_KINDS.filter(k => k[0] !== K).map(([k, l]) => `<button type="button" class="btn" data-homekind="${k}">חיפוש ב${{ family: 'משפחות', services: 'עסקים ובשירותים', info: 'מידע השימושי' }[k]}</button>`).join('')}<button type="button" class="btn" data-act="clear-home">ניקוי החיפוש</button></div>`}</section>`;
}
async function loadHome() {
  const H = S.home, my = ++H.seq;
  if (!norm(S.q) || !famKind()) { H.rows = []; H.total = 0; H.loading = false; paintHome(); if (window.paintSug) window.paintSug(); return; }
  H.loading = true; paintHome();
  try { const r = await api.searchFamilies({ q: S.q, limit: 6 }); if (my !== H.seq) return; H.rows = r.rows; H.total = r.total; if (r.total) saveRecent(S.q); }
  catch (e) { if (my !== H.seq) return; H.rows = []; H.total = 0; fail(e); }
  H.loading = false; paintHome(); if (window.paintSug) window.paintSug();
}
function paintHome() { const el = document.getElementById('home-results'); if (el) el.innerHTML = homeResults(); }

/* ---------- כותרות עמודים עם איור ---------- */
const ART_HOMES = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C30 66 60 62 150 70 V84z" fill="#A9CFEA"/><g transform="translate(40 28)"><rect x="0" y="20" width="40" height="30" fill="#fff" stroke="#E07A1F" stroke-width="1.5"/><path d="M-5 22 L20 2 L45 22z" fill="#E07A1F"/><rect x="15" y="32" width="10" height="18" fill="#9DB7CC"/><rect x="4" y="27" width="8" height="7" fill="#D8EAF7"/></g><g transform="translate(88 40)"><rect x="0" y="14" width="30" height="24" fill="#fff" stroke="#E07A1F" stroke-width="1.5"/><path d="M-4 16 L15 1 L34 16z" fill="#E07A1F"/><rect x="11" y="24" width="8" height="14" fill="#9DB7CC"/></g><g fill="#1768A5"><circle cx="22" cy="52" r="12"/><circle cx="132" cy="50" r="11"/><circle cx="140" cy="60" r="9"/></g><g fill="#103B70"><rect x="21" y="60" width="2.5" height="14"/><rect x="131" y="58" width="2.5" height="14"/></g></svg>`;
const ART_SHOPS = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C40 70 90 66 150 72 V84z" fill="#A9CFEA"/><g transform="translate(30 22)"><rect x="0" y="16" width="90" height="40" fill="#fff" stroke="#103B70" stroke-width="1.5"/><path d="M-4 16 h98 l-6 -14 h-86z" fill="#F58A18"/><path d="M0 16 h15 v6 a7.5 6 0 0 1 -15 0z M30 16 h15 v6 a7.5 6 0 0 1 -15 0z M60 16 h15 v6 a7.5 6 0 0 1 -15 0z" fill="#1768A5"/><rect x="10" y="30" width="22" height="26" fill="#D8EAF7"/><rect x="50" y="30" width="30" height="16" fill="#D8EAF7"/></g></svg>`;
const pageBanner = (title, sub, art) => `<div class="page-banner"><div class="wrap"><div><h1>${title}</h1><p>${sub}</p></div>${art}</div></div>`;

/* ---------- משפחות ---------- */
function filterControls(prefix) {
  if (!paid()) return ''; // חיפוש לפי רחוב: רק למנהלים ולבעלי עסקים שמנהל פתח להם. לאחרים האפשרות לא מוצגת בכלל.
  return `<div class="fgroup"><label class="lbl" for="${prefix}street">רחוב</label><select class="sel" id="${prefix}street" data-filter="street"><option value="">כל הרחובות</option>${S.streets.list.map(s => `<option ${S.street === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>`;
}
function vFamilies() {
  const L = 'אבגדהוזחטיכלמנסעפצקרשת'.split(''); const have = new Set(S.letters);
  return `${pageBanner('אלפון משפחות', 'מוצאים בקלות, נשארים בקשר.', ART_HOMES)}<div class="wrap">
  <div class="fam">
    <aside class="filters" aria-label="סינון ופרסומת">${filterControls('d-')}${AD_B()}</aside>
    <section aria-label="רשימת המשפחות">
      <div class="toolbar">
        <div class="row1"><div class="search"><label class="sr" for="fq">חיפוש משפחה</label>${ic('search')}<input id="fq" type="search" placeholder="${paid() ? 'שם משפחה, שם פרטי או רחוב' : 'שם משפחה או שם פרטי'}" value="${esc(S.q)}" autocomplete="off"></div>${paid() ? `<button type="button" class="btn filter-btn" data-act="open-sheet" aria-haspopup="dialog">${ic('filter')}סינון</button>` : ''}</div>
        <div class="letters" role="group" aria-label="לפי אות"><button type="button" class="all" data-clear="letter" aria-pressed="${!S.letter}">הכל</button>${L.map(l => `<button type="button" data-letter="${l}" aria-pressed="${S.letter === l}" ${have.size && !have.has(l) ? 'disabled' : ''}>${l}</button>`).join('')}</div>
        <div class="active-filters" id="active"></div>
      </div>
      <div id="fam-list"></div>
    </section>
  </div></div>`;
}
// הודעה כשהגיעו למכסה היומית (המכסה עצמה נאכפת במסד)
const quotaBar = rows => rows.some(f => f.held === 'quota') ? `<div class="note wait" role="status" style="margin-bottom:12px">${ic('shield')}<div><b>הגעתם למכסת הצפייה היומית.</b> כדי לשמור על פרטי התושבים, אפשר לראות מספר מוגבל של משפחות ביום. משפחות שכבר ראיתם היום יישארו זמינות, והשאר ייפתחו מחר.${S.me.kind === 'human' ? ' לתושבים רשומים יש מכסה גדולה יותר. <a href="#register">להרשמה</a>' : ''}</div></div>` : '';
function gateBar() { return human() ? '' : `<div class="note wait" style="margin-bottom:12px">${ic('shield')}<div><b>כתובות וטלפונים מוצגים אחרי אימות קצר.</b> זה מגן על פרטי התושבים מאיסוף אוטומטי. <button type="button" class="btn sm" data-act="human" style="margin-inline-start:8px">אני לא רובוט</button></div></div>`; }
function renderFamList() {
  const el = document.getElementById('fam-list'); if (!el) return;
  const F = S.fam, act = document.getElementById('active');
  const chips = [];
  if (S.q) chips.push(`<button type="button" class="pill x" data-clear="q">"${esc(S.q)}" ${ic('x')}<span class="sr">הסרה</span></button>`);
  if (S.street) chips.push(`<button type="button" class="pill x" data-clear="street">רחוב ${esc(S.street)} ${ic('x')}<span class="sr">הסרה</span></button>`);
  if (S.letter) chips.push(`<button type="button" class="pill x" data-clear="letter">אות ${esc(S.letter)} ${ic('x')}<span class="sr">הסרה</span></button>`);
  act.innerHTML = `<span class="count" aria-live="polite">${F.loading && !F.rows.length ? 'טוען…' : chips.length && F.rows.length ? 'תוצאות הסינון' : ''}</span>${chips.join('')}${chips.length ? `<button type="button" class="btn ghost sm" data-act="clear-all">ניקוי סינון</button>` : ''}`;
  if (F.err && !F.rows.length) { el.innerHTML = `<div class="empty">${ic('alert')}<b>${esc(F.err)}</b><button type="button" class="btn" data-act="retry-fams">ניסיון נוסף</button></div>`; return; }
  if (F.loading && !F.rows.length) { el.innerHTML = `<div class="list" role="status" aria-busy="true" aria-label="טוען">${'<div class="skel"><i></i><i></i></div>'.repeat(5)}</div>`; return; }
  if (!F.rows.length) {
    el.innerHTML = chips.length ? `<div class="empty">${ic('search')}<b>לא נמצאו משפחות</b><span class="muted">אפשר לנסות כתיב אחר או להסיר את הסינון.</span><button type="button" class="btn" data-act="clear-all">ניקוי סינון</button></div>`
      : `<div class="empty">${ic('users')}<b>האלפון מתחיל להתמלא</b><span class="muted">עוד אין משפחות שאושרו. אפשר להיות הראשונים.</span><a class="btn primary" href="#register">הרשמת המשפחה</a></div>`;
    return;
  }
  // באנר C: אחרי השורה השלישית, ואחר כך כל 10 שורות
  let html = gateBar() + quotaBar(F.rows), open = false, cur = '', row = 0, adN = 0;
  const close = () => { if (open) { html += '</div>'; open = false; } };
  F.rows.forEach((f, i) => {
    const k = f.last[0];
    if (k !== cur) { close(); html += `<div class="letter-head" id="L-${esc(k)}"><b>${esc(k)}</b></div>`; cur = k; }
    if (!open) { html += '<div class="list">'; open = true; }
    html += famRec(f, S.q); row++;
    if ((row === 3 || (row > 3 && (row - 3) % 10 === 0)) && i < F.rows.length - 1) { const ad = AD_C(adN++); if (ad) { close(); html += ad; } }
  });
  close();
  if (F.rows.length < F.total) html += `<div style="text-align:center;margin-top:16px"><button type="button" class="btn" data-act="more-fams" ${F.loading ? 'disabled' : ''}>${F.loading ? 'טוען…' : 'עוד משפחות'}</button></div>`;
  el.innerHTML = html;
}
async function loadFams(more) {
  const F = S.fam, my = ++F.seq;
  F.loading = true; if (!more) { F.rows = []; F.err = ''; } renderFamList();
  try {
    const r = await api.searchFamilies({ q: S.q, letter: S.letter, street: S.street, limit: 20, offset: more ? F.rows.length : 0 });
    if (my !== F.seq) return;
    F.rows = more ? F.rows.concat(r.rows) : r.rows; F.total = r.total; F.err = '';
  } catch (e) { if (my !== F.seq) return; F.err = api.friendly(e); if (more) fail(e); }
  F.loading = false; renderFamList();
  const g = document.getElementById('sh-go'); if (g) g.textContent = 'הצגת התוצאות';
}
function openSheet() {
  S.sheet = 'filter';
  document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="grab" aria-hidden="true"></div><h2 id="sh-t">סינון</h2>${filterControls('m-')}<div class="foot"><button type="button" class="btn" data-act="clear-all">ניקוי</button><button type="button" class="btn primary" data-act="close-sheet" id="sh-go">הצגת התוצאות</button></div></div>`;
  const s = document.getElementById('m-street'); if (s) s.focus();
}
/* ---------- תפריט צד ---------- */
function openDrawer() {
  S.sheet = 'menu';
  const cur = NAVKEY[S.view];
  const item = (href, icon, label, c, extra = '') => `<a href="${href}" ${extra}><span class="ico" style="background:${c[0]};color:${c[1]}">${ic(icon)}</span>${label}${/data-soon/.test(extra) ? '<span class="soon-tag">בקרוב</span>' : ''}</a>`;
  document.getElementById('sheet-root').innerHTML = `<div class="drawer-back" data-act="close-sheet"></div><div class="drawer" role="dialog" aria-modal="true" aria-label="תפריט"><nav aria-label="תפריט ראשי" style="display:contents">
    <div class="dh"><span class="logo"><img src="logo.png" alt="" width="158" height="48"></span><button type="button" class="mini" data-act="close-sheet" aria-label="סגירת התפריט">${ic('x')}</button></div>
    ${item('#home', 'home', 'בית', ['#D8EAF7', '#103B70'], cur === 'home' ? 'aria-current="page"' : '')}
    ${tilesOn().map(t => item(tileSoon(t) ? '#home' : t.href, t.i, t.l, t.c, tileSoon(t) ? `data-soon="${esc(t.l)}"` : (t.href === '#' + S.view ? 'aria-current="page"' : ''))).join('')}
    <hr>
    ${item('#me', 'user', 'האזור שלי', ['#E3F0FA', '#1768A5'], cur === 'me' ? 'aria-current="page"' : '')}
    ${item('#register', 'plus', 'מצטרפים לאלפון', ['#E3F0FA', '#1768A5'])}
    ${item('#business', 'store', 'רישום עסק', ['#E3F0FA', '#1768A5'])}
    ${item('#add-pro', 'wrench', 'הצטרפות בעל מקצוע', ['#E3F0FA', '#1768A5'])}
    ${shopDrawer(item)}
    ${item('#privacy', 'shield', 'מדיניות הפרטיות', ['#E3F0FA', '#1768A5'])}
    ${item('#accessibility', 'user', 'הצהרת נגישות', ['#E3F0FA', '#1768A5'])}
  </nav></div>`;
  const b = document.querySelector('.drawer [data-act="close-sheet"]'); if (b) b.focus();
}
function closeDrawer() { if (S.sheet === 'menu') { S.sheet = false; document.getElementById('sheet-root').innerHTML = ''; } }
// קישורים בתפריט העליון ובתפריט הצד: "בקרוב" ובעלי מקצוע
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  if (a.dataset.soon) { e.preventDefault(); closeDrawer(); toast(`${a.dataset.soon}: בקרוב באלפון`); return; }
  if (a.dataset.gopro) { e.preventDefault(); closeDrawer(); go('pros'); return; }
  if (a.closest('.drawer')) closeDrawer();
});
let sheetReject = null;
function closeSheet() {
  const wasMenu = S.sheet === 'menu';
  S.sheet = false; document.getElementById('sheet-root').innerHTML = '';
  if (sheetReject) { const r = sheetReject; sheetReject = null; r('cancel'); }
  const b = document.querySelector(wasMenu ? '.menu-btn' : '.filter-btn'); if (b) b.focus();
}

/* ---------- "אני לא רובוט" ---------- */
let tsLoad = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (tsLoad) return tsLoad;
  tsLoad = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
    s.onload = () => res(); s.onerror = () => { tsLoad = null; rej(new Error('Failed to fetch')); };
    document.head.appendChild(s);
  });
  return tsLoad;
}
// מחזיר אסימון אימות. בלי מפתח Turnstile במצב אמיתי: בלי אימות (רק לבדיקות).
function getCaptcha() {
  if (api.live && !CFG.turnstileSiteKey) return Promise.resolve(undefined);
  return new Promise((resolve, reject) => {
    S.sheet = 'robot';
    sheetReject = reject;
    const done = t => { sheetReject = null; S.sheet = false; document.getElementById('sheet-root').innerHTML = ''; resolve(t); };
    document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rb-t" style="max-width:520px;margin-inline:auto"><div class="grab" aria-hidden="true"></div><h2 id="rb-t">רק רגע, לפני שממשיכים</h2><p class="muted" style="margin:0">כדי להגן על פרטי התושבים מאיסוף אוטומטי, אנחנו מוודאים שאתם לא רובוט.</p>
      ${api.live ? `<div id="ts-box" style="min-height:70px"></div><span class="small muted" id="ts-st">טוען בדיקה…</span>` : `<label class="robot"><input type="checkbox" id="robot-cb"><span id="robot-st">אני לא רובוט</span><span class="brandmark">${ic('shield')}<br>דמו</span></label>`}
      <div class="foot"><button type="button" class="btn" data-act="close-sheet">ביטול</button></div></div>`;
    if (!api.live) {
      const cb = document.getElementById('robot-cb'); cb.focus();
      cb.addEventListener('change', () => { cb.disabled = true; document.getElementById('robot-st').textContent = 'בודק…'; setTimeout(() => done(undefined), 500); });
      return;
    }
    loadTurnstile().then(() => {
      const st = document.getElementById('ts-st'); if (st) st.textContent = '';
      window.turnstile.render('#ts-box', { sitekey: CFG.turnstileSiteKey, language: 'he', callback: t => done(t), 'error-callback': () => { const s = document.getElementById('ts-st'); if (s) s.textContent = 'הבדיקה נכשלה. סגרו ונסו שוב.'; } });
    }).catch(e => { sheetReject = null; S.sheet = false; document.getElementById('sheet-root').innerHTML = ''; reject(e); });
  });
}
async function needHuman() {
  if (human()) return true;
  try {
    const t = await getCaptcha();
    await api.verifyHuman(t);
    await refreshMe();
    toast('אומת. הפרטים מוצגים.');
    return true;
  } catch (e) { if (e !== 'cancel') fail(e); return false; }
}

/* ---------- כניסה ---------- */
function loginBox(title, sub) {
  const L = S.login;
  const body = L.step === 'code'
    ? `<div class="f"><label for="lg-code">הקוד שקיבלתם במייל</label><input id="lg-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" dir="ltr" value="${esc(L.code)}" ${L.err ? 'aria-invalid="true" aria-describedby="lg-e"' : ''}>${err(L.err, 'lg-e')}<span class="hint">שלחנו קוד אל <bdi>${esc(L.email)}</bdi>. לא הגיע תוך דקה? בדקו בתיקיית הספאם.</span></div>
      <div class="actions"><button type="button" class="btn" data-act="lg-back">מייל אחר</button><button type="button" class="btn primary" data-act="lg-verify" ${L.busy ? 'disabled' : ''}>${L.busy ? 'בודק…' : 'כניסה'}</button></div>`
    : `<div class="f"><label for="lg-email">כתובת מייל</label><input id="lg-email" type="email" dir="ltr" inputmode="email" autocomplete="email" value="${esc(L.email)}" ${L.err ? 'aria-invalid="true" aria-describedby="lg-e"' : ''}>${err(L.err, 'lg-e')}<span class="hint">נשלח אליכם קוד כניסה. בלי סיסמה.</span></div>
      <div class="actions" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="lg-send" ${L.busy ? 'disabled' : ''}>${L.busy ? 'שולח…' : 'שלחו לי קוד'}</button></div>
      ${CFG.googleLogin || !api.live ? `<button type="button" class="btn block" data-act="lg-google">המשך עם חשבון גוגל</button>` : ''}`;
  return `<section class="card" style="max-width:560px" aria-label="כניסה"><div><h2>${title}</h2><p class="muted" style="margin:4px 0 0">${sub}</p></div>${body}</section>`;
}
async function loginSend() {
  const L = S.login; L.email = L.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(L.email)) { L.err = 'צריך כתובת מייל מלאה, למשל name@gmail.com'; render(); focusErr(); return; }
  L.err = ''; L.busy = true; render();
  try {
    const t = await getCaptcha();
    await api.sendEmailCode(L.email, t);
    L.step = 'code'; L.code = ''; toast(api.live ? 'הקוד נשלח למייל' : 'בדמו: כל קוד של 6 ספרות עובד');
  } catch (e) { if (e !== 'cancel') L.err = api.friendly(e); }
  L.busy = false; render(); const c = document.getElementById(L.step === 'code' ? 'lg-code' : 'lg-email'); if (c) c.focus();
}
async function loginVerify() {
  const L = S.login; const code = dig(L.code);
  if (code.length < 6) { L.err = 'צריך את כל הספרות של הקוד'; render(); focusErr(); return; }
  L.err = ''; L.busy = true; render();
  try { await api.verifyEmailCode(L.email, code); await afterLogin(); }
  catch (e) { L.err = api.friendly(e); L.busy = false; render(); focusErr(); }
}
async function afterLogin() {
  S.login = { step: 'email', email: '', code: '', err: '', busy: false };
  await refreshMe(); await loadMy();
  if (S.view === 'register' && S.reg.step === 0) S.reg.step = S.my.family ? -1 : 1;
  if ((S.view === 'business' || S.view === 'add-pro') && S.biz2.step === -2) S.biz2.step = 0;
  if (S.view === 'admin-panel') { await adminEnter(); return; }
  toast('נכנסתם בהצלחה'); render(true);
}

/* ---------- הרשמת משפחה ---------- */
const VISQ = [['p', 'כולם', 'כל מבקר שעבר אימות "אני לא רובוט"'], ['m', 'רק תושבים רשומים ומאושרים', 'מי שנרשם ואושר על ידי מנהל'], ['h', 'לא להציג', 'הפרט נשמר אצלנו אבל לא מופיע באלפון']];
function regRow() {
  const r = S.reg;
  return { last_name: r.last.trim(), first_name: r.first.trim(), street: r.street.trim(), house_num: String(r.num || '').trim(), home: r.home.trim(), m1: r.m1.trim(), m1_name: r.m1n.trim(), m2: r.m2.trim(), m2_name: r.m2n.trim(), fax: r.fax.trim(), email: r.email.trim(), vis: r.vis, in_print: r.print, print_phones: r.printPhone, wants_updates: r.updates };
}
function vRegister() {
  const r = S.reg, e = r.errors;
  if (r.done) return `<div class="wrap page" style="max-width:720px"><h1 class="sr">${r.editId ? 'עדכון פרטי המשפחה' : 'הרשמת המשפחה לאלפון'}</h1><div class="card">${r.editId
    ? (r.pendingAgain ? `<div class="note wait">${ic('clock')}<div><b>השינויים נשמרו.</b><br>שיניתם שם או כתובת, ולכן הרשומה תחזור לאלפון אחרי אישור מנהל.</div></div>` : `<div class="note ok">${ic('check')}<div><b>השינויים נשמרו ומופיעים באלפון.</b></div></div>`)
    : `<div class="note wait">${ic('clock')}<div><b>הבקשה נשלחה וממתינה לאישור מנהל.</b><br>אחד ממנהלי האלפון יבדוק את הפרטים. את מצב הבקשה רואים באזור האישי.</div></div>`}
    <div class="actions"><a class="btn" href="#home">לעמוד הבית</a><a class="btn primary" href="#me">לאזור שלי</a></div></div></div>`;
  if (r.step < 0) {
    if (S.me.real && S.my.loaded && S.my.family && !r.editId) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1>המשפחה שלכם כבר רשומה</h1><p class="muted" style="margin:0">אפשר לעדכן את הפרטים או לבחור מחדש מה מוצג, מהאזור האישי.</p><div class="actions" style="justify-content:flex-start"><a class="btn primary" href="#me">לאזור שלי</a></div></div></div>`;
    const sample = { last: 'כהן', first: 'יעקב', street: 'הזית', num: '12', m1: '052-0000000', m1n: 'יעקב' };
    return `<div class="wrap page"><div class="intro"><div><h1>גם המשפחה שלכם באלפון?</h1><p class="lead">מוסיפים את הפרטים פעם אחת, ובוחרים בדיוק מה השכנים יוכלו לראות.</p>
    <ul class="benefits"><li>${ic('check')}<span>בלי סיסמה. נכנסים עם קוד שנשלח למייל${CFG.googleLogin || !api.live ? ', או עם חשבון גוגל' : ''}.</span></li><li>${ic('check')}<span>לכל פרט בוחרים מי רואה אותו: כולם, רק רשומים, או אף אחד.</span></li><li>${ic('check')}<span>הכתובת נבחרת מרשימת הרחובות הרשמית, ואם הרחוב חסר מקלידים אותו.</span></li><li>${ic('check')}<span>אפשר לשנות פרטים או לבקש מחיקה בכל רגע מהאזור האישי.</span></li></ul>
    <button type="button" class="btn primary" data-act="reg-start">מתחילים בהרשמה</button></div>
    <div class="list" aria-hidden="true" inert>${famRec(sample, '', { preview: true, as: 'member' })}</div></div></div>`;
  }
  const titles = ['כניסה', 'פרטי המשפחה', 'מי יראה מה', 'אישור ושליחה'];
  const prog = r.editId ? `<div class="progress"><span class="lbl">עריכת פרטים · ${titles[r.step]}</span></div>` : `<div class="progress"><span class="lbl">שלב ${r.step + 1} מתוך 4 · ${titles[r.step]}</span><div class="bar" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${r.step + 1}" aria-label="התקדמות ההרשמה"><i style="width:${(r.step + 1) * 25}%"></i></div></div>`;
  if (r.step === 0) return `<div class="wrap page"><h1 class="sr">הרשמת המשפחה לאלפון</h1><div style="display:grid;gap:16px;max-width:560px">${prog}${loginBox('כניסה', 'כדי שרק אתם תוכלו לעדכן או למחוק את הפרטים בהמשך.')}<div><button type="button" class="btn ghost" data-act="reg-back">חזרה</button></div></div></div>`;
  let b = '';
  if (r.step === 1) {
    const inp = (id, key, label, extra = '') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" data-bind="${key}" value="${esc(r[key])}" ${extra} aria-describedby="${id}-e" ${e[key] ? 'aria-invalid="true"' : ''}>${err(e[key], id + '-e')}</div>`;
    const streetField = r.manualStreet
      ? `<div class="f"><label for="r-street">רחוב (הקלדה ידנית)</label><input id="r-street" data-bind="street" maxlength="60" value="${esc(r.street)}" aria-describedby="r-street-e" ${e.street ? 'aria-invalid="true"' : ''}>${err(e.street, 'r-street-e')}<button type="button" class="btn ghost sm" data-act="street-list" style="justify-self:start">חזרה לבחירה מהרשימה</button></div>`
      : `<div class="f"><label for="r-street">רחוב</label><input id="r-street" data-bind="street" list="street-list" value="${esc(r.street)}" autocomplete="off" maxlength="60" placeholder="מתחילים להקליד" aria-describedby="r-street-h r-street-e" ${e.street ? 'aria-invalid="true"' : ''}><datalist id="street-list">${S.streets.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist><span class="hint" id="r-street-h">${esc(S.streets.status)}</span>${err(e.street, 'r-street-e')}<button type="button" class="btn ghost sm" data-act="street-manual" style="justify-self:start">הרחוב לא ברשימה? הקלדה ידנית</button></div>`;
    b = `<h2>פרטי המשפחה</h2>
    <div class="two">${inp('r-last', 'last', 'שם משפחה', 'maxlength="40"')}${inp('r-first', 'first', 'שם פרטי', 'maxlength="40"')}</div>
    <div class="two">${streetField}<div class="f"><label for="r-num">מספר בית</label><input id="r-num" data-bind="num" inputmode="numeric" maxlength="10" value="${esc(r.num)}"></div></div>
    <h3 style="margin-top:8px">טלפונים <span class="hint small muted" style="font-weight:400">(צריך לפחות מספר אחד)</span></h3>${err(e.phones, 'r-phones-e')}
    <div class="two">${inp('r-home', 'home', 'טלפון בית', 'inputmode="tel" autocomplete="tel" maxlength="20"')}${inp('r-fax', 'fax', 'פקס <span class="hint">(לא חובה)</span>', 'inputmode="tel" maxlength="20"')}</div>
    <div class="two">${inp('r-m1', 'm1', 'פלאפון 1', 'inputmode="tel" maxlength="20"')}${inp('r-m1n', 'm1n', 'שם בעל פלאפון 1', 'maxlength="30"')}</div>
    <div class="two">${inp('r-m2', 'm2', 'פלאפון 2 <span class="hint">(לא חובה)</span>', 'inputmode="tel" maxlength="20"')}${inp('r-m2n', 'm2n', 'שם בעל פלאפון 2', 'maxlength="30"')}</div>
    <div class="f"><label for="r-email">מייל להצגה באלפון <span class="hint">(לא חובה)</span></label><input id="r-email" data-bind="email" type="email" dir="ltr" autocomplete="email" maxlength="100" value="${esc(r.email)}" aria-describedby="r-email-e" ${e.email ? 'aria-invalid="true"' : ''}>${err(e.email, 'r-email-e')}</div>
    <div class="actions">${r.editId ? '<a class="btn" href="#me">ביטול</a>' : '<button type="button" class="btn" data-act="reg-back">חזרה</button>'}<button type="button" class="btn primary" data-act="to-privacy">המשך</button></div>`;
  }
  if (r.step === 2) {
    const qs = [['addr', 'מי יוכל לראות את הכתובת?', true], ['home', 'מי יוכל לראות את טלפון הבית?', r.home], ['m1', `מי יוכל לראות את פלאפון 1${r.m1n ? ' (' + esc(r.m1n) + ')' : ''}?`, r.m1], ['m2', `מי יוכל לראות את פלאפון 2${r.m2n ? ' (' + esc(r.m2n) + ')' : ''}?`, r.m2], ['fax', 'מי יוכל לראות את הפקס?', r.fax], ['email', 'מי יוכל לראות את המייל?', r.email]].filter(x => x[2]);
    b = `<h2>מי יראה מה?</h2>${qs.map(([k, q]) => `<fieldset class="privacy-q" style="border:0;margin:0;padding-inline:0"><legend style="font-weight:600;margin-bottom:12px">${q}</legend><div class="choices">${VISQ.map(([v, t, sb]) => `<label class="choice"><input type="radio" name="vis-${k}" value="${v}" data-vis="${k}" ${r.vis[k] === v ? 'checked' : ''}><div><b>${t}</b><span>${sb}</span></div></label>`).join('')}</div></fieldset>`).join('')}
    <div class="pv-toggle"><button type="button" class="btn block" data-act="toggle-pv" aria-expanded="${r.showPv}">${ic('eye')}כך יראו את הפרטים שלי</button><div ${r.showPv ? '' : 'hidden'} style="margin-top:12px" id="pv-inline"></div></div>
    <div class="privacy-q" style="border:0"><b>אלפון מודפס</b><label class="check"><input type="checkbox" id="r-print" ${r.print ? 'checked' : ''}><span>לכלול את המשפחה גם באלפון המודפס, שנשלח למי שמזמין אותו</span></label>${r.print ? `<label class="check"><input type="checkbox" id="r-print-phone" ${r.printPhone ? 'checked' : ''}><span>לכלול גם את מספרי הטלפון בהדפסה</span></label>` : ''}<div class="explain">עותק מודפס שכבר נשלח לא ניתן לעדכן או להסיר. שינוי שתעשו ייכנס בהפקה הבאה.</div></div>
    <div class="actions"><button type="button" class="btn" data-go="1">חזרה</button>${r.editId ? `<button type="button" class="btn primary" data-act="submit-reg" ${r.busy ? 'disabled' : ''}>${r.busy ? 'שומר…' : 'שמירת השינויים'}</button>` : '<button type="button" class="btn primary" data-go="3">המשך</button>'}</div>`;
  }
  if (r.step === 3) b = `<h2>אישור ושליחה</h2><div class="policy" tabindex="0" role="region" aria-label="תקציר מדיניות הפרטיות">${policyHtml()}</div>
    <label class="check"><input type="checkbox" id="agree" ${r.agree ? 'checked' : ''}><span><b>קראתי ואני מאשר/ת את <a href="#privacy" target="_blank">מדיניות הפרטיות</a></b>, ומסכים/ה לפרסום הפרטים לפי מה שבחרתי.</span></label>
    <label class="check"><input type="checkbox" id="updates" ${r.updates ? 'checked' : ''}><span>אשמח לקבל עדכונים קהילתיים במייל (לא חובה)</span></label>
    <label class="check"><input type="checkbox" id="offers" ${r.offers ? 'checked' : ''}><span>אני מסכים/ה לקבל במייל הצעות מסחריות מאלפון (לא חובה, אפשר לבטל בכל רגע)</span></label>
    <div class="actions"><button type="button" class="btn" data-go="2">חזרה</button><button type="button" class="btn primary" data-act="submit-reg" ${r.agree && !r.busy ? '' : 'disabled'}>${r.busy ? 'שולח…' : 'שליחה לאישור'}</button></div>`;
  return `<div class="wrap page"><h1 class="sr">${r.editId ? 'עדכון פרטי המשפחה' : 'הרשמת המשפחה לאלפון'}</h1><div class="flow"><section class="card" aria-label="הרשמת משפחה">${prog}${b}</section>
    <aside class="pv-col" aria-label="תצוגה מקדימה"><span class="cap">כך זה ייראה באלפון</span><div class="seg" role="group" aria-label="כך רואה" style="justify-self:start">${[['human', 'מבקר'], ['member', 'תושב רשום']].map(([k, l]) => `<button type="button" data-pvas="${k}" aria-pressed="${S.pvAs === k}">${l}</button>`).join('')}</div><div id="pv-side"></div></aside></div></div>`;
}
function renderPv() {
  const r = S.reg;
  const full = { id: 'pv', last_name: r.last || 'כהן', first_name: r.first || 'יעקב', street: r.street || 'הזית', house_num: r.num || '12', home: r.home, m1: r.m1 || (r.home ? '' : '052-0000000'), m1_name: r.m1n, m2: r.m2, m2_name: r.m2n, fax: r.fax, email: r.email, vis: r.vis };
  const html = `<div class="list">${famRec(api.shortView(full, S.pvAs), '', { preview: true, as: S.pvAs })}</div>`;
  const side = document.getElementById('pv-side'); if (side) side.innerHTML = html;
  const inl = document.getElementById('pv-inline'); if (inl) inl.innerHTML = html;
}
function validateReg() {
  const r = S.reg, er = {};
  if (!r.last.trim()) er.last = 'צריך למלא שם משפחה';
  if (!r.first.trim()) er.first = 'צריך למלא שם פרטי';
  if (!r.street.trim()) er.street = 'צריך למלא רחוב';
  const mf = S.my.family, noPhones = r.editId && mf && !['home', 'm1', 'm2'].some(k => mf[k] && !delP(mf, k)); // מי שמחק את כל המספרים יכול לערוך בלי מספר
  if (!noPhones && ![r.home, r.m1, r.m2].some(x => dig(x).length >= 9)) er.phones = 'צריך למלא לפחות טלפון אחד מלא: בית או פלאפון';
  ['home', 'm1', 'm2', 'fax'].forEach(k => { if (r[k] && dig(r[k]).length < 9) er[k] = 'המספר לא מלא'; });
  if (r.m2 && !r.m2n.trim()) er.m2n = 'למי שייך פלאפון 2?';
  if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) er.email = 'כתובת המייל לא תקינה';
  return er;
}
async function submitReg() {
  const r = S.reg; if (r.busy) return;
  r.busy = true; render();
  try {
    const row = regRow();
    if (r.editId) { row.id = r.editId; } else { row.policy_version = POLICY_VERSION; if (r.offers) row.wants_offers = true; }
    const before = S.my.family;
    const saved = await api.saveFamily(row);
    r.pendingAgain = !!(r.editId && before && before.status === 'approved' && saved.status === 'pending');
    if (before && (saved.del_fields || []).length > (before.del_fields || []).length) toast('מחיקת המספר נשלחה לאישור מנהל');
    S.my.family = saved; S.my.loaded = true; r.done = true;
  } catch (e) { fail(e); }
  r.busy = false; render(true); window.scrollTo({ top: 0 });
}
function startEdit() {
  const f = S.my.family; if (!f) return;
  S.reg = Object.assign(EMPTY_REG(), { step: 1, editId: f.id, last: f.last_name, first: f.first_name, street: f.street, manualStreet: !!f.street && !S.streets.list.includes(f.street), num: f.house_num, home: delP(f, 'home') ? '' : f.home, m1: delP(f, 'm1') ? '' : f.m1, m1n: delP(f, 'm1') ? '' : f.m1_name, m2: delP(f, 'm2') ? '' : f.m2, m2n: delP(f, 'm2') ? '' : f.m2_name, fax: delP(f, 'fax') ? '' : f.fax, email: f.email, vis: Object.assign({ addr: 'p', home: 'm', m1: 'm', m2: 'm', fax: 'm', email: 'm' }, f.vis), print: f.in_print, printPhone: f.print_phones, updates: f.wants_updates, agree: true });
  go('register');
}

/* ---------- האזור שלי ---------- */
const FIELDS = [['addr', 'כתובת'], ['home', 'טלפון בית'], ['m1', 'פלאפון 1'], ['m2', 'פלאפון 2'], ['fax', 'פקס'], ['email', 'מייל']];
const STATUS_HE = { pending: ['wait', 'clock', 'ממתין לאישור מנהל'], approved: ['ok', 'check', 'מאושר ומופיע באלפון'], rejected: ['bad', 'x', 'הבקשה לא אושרה'] };
async function loadMy() {
  if (!S.me.real) { S.my = { family: null, loaded: true, confirmDelete: false, deleted: false }; return; }
  try { S.my.family = await api.myFamily(); } catch (e) { fail(e); }
  S.my.loaded = true;
}
// סוג החשבון, לפי מה שהשרת קבע
function acctType() {
  const me = S.me, f = S.my.family;
  const [cls, icon, t] = me.adminUser ? ['ok', 'shield', 'מנהל']
    : me.kind === 'paid' ? ['ok', 'store', f && f.status === 'approved' ? 'תושב רשום ובעל עסק, עם חיפוש לפי רחוב' : 'בעל עסק, עם חיפוש לפי רחוב']
    : me.kind === 'member' ? ['ok', 'check', 'תושב רשום']
    : f && f.del_at ? ['wait', 'clock', 'מבקר, המשפחה ממתינה למחיקה']
    : f && f.status === 'pending' ? ['wait', 'clock', 'ממתין לאישור כתושב רשום']
    : ['wait', 'user', 'מבקר, עוד לא תושב רשום'];
  return `<p style="margin:8px 0 0">סוג החשבון: <span class="status ${cls}">${ic(icon)}${esc(t)}</span></p>`;
}
// שלב 13: מחיקת מספרים או משפחה עוברת לאישור מנהל. עד האישור הפרטים מוסתרים
const PHONES = [['home', 'טלפון בית'], ['m1', 'פלאפון 1'], ['m2', 'פלאפון 2'], ['fax', 'פקס']];
const delP = (f, k) => !!f && (f.del_fields || []).includes(k);
function numbersCard(f) {
  if (f.del_at) return '';
  const wait = PHONES.filter(([k]) => delP(f, k)), left = PHONES.filter(([k]) => f[k] && !delP(f, k)), pick = S.my.pick || {};
  if (!wait.length && !left.length) return '';
  return `<section class="card" aria-labelledby="me-num-t"><h2 id="me-num-t">מחיקת מספרי טלפון</h2>
    ${wait.length ? `<div class="note wait">${ic('clock')}<div><b>ממתינים למחיקה: ${wait.map(x => x[1]).join(', ')}.</b><br>המספרים כבר לא מוצגים באלפון. אחרי אישור מנהל הם יימחקו, ותקבלו על זה מייל.</div></div><div><button type="button" class="btn" data-act="del-num-cancel">ביטול הבקשה</button></div>` : ''}
    ${left.length ? `<p class="muted" style="margin:0">מסמנים מה למחוק. המספרים יוסתרו מיד, ויימחקו אחרי אישור מנהל.</p>${left.map(([k, l]) => `<label class="check"><input type="checkbox" id="del-${k}" data-delpick="${k}" ${pick[k] ? 'checked' : ''}><span>${l}: <bdi dir="ltr">${esc(f[k])}</bdi></span></label>`).join('')}<div><button type="button" class="btn" data-act="del-num">שליחת בקשת מחיקה</button></div>` : ''}</section>`;
}
async function delSave(patch, msg) {
  try { S.my.family = await api.saveFamily(Object.assign({ id: S.my.family.id }, patch)); S.my.pick = {}; S.my.confirmDelete = false; await refreshMe(); toast(msg); } catch (er) { fail(er); }
  render(true);
}
function vMe() {
  if (!S.me.real) return `<div class="wrap page"><div class="page-head"><h1>האזור שלי</h1><p class="muted" style="margin:0">כאן מעדכנים את פרטי המשפחה, בוחרים מה מוצג, או מבקשים למחוק אותם.</p></div>${loginBox('כניסה לאזור האישי', 'עם המייל שאיתו נרשמתם.')}</div>`;
  const m = S.my;
  const out = `<button type="button" class="btn ghost sm" data-act="logout">יציאה מהחשבון</button>`;
  if (m.deleted) return `<div class="wrap page" style="max-width:720px"><div class="card"><div class="note ok">${ic('check')}<div><b>הרשומה נמחקה מהאלפון.</b></div></div><div class="actions" style="justify-content:flex-start"><a class="btn" href="#home">לעמוד הבית</a>${out}</div></div></div>`;
  if (!m.loaded) return `<div class="wrap page"><div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(2)}</div></div>`;
  const sub = S.me.kind === 'paid' && !S.me.adminUser ? `<section class="card"><h2>חיפוש לפי רחוב</h2><p style="margin:0">${ic('check', 'style="vertical-align:-4px;color:var(--ok)"')} פתוח לכם בעמוד <a href="#families">המשפחות</a>, כבעלי עסק באלפון.</p></section>` : '';
  const f = m.family;
  const box = POLICY_MAIL, ms = S.settings.mailSearch && f && f.status === 'approved' ? `<section class="card"><h2>חיפוש במייל</h2><p style="margin:0">אפשר לחפש משפחה גם בלי להיכנס לאתר. שולחים מייל אל <bdi dir="ltr">${esc(box)}</bdi>, ובנושא כותבים למשל <b>חיפוש כהן משה</b>. התשובה מגיעה תוך כמה דקות.</p><p class="small muted" style="margin:0">שולחים מהכתובת <bdi>${esc(S.me.email)}</bdi>. עד 10 חיפושים ביום, ועד 5 משפחות בכל תשובה. בשבת ובחג אין מענה.</p><div><a class="btn" href="mailto:${esc(box)}?subject=${encodeURIComponent('חיפוש ')}">כתיבת מייל לחיפוש</a></div></section>` : '';
  if (!f) return `<div class="wrap page" style="max-width:720px"><div class="page-head"><h1>האזור שלי</h1><p class="muted" style="margin:0">מחוברים בתור <bdi>${esc(S.me.email)}</bdi>.</p>${acctType()}</div><div style="display:grid;gap:24px"><section class="card"><h2>המשפחה שלכם עוד לא באלפון</h2><p class="muted" style="margin:0">ההרשמה לוקחת כמה דקות, ואתם בוחרים מה מוצג.</p><div><a class="btn primary" href="#register">הרשמת המשפחה</a></div></section>${window.meExtras ? window.meExtras() : ''}${sub}<div>${out}</div></div></div>`;
  const st = f.del_at ? ['wait', 'clock', 'ממתין למחיקה'] : STATUS_HE[f.status] || STATUS_HE.pending;
  const v = Object.assign({ addr: 'p', home: 'm', m1: 'm', m2: 'm', fax: 'm', email: 'm' }, f.vis);
  return `<div class="wrap page"><div class="page-head"><h1>האזור שלי</h1><p class="muted" style="margin:0">מחוברים בתור <bdi>${esc(S.me.email)}</bdi>.</p>${acctType()}</div>
  <div class="mine"><div style="display:grid;gap:24px;min-width:0">
    <section class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2>כרטיס המשפחה שלי</h2><span class="status ${st[0]}">${ic(st[1])}${st[2]}</span></div>
      <dl class="kv"><dt>שם</dt><dd>משפחת ${esc(f.last_name)}, ${esc(f.first_name)}</dd><dt>כתובת</dt><dd>${esc(`${f.street} ${f.house_num}`.trim() || '—')}</dd><dt>טלפון בית</dt><dd>${esc(f.home || '—')}</dd><dt>פלאפון 1</dt><dd>${f.m1 ? esc(f.m1) + (f.m1_name ? ' · ' + esc(f.m1_name) : '') : '—'}</dd><dt>פלאפון 2</dt><dd>${f.m2 ? esc(f.m2) + (f.m2_name ? ' · ' + esc(f.m2_name) : '') : '—'}</dd><dt>פקס</dt><dd>${esc(f.fax || '—')}</dd><dt>מייל</dt><dd>${esc(f.email || '—')}</dd><dt>אלפון מודפס</dt><dd>${f.in_print ? (f.print_phones ? 'כלולים, כולל טלפונים' : 'כלולים, בלי טלפונים') : 'לא כלולים'}</dd></dl>
      <div><button type="button" class="btn" data-act="edit">עריכת פרטים</button></div></section>
    <section class="card"><h2>מי רואה מה</h2>${FIELDS.map(([k, l]) => `<div class="f"><label for="me-${k}">${l}</label><select id="me-${k}" data-mevis="${k}" ${delP(f, k) ? 'disabled' : ''}><option value="p" ${v[k] === 'p' ? 'selected' : ''}>כולם</option><option value="m" ${v[k] === 'm' ? 'selected' : ''}>רק תושבים רשומים ומאושרים</option><option value="h" ${v[k] === 'h' ? 'selected' : ''}>לא להציג</option></select></div>`).join('')}<span class="small muted">שינוי נשמר מיד.</span></section>
    <section class="card"><h2>הודעות במייל</h2><label class="check"><input type="checkbox" id="me-updates" data-memail="wants_updates" ${f.wants_updates ? 'checked' : ''}><span>עדכונים קהילתיים</span></label><label class="check"><input type="checkbox" id="me-offers" data-memail="wants_offers" ${f.wants_offers ? 'checked' : ''}><span>הצעות מסחריות מאלפון</span></label><span class="small muted">לא חובה. שינוי נשמר מיד.</span></section>
    ${window.meExtras ? window.meExtras() : ''}
    ${sub}${ms}
    ${numbersCard(f)}
    <section class="card"><h2>הסרה מהאלפון</h2>${f.del_at ? `<div class="note wait">${ic('clock')}<div><b>הבקשה למחיקת המשפחה ממתינה לאישור מנהל.</b><br>אתם כבר לא מופיעים באלפון. אחרי האישור כל הפרטים יימחקו, ותקבלו על זה מייל אל <bdi>${esc(S.me.email)}</bdi>.</div></div><div><button type="button" class="btn" data-act="undo-delete">ביטול הבקשה וחזרה לאלפון</button></div>` : m.confirmDelete ? `<div class="note wait">${ic('alert')}<div><b>לשלוח בקשה למחיקת המשפחה?</b> אתם תוסתרו מהאלפון מיד. אחרי אישור מנהל כל הפרטים יימחקו, ואי אפשר יהיה לשחזר אותם. עותקים מודפסים שכבר נשלחו לא ישתנו.</div></div><div class="actions" style="justify-content:flex-start"><button type="button" class="btn danger" data-act="do-delete">כן, לשלוח בקשה</button><button type="button" class="btn" data-act="cancel-delete">ביטול</button></div>` : `<p class="muted" style="margin:0">אפשר לבקש להסיר את המשפחה בכל רגע. הבקשה עוברת לאישור מנהל.</p><div><button type="button" class="btn danger" data-act="ask-delete">בקשה להסרת המשפחה</button></div>`}</section>
    <div>${out} <a class="btn ghost sm" href="#privacy">מדיניות הפרטיות</a> <a class="btn ghost sm" href="#accessibility">הצהרת נגישות</a></div>
  </div>
  <aside class="pv-col" style="position:static"><span class="cap">כך רואים אתכם</span><div class="seg" role="group" aria-label="כך רואה" style="justify-self:start">${[['human', 'מבקר'], ['member', 'תושב רשום']].map(([k, l]) => `<button type="button" data-pvas="${k}" aria-pressed="${S.pvAs === k}">${l}</button>`).join('')}</div><div class="list">${famRec(api.shortView(f, S.pvAs), '', { preview: true, as: S.pvAs })}</div></aside></div></div>`;
}

/* ---------- אלפון מודפס ---------- */
function vPrintReq() {
  const P = S.settings.printReq || {}, r = S.preq, e = r.errors;
  if (!P.enabled) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1>אלפון מודפס</h1><div class="note wait">${ic('clock')}<div><b>ההזמנה סגורה כרגע.</b> נעדכן כשתיפתח הזמנה למהדורה הבאה.</div></div><a class="btn" href="#home">לעמוד הבית</a></div></div>`;
  const pay = shopOn('print') ? safeUrl(P.payLink) : '', unit = shopItem('print').price, total = unit && shopOpen() ? shopNis(unit * (+r.copies || 1)) : '';
  if (r.done) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1>ההזמנה נקלטה</h1>
    <div class="summary"><div><span>שם</span><span>${esc(r.name)}</span></div><div><span>כתובת למשלוח</span><span>${esc(r.addr)}</span></div><div><span>עותקים</span><span>${r.copies}</span></div>${total ? `<div><span>סך הכל לתשלום</span><span>${total}</span></div>` : ''}</div>
    ${P.shipMsg ? `<div class="note ok">${ic('truck')}<div><b>מתי האלפון יישלח?</b><br>${esc(P.shipMsg)}</div></div>` : ''}
    ${pay ? `<p class="muted" style="margin:0">התשלום מתבצע בדף מאובטח. ההזמנה תטופל אחרי שהתשלום יתקבל.</p>` : `<p class="muted" style="margin:0">ניצור איתכם קשר לגבי התשלום.</p>`}
    <div class="actions"><a class="btn" href="#home">לעמוד הבית</a>${pay ? `<a class="btn primary" href="${esc(pay)}" target="_blank" rel="noopener">${ic('lock')}מעבר לתשלום מאובטח</a>` : ''}</div></div></div>`;
  return `<div class="wrap page"><div class="flow"><section class="card" aria-label="הזמנת אלפון מודפס"><div><h1>הזמנת אלפון מודפס</h1><p class="muted" style="margin:4px 0 0">עותק מודפס של האלפון, עד הבית.${total ? ` ${shopNis(unit)} לעותק, כולל משלוח.` : ''}</p></div>
    <div class="two"><div class="f"><label for="q-name">שם המזמין</label><input id="q-name" data-qbind="name" maxlength="60" value="${esc(r.name)}" aria-describedby="q-name-e" ${e.name ? 'aria-invalid="true"' : ''}>${err(e.name, 'q-name-e')}</div><div class="f"><label for="q-phone">טלפון</label><input id="q-phone" data-qbind="phone" inputmode="tel" maxlength="20" value="${esc(r.phone)}" aria-describedby="q-phone-e" ${e.phone ? 'aria-invalid="true"' : ''}>${err(e.phone, 'q-phone-e')}</div></div>
    <div class="two"><div class="f"><label for="q-addr">כתובת למשלוח</label><input id="q-addr" data-qbind="addr" maxlength="120" value="${esc(r.addr)}" aria-describedby="q-addr-e" ${e.addr ? 'aria-invalid="true"' : ''}>${err(e.addr, 'q-addr-e')}</div><div class="f"><label for="q-copies">מספר עותקים</label><select id="q-copies" data-qbind="copies">${[1, 2, 3, 4, 5].map(n => `<option ${+r.copies === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
    <div class="explain">${P.shipMsg ? esc(P.shipMsg) + ' ' : ''}האלפון מיועד לשימוש אישי בלבד.</div>
    ${pay ? `<div class="f"><label for="q-email">מייל לאישור העסקה</label><input id="q-email" data-qbind="email" type="email" dir="ltr" maxlength="120" value="${esc(r.email)}" aria-describedby="q-email-e" ${e.email ? 'aria-invalid="true"' : ''}>${err(e.email, 'q-email-e')}</div>
    <div class="summary"><div><span>סך הכל לתשלום</span><span id="q-total">${total}</span></div></div>
    <div class="f"><label class="check"><input type="checkbox" id="q-agree" ${r.agree ? 'checked' : ''} ${e.agree ? 'aria-invalid="true" aria-describedby="q-agree-e"' : ''}><span>קראתי ואני מאשר/ת את <a href="#terms" target="_blank">תנאי הרכישה והביטול</a> ואת <a href="#privacy" target="_blank">מדיניות הפרטיות</a></span></label>${err(e.agree, 'q-agree-e')}</div>` : ''}
    <div class="actions"><a class="btn" href="#home">ביטול</a><button type="button" class="btn primary" data-act="preq-next" ${r.busy ? 'disabled' : ''}>${r.busy ? 'שולח…' : 'שליחת ההזמנה'}</button></div></section>
    <aside class="pv-col"><span class="cap">מה מקבלים</span><div class="card" style="gap:8px"><span>${ic('book', 'style="vertical-align:-4px"')} כל המשפחות שהסכימו להדפסה</span><span>${ic('store', 'style="vertical-align:-4px"')} מדריך עסקים ובעלי מקצוע</span><span>${ic('truck', 'style="vertical-align:-4px"')} משלוח עד הבית ברכסים</span></div></aside></div></div>`;
}

/* ---------- עסקים ---------- */
function vBusinesses() {
  // לבעלי מקצוע יש עמוד משלהם. רק כשהוא מוסתר הם מוצגים כאן
  const split = modOn('pros'); if (split && S.cat === 'pro') S.cat = 'all';
  const all = S.biz.filter(b => !split || b.cat !== 'pro'), nq = norm(S.bq), list = all.filter(b => (S.cat === 'all' || b.cat === S.cat) && matchBiz(b, nq));
  return `${pageBanner('עסקים ברכסים', split ? 'חנויות ושירותים, קרוב לבית.' : 'כל העסקים ובעלי המקצוע, קרוב לבית.', ART_SHOPS)}<div class="wrap">
  <div class="search" style="max-width:760px"><label class="sr" for="bq">חיפוש עסק</label>${ic('search')}<input id="bq" type="search" placeholder="חפש עסק, תחום או שם…" value="${esc(S.bq)}" autocomplete="off"></div>
  <div class="cats" role="group" aria-label="תחומים">${CATS.filter(c => !split || c[0] !== 'pro').map(([k, l, i]) => `<button type="button" class="cat" data-cat="${k}" ${tint(k)} aria-pressed="${S.cat === k}">${ic(i)}${l}</button>`).join('')}</div>
  <section class="section" aria-label="עסקים"><div class="section-head"><h2>${S.cat === 'all' ? 'כל העסקים' : esc(catName(S.cat))}</h2><span class="count" aria-live="polite">${list.length} עסקים</span></div>
  ${list.length ? `<div class="bgrid">${list.map(b => bizCard(b, S.bq)).join('')}</div>` : `<div class="empty">${ic('store')}<b>${all.length ? 'אין עדיין עסקים בתחום הזה' : 'עוד אין עסקים באלפון'}</b><span class="muted">${all.length ? 'אפשר לחפש בכל התחומים.' : 'יש לכם עסק? אפשר להיות הראשונים.'}</span>${all.length ? '<button type="button" class="btn" data-cat="all">כל התחומים</button>' : '<a class="btn primary" href="#business">לרישום עסק</a>'}</div>`}</section>
  <div class="cta"><div><h3>יש לכם עסק?</h3><p class="muted" style="margin:4px 0 0">העסק שלכם, קרוב יותר לתושבי רכסים.</p></div><a class="btn primary" href="#business">לרישום עסק</a></div>
  <p class="muted" style="margin:16px 0 0">מחפשים חשמלאי, אינסטלטור או טכנאי? <a href="#pros">לבעלי המקצוע</a>. בעלי מקצוע מצטרפים <a href="#add-pro">כאן, בחינם</a>.</p></div>`;
}
function vBizAs(pro) {
  if (S.biz2.pro !== pro) { if (S.biz2.logoUrl) URL.revokeObjectURL(S.biz2.logoUrl); S.biz2 = Object.assign(EMPTY_BIZ(), { pro, cat: pro ? 'pro' : '' }); }
  return vBusiness();
}
const freePro = b => b.cat === 'pro' && b.plan !== 'promoted';
function vBusiness() {
  const b = S.biz2, e = b.errors, ST = S.settings, pro = b.pro, gratis = freePro(b);
  if (b.done && gratis) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1 style="font-size:24px">הבקשה נשלחה</h1><div class="note wait">${ic('clock')}<div><b>הכרטיס ממתין לאישור מנהל.</b><br>הרישום בחינם, ואין צורך לשלם. אחרי האישור תופיעו בעמוד בעלי המקצוע.</div></div><div class="actions"><a class="btn" href="#pros">לבעלי מקצוע</a></div></div></div>`;
  const pk = b.plan === 'promoted' ? 'promo' : 'biz', cp = shopCoupon(b, pk), free = cp && b.ordered && !cp.amount, hyp = shopHyp() && b.orderId, pay = !b.ordered || free ? '' : hyp ? 'hyp' : cp ? cp.link : shopOn(pk) ? shopItem(pk).link : '';
  if (b.done) return `<div class="wrap page" style="max-width:720px"><div class="card"><h1 style="font-size:24px">הבקשה נשלחה</h1><div class="note wait">${ic('clock')}<div><b>${pro ? 'הכרטיס' : 'העסק'} ממתין לאישור מנהל.</b><br>${free ? 'הקופון כיסה את כל המחיר, ואין צורך לשלם. מנהל האלפון יבדוק ויאשר.' : pay ? (pro ? 'כדי לקבל נראות מוגברת, צריך להשלים' : 'כדי שהעסק יעלה לאוויר, צריך להשלים') + ' את התשלום בדף המאובטח. סכום לתשלום: ' + shopNis(cp ? cp.amount : shopItem(pk).price) + '. אחרי התשלום מנהל יבדוק ויאשר.' : 'מנהל האלפון ייצור איתכם קשר לגבי התשלום והאישור.' + (cp && b.ordered ? ' ההנחה נרשמה, והסכום לתשלום הוא ' + shopNis(cp.amount) + '.' : cp ? ' הקופון לא נקלט. כדאי להזכיר אותו למנהל לפני התשלום.' : '')}</div></div><div class="actions"><a class="btn" href="${pro ? '#pros' : '#businesses'}">${pro ? 'לבעלי מקצוע' : 'לעסקים'}</a>${pay === 'hyp' ? `<button type="button" class="btn primary" data-sh-act="pay" data-id="${esc(b.orderId)}">${ic('lock')}מעבר לתשלום מאובטח</button>` : pay ? `<a class="btn primary" href="${esc(pay)}" target="_blank" rel="noopener">${ic('lock')}מעבר לתשלום מאובטח</a>` : ''}</div></div></div>`;
  const plans = `<div class="plans" role="radiogroup" aria-label="מסלול">
    <label class="plan"><span class="tier">${pro ? 'לכל בעל מקצוע' : 'עסק בסיסי'}</span><span style="display:flex;gap:8px;align-items:center"><input type="radio" name="plan" value="basic" ${b.plan === 'basic' ? 'checked' : ''}><b style="font-size:18px">כרטיס רגיל</b></span><span>${pro ? 'שם, מקצוע, אזור שירות, תיאור וטלפון.' : 'שם העסק, תחום, תיאור, טלפון וכתובת.'}</span><span class="price">${pro ? '<b class="amt">בחינם</b>' : shopPrice('biz')}</span></label>
    <label class="plan"><span class="tier">${pro ? 'למי שרוצה לבלוט' : 'עסק מקודם'}</span><span style="display:flex;gap:8px;align-items:center"><input type="radio" name="plan" value="promoted" ${b.plan === 'promoted' ? 'checked' : ''}><b style="font-size:18px">נראות מוגברת</b></span><span>כרטיס מודגש, לוגו ומיקומים ממומנים.</span><span class="price">${shopPrice('promo')}</span></label></div>`;
  if (b.step === -1 && pro) return `<div class="wrap page"><div class="intro" style="align-items:start"><div><h1>בעלי מקצוע? הצטרפו לאלפון בחינם</h1><p class="lead">תושבי רכסים ימצאו אתכם לפי המקצוע ויחייגו אליכם בלחיצה. הכרטיס עולה אחרי אישור מנהל. פתוח גם למי שמגיע מחוץ לרכסים.</p>
    <ul class="benefits"><li>${ic('wrench')}<span>הופעה בעמוד בעלי המקצוע ובחיפוש</span></li><li>${ic('phone')}<span>כרטיס עם חיוג בלחיצה</span></li><li>${ic('check')}<span>בלי תשלום ובלי כרטיס אשראי</span></li></ul><p class="muted">יש לכם חנות או עסק? <a href="#business">לרישום עסק</a></p></div>
    <div style="display:grid;gap:16px">${plans}<button type="button" class="btn primary" data-act="biz-start">המשך לפרטים</button></div></div></div>`;
  if (b.step === -1) return `<div class="wrap page"><div class="intro" style="align-items:start"><div><h1>העסק שלכם, קרוב יותר לתושבי רכסים</h1><p class="lead">רישום בתשלום מאובטח. העסק עולה לאוויר אחרי אישור מנהל. פתוח גם לעסקים מחוץ לרכסים.</p>
    <ul class="benefits"><li>${ic('search')}<span>הופעה בחיפוש המקומי של האלפון</span></li><li>${ic('phone')}<span>כרטיס עסק עם פרטי התקשרות וחיוג בלחיצה</span></li><li>${ic('store')}<span>אפשרות למסלול מקודם עם נראות בולטת</span></li></ul><p class="muted">חשמלאי, אינסטלטור, טכנאי או נגר? <a href="#add-pro">בעלי מקצוע מצטרפים בחינם</a></p></div>
    <div style="display:grid;gap:16px">${plans}<button type="button" class="btn primary" data-act="biz-start">המשך לפרטי העסק</button></div></div></div>`;
  if (b.step === -2) return `<div class="wrap page"><h1 class="sr">${pro ? 'הצטרפות בעל מקצוע' : 'רישום עסק באלפון'}</h1><div style="display:grid;gap:16px;max-width:560px">${loginBox('כניסה', pro ? 'כדי שנדע מי ביקש להצטרף.' : 'כדי שתוכלו לעדכן את פרטי העסק בהמשך.')}<div><button type="button" class="btn ghost" data-act="biz-back">חזרה</button></div></div></div>`;
  const titles = [pro ? 'מי אתם' : 'פרטי העסק', 'יצירת קשר', 'סיכום ושליחה'];
  const prog = `<div class="progress"><span class="lbl">שלב ${b.step + 1} מתוך 3 · ${titles[b.step]}</span><div class="bar" role="progressbar" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${b.step + 1}" aria-label="התקדמות"><i style="width:${(b.step + 1) * 33.4}%"></i></div></div>`;
  let body = '';
  if (b.step === 0) body = `<div class="two"><div class="f"><label for="b-name">${pro ? 'שם שיוצג באלפון' : 'שם העסק'}</label><input id="b-name" data-bbind="name" maxlength="60" value="${esc(b.name)}" aria-describedby="b-name-h b-name-e" ${e.name ? 'aria-invalid="true"' : ''}>${pro ? '<span class="hint" id="b-name-h">שם מלא או שם העסק. למשל: ישראל ישראלי, או חשמל ישראלי</span>' : ''}${err(e.name, 'b-name-e')}</div>${pro ? `<div class="f"><label for="b-trade">סוג המקצוע</label><input id="b-trade" data-bbind="trade" list="trade-list" maxlength="40" value="${esc(b.trade)}" aria-describedby="b-trade-h b-trade-e" ${e.trade ? 'aria-invalid="true"' : ''}><datalist id="trade-list">${TRADES.map(x => `<option value="${esc(x)}">`).join('')}</datalist><span class="hint" id="b-trade-h">בוחרים מהרשימה או מקלידים</span>${err(e.trade, 'b-trade-e')}</div>` : `<div class="f"><label for="b-cat">תחום</label><select id="b-cat" data-bbind="cat" aria-describedby="b-cat-e" ${e.cat ? 'aria-invalid="true"' : ''}><option value="">בוחרים תחום</option>${CATS.filter(c => c[0] !== 'all' && c[0] !== 'pro').map(([k, l]) => `<option value="${k}" ${b.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${err(e.cat, 'b-cat-e')}</div>`}</div>
    <div class="f"><label for="b-desc">תיאור קצר</label><input id="b-desc" data-bbind="desc" maxlength="80" value="${esc(b.desc)}" aria-describedby="b-desc-h"><span class="hint" id="b-desc-h">עד 80 תווים. למשל: תיקונים והתקנות, זמינות בערבים</span></div>
    ${pro ? `<div class="f"><label for="b-area">אזור שירות <span class="hint">(לא חובה)</span></label><input id="b-area" data-bbind="area" maxlength="60" value="${esc(b.area)}" placeholder="למשל: רכסים והקריות"></div>
    <label class="check"><input type="checkbox" id="b-emergency" ${b.emergency ? 'checked' : ''}><span><b>זמין לשירות חירום</b><br><span class="small muted">סמנו רק אם אתם באמת זמינים לקריאות דחופות.</span></span></label>` : ''}
    ${b.plan === 'promoted' ? `<div class="f"><label for="b-logo">לוגו <span class="hint">(לא חובה)</span></label><input id="b-logo" type="file" accept="image/jpeg,image/png,image/webp" style="padding-top:12px" aria-describedby="b-logo-h b-logo-e"><span class="hint" id="b-logo-h">${b.logo ? 'נבחר: ' + esc(b.logo.name) : 'JPG, PNG או WebP, עד 500KB. ריבועי, לפחות 200×200.'}</span>${err(e.logo, 'b-logo-e')}</div>` : ''}
    <div class="actions"><button type="button" class="btn" data-act="biz-back">חזרה</button><button type="button" class="btn primary" data-act="biz-next0">המשך</button></div>`;
  const pName = (k, l) => `<div class="f"><label for="b-${k}">${l} <span class="hint">(לא חובה)</span></label><input id="b-${k}" data-bbind="${k}" maxlength="40" value="${esc(b[k])}" placeholder="למשל: משה"></div>`;
  if (b.step === 1) body = `${pro ? '<p class="muted" style="margin:0">יש שני אנשים באותו עסק, למשל בני זוג? כותבים ליד כל טלפון את השם של מי שעונה בו.</p>' : ''}<div class="two"><div class="f"><label for="b-phone">טלפון</label><input id="b-phone" data-bbind="phone" inputmode="tel" maxlength="20" value="${esc(b.phone)}" aria-describedby="b-phone-e" ${e.phone ? 'aria-invalid="true"' : ''}>${err(e.phone, 'b-phone-e')}</div>${pro ? pName('phoneName', 'מי עונה בטלפון הזה') : ''}${pro ? `<div class="f"><label for="b-phone2">טלפון נוסף <span class="hint">(לא חובה)</span></label><input id="b-phone2" data-bbind="phone2" inputmode="tel" maxlength="20" value="${esc(b.phone2)}" aria-describedby="b-phone2-e" ${e.phone2 ? 'aria-invalid="true"' : ''}>${err(e.phone2, 'b-phone2-e')}</div>${pName('phone2Name', 'מי עונה בטלפון הנוסף')}` : ''}<div class="f"><label for="b-addr">כתובת</label><input id="b-addr" data-bbind="addr" maxlength="80" value="${esc(b.addr)}" aria-describedby="b-addr-h"><span class="hint" id="b-addr-h">אפשר להשאיר ריק אם השירות עד הבית</span></div></div>
    <div class="f"><label for="b-web">${pro ? 'אתר אינטרנט' : 'אתר העסק'} <span class="hint">(לא חובה)</span></label><input id="b-web" data-bbind="web" type="url" dir="ltr" inputmode="url" maxlength="200" placeholder="https://" value="${esc(b.web)}" aria-describedby="b-web-e" ${e.web ? 'aria-invalid="true"' : ''}>${err(e.web, 'b-web-e')}</div>
    <div class="actions"><button type="button" class="btn" data-bgo="0">חזרה</button><button type="button" class="btn primary" data-act="biz-next1">המשך</button></div>`;
  if (b.step === 2) body = `<div class="summary"><div><span>מסלול</span><span>${b.plan === 'promoted' ? (pro ? 'נראות מוגברת' : 'עסק מקודם') : pro ? 'כרטיס רגיל' : 'עסק בסיסי'}</span></div><div><span>כלול</span><span>${b.plan === 'promoted' ? 'כרטיס מודגש, לוגו, מיקומים ממומנים' : pro ? 'כרטיס בחיפוש ובעמוד בעלי המקצוע' : 'כרטיס בחיפוש ובמדור העסקים'}</span></div><div><span>סך הכל לתשלום</span><span>${gratis ? '<b class="amt">בחינם</b>' : cp ? cp.html : shopPrice(pk)}</span></div></div>${gratis ? '' : shopCouponBox(b, pk)}
    <div class="f"><label class="check"><input type="checkbox" id="b-agree" ${b.agree ? 'checked' : ''} aria-describedby="b-agree-e"><span><b>קראתי והבנתי את <a href="#privacy" target="_blank">מדיניות הפרטיות</a> ואת ${shopOpen() && !gratis ? '<a href="#terms" target="_blank">תנאי הרכישה והביטול</a>' : 'תנאי הפרסום'}</b></span></label>${err(e.agree, 'b-agree-e')}</div>
    <div class="actions"><button type="button" class="btn" data-bgo="1">חזרה</button><button type="button" class="btn primary" data-act="to-pay" ${b.busy ? 'disabled' : ''}>${b.busy ? 'שולח…' : 'שליחה לאישור'}</button></div>`;
  return `<div class="wrap page"><h1 class="sr">${pro ? 'הצטרפות בעל מקצוע' : 'רישום עסק באלפון'}</h1><div class="flow"><section class="card" aria-label="${pro ? 'הצטרפות בעל מקצוע' : 'רישום עסק'}">${prog}<h2>${titles[b.step]}</h2>${body}</section><aside class="pv-col" aria-label="תצוגה מקדימה"><span class="cap">${pro ? 'כך תופיעו באלפון' : 'כך ייראה העסק באלפון'}</span><div id="bpv"></div></aside></div></div>`;
}
function renderBpv() {
  const el = document.getElementById('bpv'); if (!el) return; const b = S.biz2;
  el.innerHTML = bizCard({ name: b.name || (b.pro ? 'השם שלכם' : 'שם העסק'), cat: b.cat || 'other', role: '', trade: b.cat === 'pro' ? b.trade : '', area: b.cat === 'pro' ? b.area : '', emergency: b.cat === 'pro' && b.emergency, descr: b.desc || (b.pro ? 'תיאור קצר של השירות' : 'תיאור קצר של העסק'), address: b.addr, phone: b.phone || '050-0000000', phone2: b.pro && dig(b.phone2).length >= 9 ? b.phone2 : '', phone_name: b.pro ? b.phoneName.trim() : '', phone2_name: b.pro ? b.phone2Name.trim() : '', web: safeUrl(b.web), sponsored: b.plan === 'promoted', logo_url: b.logoUrl || '' });
}
async function submitBiz() {
  const b = S.biz2; if (b.busy) return;
  if (!b.agree) { b.errors = { agree: 'צריך לסמן "קראתי והבנתי" לפני השליחה' }; render(); document.getElementById('b-agree').focus(); return; }
  b.busy = true; render();
  try {
    const pro = b.cat === 'pro';
    const saved = await api.submitBusiness({ name: b.name.trim(), cat: b.cat, role: '', descr: b.desc.trim(), address: b.addr.trim(), phone: b.phone.trim(), web: b.web.trim(), plan: b.plan, trade: pro ? b.trade.trim() : '', area: pro ? b.area.trim() : '', emergency: pro && b.emergency, ...(pro && b.phone2.trim() ? { phone2: b.phone2.trim(), phone2_name: b.phone2Name.trim() } : {}), ...(pro && b.phoneName.trim() ? { phone_name: b.phoneName.trim() } : {}) }, b.plan === 'promoted' ? b.logo : null);
    const kind = b.plan === 'promoted' ? 'promo' : 'biz';
    // העסק כבר נשמר. אם רישום הרכישה נכשל, המנהל ייצור קשר ולא מוצג קישור לתשלום
    // הרכישה נרשמת גם כשעוד אין קישור לתשלום, כדי שהמנהל יראה את הסכום אחרי ההנחה
    const cp = shopCoupon(b, kind);
    if (!freePro(b) && shopOpen() && shopItem(kind).price) { try { const od = await api.shopOrder({ kind, name: b.name.trim(), phone: b.phone.trim(), ref: saved.id, terms_version: SHOP_TERMS, ...(cp ? { coupon: cp.code } : {}) }); b.ordered = true; b.orderId = od && od.id; } catch (e) { } }
    b.done = true;
  } catch (e) { fail(e); }
  b.busy = false; render(true);
}

/* ---------- מדיניות פרטיות ---------- */
// הנוסח לפי "מדיניות פרטיות.docx", עם התיקונים שאבי אישר ב-23.12.2026
const POLICY_VERSION = '2027-01-01';
const POLICY_MAIL = 'alfon.rechasim@gmail.com';
function policyHtml() {
  const mail = esc(S.settings.contactEmail || POLICY_MAIL);
  return `<b>איך אנחנו מטפלים בפרטים שלכם?</b>
    <p>בעת השארת פרטים ומילוי הטופס באתר ("אלפון"), אתם מצהירים ומסכימים כי הפרטים שמסרתם נמסרים מרצונכם החופשי, והם ישמשו את אלפון ויישמרו כחלק ממאגר הפניות והאלפון. אלפון רשאי לעשות בפרטים שימוש מסחרי, עסקי ושיווקי סביר וישיר, לרבות חזרה אליכם, טיפול בפנייתכם, מתן שירות, ועדכונים והצעות רלוונטיות מטעם אלפון, בכפוף להוראות כל דין.</p>
    <p>הצעות מסחריות יישלחו רק למי שאישר זאת בתיבת סימון נפרדת, ואפשר לבטל בכל רגע ב"אזור שלי". הפרטים לא נמסרים לעסקים שמפרסמים באתר. על מי שנרשם לפני 23.12.2026 השימוש המסחרי לא יחול בלי הסכמה נוספת שלו.</p>
    <b>אופן העברת המידע ושמירתו</b><ul>
    <li>הפרטים נשמרים במסד נתונים מאובטח של Supabase, ומוצגים באלפון לפי מה שבחרתם. המייל שאיתו נכנסתם לאתר גלוי למנהלי האלפון בלבד.</li>
    <li>המידע מעובד אצל ספקי התשתית החיצוניים בהתאם למדיניות הפרטיות והאבטחה שלהם: Supabase (שמירת הנתונים), Cloudflare (אימות "אני לא רובוט"), Resend (שליחת המיילים מהאלפון), גוגל (למי שמתחבר דרכה) ויופיי (תשלומים). פרטי אשראי לא נשמרים אצלנו.</li>
    <li><b>האלפון המודפס:</b> הפרטים יופיעו באלפון המודפס רק אם בחרתם בכך. אפשר לבחור אם יודפסו גם מספרי הטלפון. את הבחירה אפשר לשנות בכל עת ב"אזור שלי", והשינוי יחול על ההדפסות הבאות. עותקים שכבר נשלחו לדפוס או חולקו אינם ניתנים לשינוי.</li></ul>
    <b>מידע טכני, ספאם ואחריות</b>
    <p>האתר אינו מפעיל כלי מדידה או אנליטיקה ואינו שומר את פרטי הטופס באחסון הדפדפן המקומי (Local Storage). חיפושים אחרונים ומועדפים נשמרים בדפדפן שלכם. ספקי השירות החיצוניים מעבדים מידע טכני (כגון כתובת IP ונתוני דפדפן) לצורך תפעול טכני וסינון ספאם. מומלץ לעיין במדיניות הפרטיות של ספקים אלו לפני שליחת הטופס.</p>
    <p>השימוש באתר ומסירת הפרטים נעשים באחריות המשתמש בלבד. אלפון אינו אחראי לנזקים, תקלות טכניות, שיבושים או דליפת מידע הנובעים מתפקודם של ספקי השירות החיצוניים, רשתות תקשורת או גורמי צד שלישי שאינם בשליטתו הישירה. <strong>אין למסור דרך הטופס מידע רגיש, סודי או פיננסי.</strong></p>
    <b>שימוש בפרטים שבאלפון</b>
    <p>הפרטים שבאלפון מיועדים ליצירת קשר אישי וקהילתי בין תושבי רכסים. אין להעתיק אותם באופן מרוכז, להעביר אותם לאחרים כרשימה, לבנות מהם מאגר או להשתמש בהם לפרסום, לשיווק או למסחר. האיסור חל על המשתמשים באתר ובאלפון המודפס. אלפון עצמו פועל לפי האמור במדיניות זו.</p>
    <p>כדי למנוע העתקה של האלפון, אנחנו שומרים עד יומיים אילו משפחות הוצגו לכל משתמש. המידע משמש רק לחישוב המכסה היומית. אם משתמש הגיע למכסה, נשמר רישום על כך עד 30 יום.</p>
    <p><b>חיפוש במייל:</b> כשהשירות פעיל, תושב רשום ומאושר יכול לשלוח שם משפחה במייל לכתובת האלפון, ולקבל בתשובה את הפרטים שהמשפחה פתחה לתושבים רשומים. המיילים עוברים דרך גוגל, ונשמרים בתיבת המייל של האלפון עד שהם נמחקים ממנה. במסד הנתונים נשמר עד יומיים רישום טכני של הפניות, בלי השם שחיפשו.</p>
    ${shopPolicy()}
    <b>זכויותיך ובקשות הסרה או מחיקה</b>
    <p>אפשר לעיין בפרטים, לעדכן אותם ולבקש למחוק אותם בכל עת ב"אזור שלי". מרגע הבקשה הפרטים שביקשתם למחוק לא מוצגים באלפון. הם נמחקים אחרי אישור מנהל, ואז נשלח אליכם מייל. האתר סופר כמה כניסות וחיפושים היו בכל יום, בלי לשמור מי נכנס ומה חיפש. לבירור לגבי המידע שנמסר, לבקשת עדכון, להסרה מרשימת התפוצה או למחיקה מהאלפון, ניתן לפנות אלינו בכל עת בדוא"ל: <a href="mailto:${mail}"><bdi dir="ltr">${mail}</bdi></a></p>
    <p class="small muted">עודכן ב-1.1.2027</p>`;
}
function vPrivacy() { return `<div class="wrap page" style="max-width:760px"><div class="page-head"><h1>מדיניות הפרטיות</h1></div><div class="card policy">${policyHtml()}</div></div>`; }

/* ================= ניהול ================= */
const A = () => S.admin;
async function adminEnter() {
  const a = A(); a.stage = 'loading'; render();
  try {
    const s = await api.adminState();
    Object.assign(a, { stage: s.stage, email: s.email || '', factorId: s.factorId || '', err: '' });
    if (s.stage === 'enroll') a.enroll = await api.mfaEnroll();
    if (s.stage === 'ready') await adminReload();
  } catch (e) { a.stage = 'error'; a.err = api.friendly(e); }
  render(true);
}
async function adminReload() {
  try {
    const d = await api.adminLoad();
    // שלב 2: גמ"חים, בתי כנסת ומספרים חשובים. אם אחת הרשימות לא נטענת, השאר ממשיכות לעבוד
    const [g, s, n, r, q, m, so, cr, cu, sti, smg, tib, tml, om] = await Promise.allSettled([api.adminList('gmachim'), api.adminList('synagogues'), api.adminList('important_numbers', 'sort'), api.adminList('reports'), api.adminList('family_requests'), api.familyEmails(), api.adminList('shop_orders'), api.adminList('cancel_requests'), api.adminList('coupons'), api.adminList('shul_times'), api.adminList('site_messages'), api.timesInbox(), api.timesMail(), api.ownerEmails()]);
    d.shopOrders = so.status === 'fulfilled' ? so.value : []; d.cancels = cr.status === 'fulfilled' ? cr.value : []; d.coupons = cu.status === 'fulfilled' ? cu.value : null;
    d.shulTimes = sti.status === 'fulfilled' ? sti.value : []; d.messages = smg.status === 'fulfilled' ? smg.value : []; d.timesInbox = tib.status === 'fulfilled' ? tib.value : []; d.timesMail = tml.status === 'fulfilled' ? tml.value : null;
    d.gmachim = g.status === 'fulfilled' ? g.value : []; d.synagogues = s.status === 'fulfilled' ? s.value : []; d.numbers = n.status === 'fulfilled' ? n.value : []; d.reports = r.status === 'fulfilled' ? r.value : []; d.famreqs = q.status === 'fulfilled' ? q.value : null; d.emails = m.status === 'fulfilled' ? (m.value || {}) : null; d.omails = om.status === 'fulfilled' ? (om.value || {}) : null;
    A().data = d;
    if (!A().setForm) A().setForm = JSON.parse(JSON.stringify(Object.assign({}, DEF_SETTINGS, S.settings)));
  }
  catch (e) { fail(e); }
}
async function adminDo(fn, okMsg) {
  const a = A(); if (a.busy) return; a.busy = true;
  try { await fn(); await adminReload(); if (okMsg) toast(okMsg); }
  catch (e) { fail(e); }
  a.busy = false; a.confirm = ''; render();
}
function vAdmin() {
  const a = A();
  const head = sub => `<div class="page-head"><span class="small muted">${ic('shield', 'style="width:16px;height:16px;vertical-align:-3px"')} מנהלים מורשים בלבד · אימות דו-שלבי · כל פעולה נרשמת ביומן</span><h1>לוח ניהול</h1>${sub ? `<p class="muted" style="margin:0">${sub}</p>` : ''}</div>`;
  if (a.stage === 'loading') return `<div class="wrap page">${head()}<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div></div>`;
  if (a.stage === 'error') return `<div class="wrap page">${head()}<div class="empty">${ic('alert')}<b>${esc(a.err)}</b><button type="button" class="btn" data-act="adm-retry">ניסיון נוסף</button></div></div>`;
  if (a.stage === 'login') return `<div class="wrap page">${head()}${loginBox('כניסת מנהלים', 'עם המייל שהוגדר כמנהל.')}</div>`;
  if (a.stage === 'denied') return `<div class="wrap page" style="max-width:720px">${head()}<div class="card"><div class="note wait">${ic('lock')}<div><b>אין לחשבון הזה הרשאת ניהול.</b><br>מחוברים בתור <bdi>${esc(a.email)}</bdi>. מנהל קיים יכול להוסיף אתכם מהלשונית "הגדרות".</div></div><div><button type="button" class="btn" data-act="logout">יציאה מהחשבון</button></div></div></div>`;
  if (a.stage === 'enroll' || a.stage === 'verify') {
    const en = a.enroll;
    return `<div class="wrap page" style="max-width:640px">${head()}<section class="card"><h2>${a.stage === 'enroll' ? 'הפעלת אימות דו-שלבי' : 'אימות דו-שלבי'}</h2>
      ${a.stage === 'enroll' ? `<p style="margin:0">פעם אחת בלבד: מתקינים בטלפון אפליקציית קודים (למשל "המאמת" של גוגל או של מיקרוסופט), סורקים את הקוד, ומקלידים את 6 הספרות שמופיעות בה.</p>${en && en.qr ? `<div class="qr"><img src="${esc(en.qr)}" alt="קוד לסריקה באפליקציית האימות" width="200" height="200"></div><details><summary>אי אפשר לסרוק?</summary><p class="small">מקלידים באפליקציה את המפתח: <code dir="ltr">${esc(en.secret)}</code></p></details>` : ''}`
        : `<p style="margin:0">פותחים את אפליקציית האימות בטלפון, ומקלידים את 6 הספרות של "אלפון רכסים".</p>`}
      <div class="f"><label for="mfa-code">קוד מאפליקציית האימות</label><input id="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" value="${esc(a.code)}" ${a.err ? 'aria-invalid="true" aria-describedby="mfa-e"' : ''}>${err(a.err, 'mfa-e')}</div>
      <div class="actions"><button type="button" class="btn" data-act="logout">יציאה</button><button type="button" class="btn primary" data-act="mfa-verify" ${a.busy ? 'disabled' : ''}>${a.busy ? 'בודק…' : 'אימות וכניסה'}</button></div></section></div>`;
  }
  const d = a.data || { families: [], businesses: [], orders: [], ads: [], hero: [], subs: [], log: [], admins: [], gmachim: [], synagogues: [], numbers: [] };
  const pendF = d.families.filter(f => f.status === 'pending' && !f.del_at), pendB = d.businesses.filter(b => b.status === 'pending');
  const newOrders = d.orders.filter(o => o.status === 'new').length;
  const X = window.ADM_X || { tabs: () => [], bodies: {}, pending: () => 0 };
  const pendX = X.pending(d) + delReqs(d).length;
  const tabs = [['requests', 'בקשות' + (pendF.length + pendB.length + pendX ? ` (${pendF.length + pendB.length + pendX})` : '')], ['families', 'משפחות'], ['businesses', 'עסקים'], ...X.tabs(d), ['orders', 'אלפון מודפס'], ['ads', 'פרסום ותמונות'], ['settings', 'הגדרות'], ['log', 'יומן']];
  const kpis = `<div class="kpis"><div class="kpi"><div class="v">${d.families.filter(f => f.status === 'approved').length}</div><div class="k">משפחות באלפון</div></div><div class="kpi"><div class="v">${d.businesses.filter(b => b.status === 'approved').length}</div><div class="k">עסקים פעילים</div></div><div class="kpi ${pendF.length + pendB.length + pendX ? 'attn' : ''}"><div class="v">${pendF.length + pendB.length + pendX}</div><div class="k">ממתינים לאישור</div></div><div class="kpi ${newOrders ? 'attn' : ''}"><div class="v">${newOrders}</div><div class="k">הזמנות חדשות</div></div></div>`;
  const body = Object.assign({ requests: admRequests, families: admFamilies, businesses: admBusinesses, orders: admOrders, ads: admAds, settings: admSettings, log: admLog }, X.bodies)[a.tab](d, pendF, pendB);
  return `<div class="wrap page">${head(`מחוברים בתור <bdi>${esc(a.email)}</bdi>${api.live ? '' : ' · מצב דמו'}`)}${kpis}
    <div class="tabs" role="tablist" aria-label="אזורי ניהול">${tabs.map(([k, l]) => `<button type="button" role="tab" data-atab="${k}" aria-selected="${a.tab === k}">${l}</button>`).join('')}</div>
    <div class="adm-body">${body}</div>
    <p class="small muted" style="margin-top:24px"><button type="button" class="btn ghost sm" data-act="adm-refresh">${ic('clock')}רענון נתונים</button> <button type="button" class="btn ghost sm" data-act="logout">יציאה</button></p></div>`;
}
const stChip = s => ({ pending: `<span class="status wait">${ic('clock')}ממתין</span>`, approved: `<span class="status ok">${ic('check')}מאושר</span>`, rejected: `<span class="status bad">${ic('x')}נדחה</span>`, paused: `<span class="status wait">${ic('clock')}מושהה</span>`, new: `<span class="status wait">${ic('clock')}חדשה</span>`, paid: `<span class="status ok">${ic('check')}שולמה</span>`, sent: `<span class="status ok">${ic('truck')}נשלחה</span>`, cancelled: `<span class="status bad">${ic('x')}בוטלה</span>` }[s] || '');
const oddStreet = f => f.street && S.streets.src === 'official' && !S.streets.list.includes(f.street.trim()) ? `<div class="small">${ic('alert', 'style="width:14px;height:14px;vertical-align:-2px"')} הרחוב לא מופיע ברשימה. כדאי לבדוק את הכתיב לפני האישור.</div>` : '';
const famLine = f => [`${f.street} ${f.house_num}`.trim(), f.m1 || f.home].filter(Boolean).map(esc).join(' · ');
const delBtn = (key, label = 'מחיקה') => A().confirm === key ? `<button type="button" class="btn danger sm" data-del="${esc(key)}">לחצו שוב למחיקה</button>` : `<button type="button" class="btn sm" data-askdel="${esc(key)}">${label}</button>`;
const delReqs = d => d.families.filter(f => f.del_at || (f.del_fields || []).length);
const delCard = (d, f) => {
  const all = !!f.del_at, key = 'fdel:' + f.id, nums = PHONES.filter(([k]) => delP(f, k));
  return `<div class="req"><div class="hd"><b>משפחת ${esc(f.last_name)}, ${esc(f.first_name)}</b><span class="status bad">${ic('x')}${all ? 'בקשה למחיקת המשפחה' : 'בקשה למחיקת מספרים'}</span></div><div class="small muted">${famLine(f)} · ${esc(fmtTime(f.del_at || f.updated_at))}</div>${mailLine(d, f)}
    <div class="small">${all ? 'כל פרטי המשפחה יימחקו ואי אפשר יהיה לשחזר אותם.' : 'למחיקה: ' + nums.map(([k, l]) => `${l} <bdi dir="ltr">${esc(f[k])}</bdi>`).join(', ')} הפרטים כבר מוסתרים מהאלפון. אחרי האישור יישלח מייל למשפחה.</div>
    <div>${A().confirm === key ? `<button type="button" class="btn danger sm" data-fdel="${f.id}">לחצו שוב למחיקה</button>` : `<button type="button" class="btn primary sm" data-askdel="${key}">אישור המחיקה</button>`}</div></div>`;
};
function admRequests(d, pendF, pendB) {
  const extra = delReqs(d).map(f => delCard(d, f)).join('') + (window.ADM_X ? window.ADM_X.requests(d) : ''), top = window.ADM_X && window.ADM_X.requestsTop ? window.ADM_X.requestsTop(d) : '';
  if (!pendF.length && !pendB.length && !extra) return top && d.famreqs.some(r => r.status === 'pending') ? top : top + `<div class="empty">${ic('check')}<b>אין בקשות שממתינות</b><span class="muted">משפחות, עסקים, גמ"חים ובתי כנסת חדשים יופיעו כאן לאישור.</span></div>`;
  return top + `<div style="display:grid;gap:12px">${extra}${pendF.map(f => `<div class="req"><div class="hd"><b>משפחת ${esc(f.last_name)}, ${esc(f.first_name)}</b><span class="status wait">${ic('clock')}משפחה · ממתין</span></div><div class="small muted">${famLine(f)} · ${esc(fmtTime(f.updated_at || f.created_at))}</div>${oddStreet(f)}${mailLine(d, f)}<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-fstatus="approved" data-id="${f.id}">אישור</button><button type="button" class="btn sm" data-fstatus="rejected" data-id="${f.id}">דחייה</button><button type="button" class="btn ghost sm" data-fedit="${f.id}">צפייה ועריכה</button></div></div>`).join('')}
  ${pendB.map(b => `<div class="req"><div class="hd"><b>${esc(b.name)}</b><span class="status wait">${ic('clock')}${b.cat === 'pro' ? 'בעל מקצוע' : 'עסק'} · ${b.plan === 'promoted' ? 'מקודם' : b.cat === 'pro' ? 'חינם' : 'בסיסי'}</span></div><div class="small muted">${esc(b.cat === 'pro' && b.trade ? b.trade : catName(b.cat))} · ${b.phone_name ? esc(b.phone_name) + ' ' : ''}${esc(b.phone)}${b.phone2 ? ' · ' + (b.phone2_name ? esc(b.phone2_name) + ' ' : '') + esc(b.phone2) : ''}${b.address ? ' · ' + esc(b.address) : ''} · ${esc(fmtTime(b.created_at))}</div>${ownerLine(d, b)}<div class="small">${esc(b.descr)}</div><div class="small muted">${freePro(b) ? 'רישום חינם של בעל מקצוע. אם זה בעצם עסק, משנים את התחום בלשונית "עסקים".' : b.cat === 'pro' ? 'ביקשו נראות מוגברת. גם בלי תשלום אפשר לאשר, והכרטיס יוצג ככרטיס רגיל.' : 'לפני אישור, ודאו שהתשלום התקבל.'}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-bstatus="approved" data-id="${b.id}">אישור</button><button type="button" class="btn sm" data-bstatus="rejected" data-id="${b.id}">דחייה</button></div></div>`).join('')}</div>`;
}
// שלב 6: מייל הכניסה והסכמה לעדכונים. גלוי למנהלים בלבד
const famMail = (d, f) => (d.emails && d.emails[f.id]) || '';
// שלב 28: מי שלח את הבקשה, בעסקים, בעלי מקצוע, גמ"חים ובתי כנסת
function ownerLine(d, r) {
  const m = (d.omails && d.omails[r.id]) || '';
  return `<div class="small muted" style="overflow-wrap:anywhere">${m ? `מייל השולח: <a href="mailto:${esc(m)}"><bdi dir="ltr">${esc(m)}</bdi></a>` : !r.owner_id ? 'נוסף על ידי מנהל, אין מייל' : d.omails ? 'מייל השולח: אין' : 'מייל השולח: לא נטען'}</div>`;
}
function mailLine(d, f) {
  const m = famMail(d, f);
  const mail = m ? `מייל כניסה: <a href="mailto:${esc(m)}"><bdi dir="ltr">${esc(m)}</bdi></a>` : d.emails ? 'מייל כניסה: אין' : 'מייל כניסה: לא נטען';
  return `<div class="small muted" style="overflow-wrap:anywhere">${mail} · ${f.wants_updates ? '<b>מסכימים לקבל עדכונים</b>' : 'לא ביקשו עדכונים'} · ${f.wants_offers ? '<b>מסכימים להצעות מסחריות</b>' : 'בלי הצעות מסחריות'}</div>`;
}
// רק משפחות מאושרות שסימנו שהן רוצות עדכונים. בלי כפילויות
function updateMails(d, key = 'wants_updates') {
  const seen = new Set();
  d.families.forEach(f => { if (f.status !== 'approved' || !f[key]) return; const m = (famMail(d, f) || f.email || '').trim().toLowerCase(); if (m) seen.add(m); });
  return [...seen];
}
async function copyMails(key = 'wants_updates') {
  const offers = key === 'wants_offers';
  const d = A().data; if (!d.emails) { toast('המיילים לא נטענו. רעננו את הדף ונסו שוב'); return; }
  const list = updateMails(d, key); if (!list.length) { toast(offers ? 'אין עדיין משפחות שהסכימו להצעות מסחריות' : 'אין עדיין משפחות שביקשו עדכונים'); return; }
  try { await navigator.clipboard.writeText(list.join(', ')); } catch (e) { toast('לא הצלחנו להעתיק'); return; }
  toast(list.length === 1 ? 'מייל אחד הועתק. הדביקו בשדה "עותק מוסתר"' : `${list.length} מיילים הועתקו. הדביקו בשדה "עותק מוסתר"`);
  api.logAction(offers ? 'העתקת מיילים להצעות מסחריות' : 'העתקת מיילים לעדכונים', String(list.length)).catch(() => { });
}
function admFamilies(d) {
  const nq = norm(A().famQ);
  const list = d.families.filter(f => !nq || norm(f.last_name + f.first_name + f.street + f.m1 + f.home + famMail(d, f)).includes(nq));
  return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2>כל המשפחות (${d.families.length})</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-act="fam-new">${ic('plus')}הוספת משפחה</button><button type="button" class="btn sm" data-act="copy-mails">העתקת מיילים לעדכונים (${updateMails(d).length})</button><button type="button" class="btn sm" data-act="copy-offers">העתקת מיילים להצעות מסחריות (${updateMails(d, 'wants_offers').length})</button><button type="button" class="btn sm" data-act="exp-fams">ייצוא לאקסל</button></div></div>
  <p class="small muted" style="margin:0">כל רשימה כוללת רק משפחות מאושרות שהסכימו לסוג ההודעה הזה. פרסומת שולחים רק לרשימת ההצעות המסחריות. הדביקו בשדה "עותק מוסתר", כדי שמשפחות לא יראו כתובות של אחרות.</p>
  <div class="search"><label class="sr" for="adm-fq">חיפוש משפחה</label>${ic('search')}<input id="adm-fq" type="search" placeholder="שם, רחוב, טלפון או מייל" value="${esc(A().famQ)}" autocomplete="off"></div>
  <div class="tbl">${list.slice(0, 300).map(f => `<div class="trow"><div><b>${esc(f.last_name)}, ${esc(f.first_name)}</b><div class="small muted">${famLine(f) || '—'}${f.owner_id ? '' : ' · נוסף על ידי מנהל'}</div>${mailLine(d, f)}</div>${f.del_at ? `<span class="status bad">${ic('x')}ביקשו מחיקה</span>` : stChip(f.status)}<div class="tacts"><button type="button" class="btn sm" data-fedit="${f.id}">עריכה</button>${delBtn('families:' + f.id)}</div></div>`).join('') || `<p class="muted">לא נמצאו משפחות.</p>`}${list.length > 300 ? `<p class="small muted">מוצגות 300 הראשונות. אפשר לחפש כדי לצמצם.</p>` : ''}</div></section>`;
}
function famSheet() {
  const s = A().sheet; if (!s) return;
  const f = s.f, e = s.errors || {};
  const inp = (k, l, extra = '') => `<div class="f"><label for="af-${k}">${l}</label><input id="af-${k}" data-afbind="${k}" value="${esc(f[k])}" ${extra} ${e[k] ? `aria-invalid="true" aria-describedby="af-${k}-e"` : ''}>${err(e[k], `af-${k}-e`)}</div>`;
  const visSel = k => `<select data-afvis="${k}" aria-label="מי רואה">${[['p', 'כולם'], ['m', 'רשומים'], ['h', 'לא מוצג']].map(([v, l]) => `<option value="${v}" ${f.vis[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  S.sheet = 'fam';
  document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet wide" role="dialog" aria-modal="true" aria-labelledby="af-t"><div class="grab" aria-hidden="true"></div><h2 id="af-t">${f.id ? 'עריכת משפחה' : 'הוספת משפחה'}</h2>
    ${f.id ? '' : `<p class="small muted" style="margin:0">משפחה שמנהל מוסיף לא תוכל לערוך בעצמה עד שתירשם באתר. ודאו שיש לכם את הסכמתה לפרסום.</p>`}
    <div class="two">${inp('last_name', 'שם משפחה', 'maxlength="40"')}${inp('first_name', 'שם פרטי', 'maxlength="40"')}</div>
    <div class="two">${inp('street', 'רחוב', 'maxlength="60" list="street-list-a"')}<datalist id="street-list-a">${S.streets.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>${inp('house_num', 'מספר בית', 'maxlength="10"')}</div>
    <div class="two">${inp('home', 'טלפון בית', 'inputmode="tel" maxlength="20"')}${inp('fax', 'פקס', 'inputmode="tel" maxlength="20"')}</div>
    <div class="two">${inp('m1', 'פלאפון 1', 'inputmode="tel" maxlength="20"')}${inp('m1_name', 'שם בעל פלאפון 1', 'maxlength="30"')}</div>
    <div class="two">${inp('m2', 'פלאפון 2', 'inputmode="tel" maxlength="20"')}${inp('m2_name', 'שם בעל פלאפון 2', 'maxlength="30"')}</div>
    ${inp('email', 'מייל להצגה באלפון', 'type="email" dir="ltr" maxlength="100"')}
    ${f.id ? mailLine(A().data, f) : ''}
    <div class="visgrid"><b>מי רואה</b>${FIELDS.map(([k, l]) => `<label>${l} ${visSel(k)}</label>`).join('')}</div>
    <div class="two"><div class="f"><label for="af-status">סטטוס</label><select id="af-status" data-afbind="status">${[['approved', 'מאושר ומופיע'], ['pending', 'ממתין'], ['rejected', 'נדחה']].map(([v, l]) => `<option value="${v}" ${f.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="f"><span class="lbl" style="font-weight:600">אלפון מודפס</span><label class="check"><input type="checkbox" data-afchk="in_print" ${f.in_print ? 'checked' : ''}><span>כלולים בהדפסה</span></label><label class="check"><input type="checkbox" data-afchk="print_phones" ${f.print_phones ? 'checked' : ''}><span>כולל טלפונים</span></label></div></div>
    <div class="foot"><button type="button" class="btn" data-act="close-sheet">ביטול</button><button type="button" class="btn primary" data-act="fam-save">${f.id ? 'שמירה' : 'הוספה'}</button></div></div>`;
  const first = document.getElementById(s.focus || 'af-last_name'); if (first) first.focus();
}
function openFamSheet(id) {
  const d = A().data; const src = id ? d.families.find(x => x.id === id) : null;
  const blank = { last_name: '', first_name: '', street: '', house_num: '', home: '', m1: '', m1_name: '', m2: '', m2_name: '', fax: '', email: '', vis: { addr: 'p', home: 'm', m1: 'm', m2: 'm', fax: 'm', email: 'm' }, status: 'approved', in_print: true, print_phones: true };
  A().sheet = { f: JSON.parse(JSON.stringify(src || blank)), errors: {} };
  A().sheet.f.vis = Object.assign({}, blank.vis, A().sheet.f.vis);
  famSheet();
}
async function saveFamSheet() {
  const s = A().sheet, f = s.f, er = {};
  if (!f.last_name.trim()) er.last_name = 'צריך שם משפחה';
  if (!f.first_name.trim()) er.first_name = 'צריך שם פרטי';
  ['home', 'm1', 'm2', 'fax'].forEach(k => { if (f[k] && dig(f[k]).length < 9) er[k] = 'המספר לא מלא'; });
  s.errors = er; if (Object.keys(er).length) { s.focus = 'af-' + Object.keys(er)[0]; famSheet(); return; }
  const row = { last_name: f.last_name.trim(), first_name: f.first_name.trim(), street: f.street.trim(), house_num: String(f.house_num || '').trim(), home: f.home.trim(), m1: f.m1.trim(), m1_name: f.m1_name.trim(), m2: f.m2.trim(), m2_name: f.m2_name.trim(), fax: f.fax.trim(), email: f.email.trim(), vis: f.vis, status: f.status, in_print: f.in_print, print_phones: f.print_phones };
  const id = f.id;
  S.sheet = false; A().sheet = null; document.getElementById('sheet-root').innerHTML = '';
  await adminDo(() => id ? api.adminUpdate('families', id, row) : api.adminInsert('families', Object.assign({ owner_id: null, consent_at: new Date().toISOString() }, row)), id ? 'נשמר' : 'המשפחה נוספה');
}
function admBusinesses(d) {
  const F = A().bizF;
  const list = d.businesses.filter(b => F === 'all' || b.status === F);
  return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2>עסקים ובעלי מקצוע (${d.businesses.length})</h2><button type="button" class="btn sm" data-act="exp-biz">ייצוא לאקסל</button></div>
  <p class="small muted" style="margin:0">חיפוש לפי רחוב סגור לכל התושבים. אפשר לפתוח אותו כאן לבעל עסק מאושר, ולסגור בכל רגע. אם העסק מושהה או נמחק, החיפוש נסגר לבד.</p>
  <p class="small muted" style="margin:0">אחרי התאריך "שולם עד" העסק יורד מהאתר לבד, וחוזר כשמחדשים. בלי תאריך הוא מוצג בלי הגבלת זמן. בעל מקצוע לא יורד מהאתר: אם שילם על נראות מוגברת והתקופה נגמרה, הוא חוזר לכרטיס רגיל בחינם.</p>
  <div class="seg" role="group" aria-label="סינון" style="max-width:100%;overflow-x:auto">${[['all', 'הכל'], ['approved', 'מאושרים'], ['pending', 'ממתינים'], ['paused', 'מושהים'], ['rejected', 'נדחו']].map(([k, l]) => `<button type="button" data-bizf="${k}" aria-pressed="${F === k}">${l}</button>`).join('')}</div>
  <div class="tbl">${list.map(b => `<div class="trow biz"><div><b>${esc(b.name)}</b> ${b.sponsored ? '<span class="adtag">מקודם</span>' : ''}<div class="small muted">${esc(catName(b.cat))}${b.trade ? ' · ' + esc(b.trade) : ''}${b.emergency ? ' · חירום' : ''} · ${esc(b.phone)} · ${b.plan === 'promoted' ? 'מסלול מקודם' : b.cat === 'pro' ? 'בחינם' : 'מסלול בסיסי'}</div>
    <label class="small">תחום <select data-bcat="${b.id}" style="min-height:36px;width:auto">${CATS.filter(c => c[0] !== 'all').map(([k, l]) => `<option value="${k}" ${b.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${b.cat === 'pro' ? `<div class="bset"><label class="small">השם שמוצג <input data-bset="name" data-id="${b.id}" maxlength="60" value="${esc(b.name)}"></label><label class="small"><span>מי עונה ב-<bdi dir="ltr">${esc(b.phone)}</bdi></span><input data-bset="phone_name" data-id="${b.id}" maxlength="40" value="${esc(b.phone_name || '')}"></label><label class="small">טלפון נוסף <input data-bphone2="${b.id}" inputmode="tel" maxlength="20" value="${esc(b.phone2 || '')}"></label><label class="small">מי עונה בטלפון הנוסף <input data-bset="phone2_name" data-id="${b.id}" maxlength="40" value="${esc(b.phone2_name || '')}"></label></div>` : ''}
    <label class="small">שולם עד <input type="date" data-bpaid="${b.id}" value="${esc(b.paid_until || '')}" style="min-height:36px"></label>${b.paid_until && b.paid_until < new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) ? ` <span class="status bad">${ic('alert')}${b.cat === 'pro' ? 'הנראות המוגברת הסתיימה, מוצג ככרטיס רגיל' : 'התקופה הסתיימה, לא מוצג באתר'}</span>` : ''}${b.street_search ? `<div class="small" style="margin-top:6px">${ic('road', 'style="vertical-align:-4px"')} <b>${b.status === 'approved' ? 'חיפוש לפי רחוב פתוח' : 'חיפוש לפי רחוב ייפתח כשהעסק יאושר'}</b></div>` : ''}${ownerLine(d, b)}</div>${stChip(b.status)}
    <div class="tacts">${b.status !== 'approved' ? `<button type="button" class="btn primary sm" data-bstatus="approved" data-id="${b.id}">אישור</button>` : `<button type="button" class="btn sm" data-bstatus="paused" data-id="${b.id}">השהיה</button>`}<button type="button" class="btn sm" data-bsponsor="${b.id}">${b.sponsored ? 'ביטול קידום' : 'קידום'}</button>${b.street_search || (b.status === 'approved' && b.owner_id) ? `<button type="button" class="btn sm" data-bstreet="${b.id}">${b.street_search ? 'סגירת חיפוש רחובות' : 'פתיחת חיפוש רחובות'}</button>` : ''}${delBtn('businesses:' + b.id)}</div></div>`).join('') || '<p class="muted">אין עסקים ברשימה הזו.</p>'}</div></section>`;
}
function admOrders(d) {
  const sf = A().setForm || S.settings, P = sf.printReq || {};
  return `<div class="admin" style="margin-top:0"><div style="display:grid;gap:24px;min-width:0">
    <section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2>הזמנות (${d.orders.length})</h2><button type="button" class="btn sm" data-act="exp-orders">ייצוא לאקסל</button></div>
    <div class="tbl">${d.orders.map(o => `<div class="trow"><div><b>${esc(o.name)}</b><div class="small muted">${esc(o.phone)} · ${esc(o.address)} · ${o.copies} עותקים · ${esc(fmtTime(o.created_at))}</div></div>
      <select data-ostatus="${o.id}" aria-label="מצב ההזמנה">${[['new', 'חדשה'], ['paid', 'שולמה'], ['sent', 'נשלחה'], ['cancelled', 'בוטלה']].map(([v, l]) => `<option value="${v}" ${o.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('') || '<p class="muted">עוד אין הזמנות.</p>'}</div></section>
    <section class="card"><h2>הפקת האלפון המודפס</h2><p class="muted" style="margin:0">רק משפחות מאושרות שהסכימו להדפסה, ורק הפרטים שאישרו. ההדפסה אפשרית רק מכאן.</p>
      <div class="f"><label for="pr-order">סדר</label><select id="pr-order"><option value="abc">לפי א-ת</option><option value="street">לפי רחובות</option></select></div>
      <div><button type="button" class="btn primary" data-act="print">${ic('print')}הדפסה / שמירה כ-PDF</button></div></section></div>
    <section class="card"><h2>הגדרות ההזמנה</h2>
      <label class="check"><input type="checkbox" data-sfchk="printReq.enabled" ${P.enabled ? 'checked' : ''}><span><b>לאפשר הזמנה של אלפון מודפס באתר</b></span></label>
      <div class="f"><label for="sf-pp">מחיר לעותק</label><input id="sf-pp" data-sf="printReq.price" value="${esc(P.price)}" placeholder="למשל: 40 ₪"></div>
      <div class="f"><label for="sf-pl">קישור לתשלום</label><input id="sf-pl" data-sf="printReq.payLink" type="url" dir="ltr" value="${esc(P.payLink)}" placeholder="https://"></div>
      <div class="f"><label for="sf-pm">הודעה מתי האלפון יישלח</label><input id="sf-pm" data-sf="printReq.shipMsg" value="${esc(P.shipMsg)}"><span class="hint">מוצגת למזמין לפני ההזמנה ואחריה.</span></div>
      <div><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section></div>`;
}
function admAds(d) {
  const sf = A().setForm || S.settings;
  const f = A().adForm || (A().adForm = { name: '', line: '', phone: '', link: '', slots: ['A', 'B', 'C', 'D', 'side'], starts: '', ends: '', file: null, errors: {} });
  const e = f.errors || {};
  const SL = [['A', 'A · ראשי בעמוד הבית'], ['B', 'B · בצד רשימת המשפחות'], ['C', 'C · בין השורות'], ['D', 'D · פס תחתון'], ['side', 'צדדים · מסכים רחבים']];
  return `<div class="admin" style="margin-top:0"><div style="display:grid;gap:24px;min-width:0">
    <section class="card"><h2>פרסומות פעילות (${d.ads.length})</h2><div>${d.ads.map(x => `<div class="adrow"><div class="thumb">${x.image_url ? `<img src="${esc(x.image_url)}" alt="">` : esc(x.name[0])}</div><div><b>${esc(x.name)}</b><div class="meta">${(x.slots || []).map(s => s === 'side' ? 'צדדים' : s).join(', ')}${x.ends ? ' · עד ' + esc(fmtDate(x.ends)) : ''}</div></div><div class="tacts"><button type="button" class="btn sm" data-adtoggle="${x.id}">${x.active ? 'כיבוי' : 'הפעלה'}</button>${delBtn('ads:' + x.id)}</div></div>`).join('') || '<p class="muted">עוד אין פרסומות. כשאין, האזורים לא מוצגים באתר.</p>'}</div></section>
    <section class="card"><h2>העלאת פרסומת</h2>
      <div class="two"><div class="f"><label for="ad-name">שם המפרסם</label><input id="ad-name" data-adf="name" maxlength="60" value="${esc(f.name)}" ${e.name ? 'aria-invalid="true" aria-describedby="ad-name-e"' : ''}>${err(e.name, 'ad-name-e')}</div><div class="f"><label for="ad-phone">טלפון</label><input id="ad-phone" data-adf="phone" inputmode="tel" maxlength="20" value="${esc(f.phone)}"></div></div>
      <div class="f"><label for="ad-line">שורת טקסט</label><input id="ad-line" data-adf="line" maxlength="120" value="${esc(f.line)}"><span class="hint">מוצגת כשאין תמונה, וגם כתיאור לקוראי מסך.</span></div>
      <div class="f"><label class="check"><input type="checkbox" id="ad-mail" ${f.link === MAIL_LINK ? 'checked' : ''} ${e.mail ? 'aria-invalid="true" aria-describedby="ad-mail-e"' : ''}><span>לחיצה על הפרסומת פותחת מייל לאלפון</span></label>${err(e.mail, 'ad-mail-e')}${f.link === MAIL_LINK && S.settings.contactEmail ? `<span class="hint">המייל יישלח אל <bdi dir="ltr">${esc(S.settings.contactEmail)}</bdi></span>` : ''}</div>
      <div class="f" ${f.link === MAIL_LINK ? 'hidden' : ''}><label for="ad-link">קישור <span class="hint">(לא חובה)</span></label><input id="ad-link" data-adf="link" type="url" dir="ltr" maxlength="200" placeholder="https://" value="${esc(f.link)}" ${e.link ? 'aria-invalid="true" aria-describedby="ad-link-e"' : ''}>${err(e.link, 'ad-link-e')}</div>
      <div class="f"><label for="ad-file">תמונה <span class="hint">(לא חובה)</span></label><input id="ad-file" type="file" accept="image/jpeg,image/png,image/webp" style="padding-top:12px" ${e.file ? 'aria-invalid="true" aria-describedby="ad-file-e"' : ''}>${err(e.file, 'ad-file-e')}${f.file ? `<span class="hint">נבחר: ${esc(f.file.name)}</span>` : ''}</div>
      <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:8px">איפה להציג</legend>${SL.map(([k, l]) => `<label class="check"><input type="checkbox" data-adslot="${k}" ${f.slots.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
      <div class="two"><div class="f"><label for="ad-s">מתאריך <span class="hint">(לא חובה)</span></label><input id="ad-s" type="date" data-adf="starts" value="${esc(f.starts)}"></div><div class="f"><label for="ad-e">עד תאריך <span class="hint">(לא חובה)</span></label><input id="ad-e" type="date" data-adf="ends" value="${esc(f.ends)}"></div></div>
      <div><button type="button" class="btn primary" data-act="ad-save" ${A().busy ? 'disabled' : ''}>העלאה</button></div></section></div>
    <div style="display:grid;gap:24px;min-width:0">
    <section class="card"><h2>קצב החלפה</h2>
      <div class="f"><label for="sf-ads">החלפת פרסומות כל (שניות)</label><input id="sf-ads" type="number" min="3" max="60" data-sf="adSeconds" value="${esc(sf.adSeconds)}"></div>
      <div class="f"><label for="sf-hero">החלפת תמונות ראש העמוד כל (שניות)</label><input id="sf-hero" type="number" min="3" max="600" data-sf="heroSeconds" value="${esc(sf.heroSeconds)}"></div>
      <div><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>
    <section class="card"><h2>תמונות רכסים בראש העמוד</h2>
      <div class="f"><label for="hero-up">העלאת תמונות</label><input id="hero-up" type="file" accept="image/jpeg,image/webp" multiple style="padding-top:12px"><span class="hint">1920×600, JPG או WebP, עד 500KB לתמונה.</span></div>
      <div class="hero-grid">${d.hero.map(h => `<div class="hthumb"><img src="${esc(h.url)}" alt="">${delBtn('hero_images:' + h.id, 'הסרה')}</div>`).join('') || '<p class="muted small">אין תמונות. בינתיים מוצג איור של הרים.</p>'}</div></section>
    <section class="card"><h2>איזה קובץ להעלות</h2><div class="spec">
      <span>צד ימין / צד שמאל: 160×600 פיקסלים (או 300×600). מוצג רק במסכים רחבים.</span>
      <span>A, באנר ראשי בעמוד הבית: 970×250.</span>
      <span>B, בצד רשימת המשפחות: 300×250.</span>
      <span>C, בין השורות: 728×90.</span>
      <span>D, פס קבוע בתחתית: 728×90.</span>
      <span>סוג קובץ: JPG, PNG או WebP, עד 500KB. בלי וידאו ובלי קול.</span></div></section></div></div>`;
}
function admSettings(d) {
  const sf = A().setForm || S.settings;
  return `<div class="admin" style="margin-top:0"><div style="display:grid;gap:24px;min-width:0">
    ${shopSettingsCard(sf)}
    ${window.ADM_X ? window.ADM_X.settingsCard(sf) : ''}
    </div>
    <section class="card"><h2>מנהלים</h2><p class="muted" style="margin:0">מנהל חדש צריך להיכנס לאתר פעם אחת עם המייל שלו, ואז מוסיפים אותו כאן. בכניסה הבאה הוא יפעיל אימות דו-שלבי.</p>
      <div class="tbl">${d.admins.map(x => `<div class="trow"><b dir="ltr">${esc(x.email)}</b><span></span><div class="tacts">${x.email === A().email ? '<span class="small muted">זה אתם</span>' : delBtn('admins:' + x.user_id, 'הסרה')}</div></div>`).join('')}</div>
      <div class="f"><label for="adm-new">מייל של מנהל נוסף</label><input id="adm-new" data-admemail="1" type="email" dir="ltr" value="${esc(A().adminEmail)}"></div>
      <div><button type="button" class="btn" data-act="admin-add">הוספת מנהל</button></div></section></div>`;
}
const LOG_T = { families: 'משפחה', businesses: 'עסק', print_orders: 'הזמנה', settings: 'הגדרות', ads: 'פרסומת', hero_images: 'תמונה', subscriptions: 'מנוי', admins: 'מנהל', gmachim: 'גמ"ח', synagogues: 'בית כנסת', important_numbers: 'מספר חשוב', shop_orders: 'רכישה', cancel_requests: 'בקשת ביטול' };
const LOG_O = { insert: 'הוספה', update: 'עדכון', delete: 'מחיקה' };
const LOG_S = { approved: 'מאושר', pending: 'ממתין', rejected: 'נדחה', paused: 'מושהה', new: 'חדשה', paid: 'שולמה', sent: 'נשלחה', cancelled: 'בוטלה' };
function logText(l) {
  const [t, o] = String(l.action).split(':');
  if (LOG_T[t]) return `${LOG_O[o] || o}: ${LOG_T[t]}${l.target && o !== 'delete' && t !== 'family_requests' ? ' · ' + l.target : ''}${l.details && l.details.status ? ' · ' + (LOG_S[l.details.status] || l.details.status) : ''}`;
  return l.action + (l.target ? ' · ' + l.target : '');
}
function admLog(d) {
  return `<section class="card"><h2>יומן פעולות</h2><p class="muted small" style="margin:0">200 הפעולות האחרונות של מנהלים. אי אפשר למחוק פעולות מהיומן.</p><ul class="log">${d.log.map(l => `<li><b>${esc(fmtTime(l.at))}</b> · <bdi>${esc(l.actor_email || '')}</bdi> · ${esc(logText(l))}</li>`).join('') || '<li>אין פעולות עדיין.</li>'}</ul></section>`;
}
function downloadCSV(name, head, rows) {
  const cell = v => {
    v = v == null ? '' : String(v);
    if (/^0[\d\-]{7,}$/.test(v)) return `="${v}"`; // שומר את האפס בתחילת מספרי טלפון
    if (/^[=+\-@]/.test(v)) v = "'" + v;
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  const csv = '﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  api.logAction('ייצוא לאקסל', name).catch(() => { });
}
const VIS_HE = { p: 'כולם', m: 'רשומים', h: 'לא מוצג' };
function exportFams() {
  const d = A().data;
  downloadCSV('משפחות', ['שם משפחה', 'שם פרטי', 'רחוב', 'מספר', 'טלפון בית', 'פלאפון 1', 'שם 1', 'פלאפון 2', 'שם 2', 'פקס', 'מייל להצגה', 'מייל כניסה', 'מסכימים לעדכונים', 'מסכימים להצעות מסחריות', 'סטטוס', 'בהדפסה', 'כתובת מוצגת ל', 'טלפונים מוצגים ל', 'נרשמו', 'הסכמה'],
    d.families.map(f => [f.last_name, f.first_name, f.street, f.house_num, f.home, f.m1, f.m1_name, f.m2, f.m2_name, f.fax, f.email, famMail(d, f), f.wants_updates ? 'כן' : 'לא', f.wants_offers ? 'כן' : 'לא', LOG_S[f.status] || f.status, f.in_print ? 'כן' : 'לא', VIS_HE[(f.vis || {}).addr], VIS_HE[(f.vis || {}).m1], fmtDate(f.created_at), fmtDate(f.consent_at)]));
}
function exportBiz() {
  downloadCSV('עסקים', ['שם', 'תחום', 'סוג מקצוע', 'אזור שירות', 'חירום', 'תיאור', 'כתובת', 'טלפון', 'שם לטלפון', 'טלפון נוסף', 'שם לטלפון הנוסף', 'אתר', 'מסלול', 'מקודם', 'סטטוס', 'שולם עד', 'נרשם'],
    A().data.businesses.map(b => [b.name, catName(b.cat), b.trade || '', b.area || '', b.emergency ? 'כן' : '', b.descr, b.address, b.phone, b.phone_name || '', b.phone2 || '', b.phone2_name || '', b.web, b.plan === 'promoted' ? 'מקודם' : 'בסיסי', b.sponsored ? 'כן' : 'לא', LOG_S[b.status] || b.status, b.paid_until || '', fmtDate(b.created_at)]));
}
function exportOrders() {
  downloadCSV('הזמנות-אלפון-מודפס', ['שם', 'טלפון', 'כתובת', 'עותקים', 'מצב', 'תאריך'], A().data.orders.map(o => [o.name, o.phone, o.address, o.copies, LOG_S[o.status] || o.status, fmtDate(o.created_at)]));
}
function buildPrint(order) {
  const fams = A().data.families.filter(f => f.status === 'approved' && f.in_print);
  const key = order === 'street' ? (f => f.street ? 'רחוב ' + f.street : 'בלי כתובת') : (f => f.last_name[0]);
  const sorted = fams.slice().sort((a, b) => order === 'street' ? ((a.street || 'ת').localeCompare(b.street || 'ת', 'he') || (parseInt(a.house_num) || 0) - (parseInt(b.house_num) || 0)) : (a.last_name.localeCompare(b.last_name, 'he') || a.first_name.localeCompare(b.first_name, 'he')));
  const g = {}; sorted.forEach(f => { (g[key(f)] = g[key(f)] || []).push(f); });
  const phones = f => !f.print_phones ? '' : [['home', 'בית'], ['m1', null], ['m2', null], ['fax', 'פקס']].filter(([k]) => f[k] && (f.vis || {})[k] !== 'h').map(([k, l]) => `${l || f[k + '_name'] || 'נייד'} ${f[k]}`).join(' · ');
  const ad = f => (f.vis || {}).addr === 'h' ? '' : `${f.street} ${f.house_num}`.trim();
  document.getElementById('print-area').innerHTML = `<h1>אלפון רכסים</h1><div class="pm">הופק ב-${new Date().toLocaleDateString('he-IL')} · ${fams.length} משפחות</div><div class="cols">${Object.keys(g).map(k => `<div class="pl">${esc(k)}</div>${g[k].map(f => `<div class="pr"><span>${esc(f.last_name)}, ${esc(f.first_name)}${ad(f) ? ' · ' + esc(ad(f)) : ''}</span><span>${esc(phones(f))}</span></div>`).join('')}`).join('')}</div><div class="pw">האלפון מיועד לשימוש אישי של תושבי רכסים בלבד. אסור להעתיק אותו או להשתמש בו לפרסום או למסחר.</div>`;
}
function setPath(obj, path, val) { const p = path.split('.'); let o = obj; while (p.length > 1) { const k = p.shift(); o = o[k] = o[k] || {}; } o[p[0]] = val; }

/* ================= ניווט ורינדור ================= */
const VIEWS = { home: vHome, families: vFamilies, businesses: vBusinesses, register: vRegister, business: () => vBizAs(false), 'add-pro': () => vBizAs(true), me: vMe, 'print-request': vPrintReq, 'admin-panel': vAdmin, privacy: vPrivacy };
const NAVKEY = { home: 'home', families: 'families', businesses: 'businesses', register: 'me', business: 'businesses', 'add-pro': 'pros', me: 'me', 'print-request': 'home', 'admin-panel': '', privacy: '', pros: 'pros', shuls: 'shuls', gmachim: 'gmachim', numbers: 'numbers', 'add-gmach': 'gmachim', 'add-shul': 'shuls' };
function render(focus) {
  const h = location.hash.slice(1); S.view = VIEWS[h] ? h : 'home';
  const ae = document.activeElement, keepId = !focus && ae && ae.id && document.getElementById('app').contains(ae) ? ae.id : '';
  let sel = null; try { if (keepId && ae.selectionStart != null) sel = [ae.selectionStart, ae.selectionEnd]; } catch (_) { }
  document.querySelectorAll('[data-v]').forEach(a => { a.dataset.v === NAVKEY[S.view] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.getElementById('app').innerHTML = VIEWS[S.view]() + '<footer class="a11y-foot"><a href="#accessibility">הצהרת נגישות</a><span aria-hidden="true">·</span><a href="#privacy">מדיניות הפרטיות</a>' + shopFoot() + '</footer>';
  if (S.view === 'families') renderFamList();
  if (S.view === 'register') renderPv();
  if (S.view === 'business' || S.view === 'add-pro') renderBpv();
  { const h1 = document.querySelector('#app h1'); document.title = (h1 && S.view !== 'home' ? h1.textContent.trim() + ' · ' : '') + 'אלפון רכסים'; }
  document.querySelectorAll('.demo [data-viewer]').forEach(b => b.setAttribute('aria-pressed', b.dataset.viewer === demoKind()));
  document.body.classList.toggle('is-admin', S.view === 'admin-panel'); document.body.classList.toggle('sb-on', sbOn());
  renderFixedAds();
  if (focus) document.getElementById('app').focus({ preventScroll: true });
  else if (keepId) { const el = document.getElementById(keepId); if (el) { el.focus({ preventScroll: true }); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (_) { } } }
}
const demoKind = () => S.me.kind === 'paid' ? 'paid' : S.me.real ? 'member' : 'guest';
function focusErr() { const el = document.querySelector('[aria-invalid="true"]'); if (el) el.focus(); }
function go(hash) { if (location.hash === '#' + hash) { onEnter(); render(true); } else location.hash = hash; window.scrollTo({ top: 0 }); }
function onEnter() {
  if (S.view === 'families') loadFams();
  if ((S.view === 'me' || S.view === 'register') && S.me.real && !S.my.loaded) loadMy().then(() => render());
  if (S.view === 'admin-panel') adminEnter();
}
async function refreshMe() {
  try { S.me = await api.whoami(); } catch (e) { S.me = { kind: 'guest', real: false, email: '' }; }
  if (!paid()) S.street = '';
  if (window.favPull) window.favPull();
}
async function reloadVisible() {
  if (S.view === 'families') loadFams();
  if (S.view === 'home' && norm(S.q)) loadHome();
}

let tHome = null, tFam = null;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'hq') { S.q = t.value; clearTimeout(tHome); if (!norm(S.q)) { S.home.rows = []; S.home.total = 0; paintHome(); } else tHome = setTimeout(loadHome, 250); }
  if (t.id === 'fq') { S.q = t.value; clearTimeout(tFam); tFam = setTimeout(() => loadFams(), 300); }
  if (t.id === 'bq') { S.bq = t.value; render(); }
  if (t.id === 'adm-fq') { A().famQ = t.value; render(); }
  if (t.id === 'lg-email') { S.login.email = t.value; }
  if (t.id === 'lg-code') { S.login.code = t.value; }
  if (t.id === 'mfa-code') { A().code = t.value; }
  if (t.dataset.bind) { S.reg[t.dataset.bind] = t.value; renderPv(); }
  if (t.dataset.bbind) { S.biz2[t.dataset.bbind] = t.value; renderBpv(); }
  if (t.dataset.qbind) { S.preq[t.dataset.qbind] = t.value; }
  if (t.dataset.afbind && A().sheet) { A().sheet.f[t.dataset.afbind] = t.value; }
  if (t.dataset.adf && A().adForm) { A().adForm[t.dataset.adf] = t.value; }
  if (t.dataset.admemail) { A().adminEmail = t.value; }
  if (t.dataset.sf && A().setForm) { setPath(A().setForm, t.dataset.sf, t.type === 'number' ? Math.min(+t.max || 60, Math.max(+t.min || 3, +t.value || 8)) : t.value); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.sheet) closeSheet();
  if (e.key === 'Enter') {
    if (e.target.id === 'lg-email') { e.preventDefault(); loginSend(); }
    if (e.target.id === 'lg-code') { e.preventDefault(); loginVerify(); }
    if (e.target.id === 'mfa-code') { e.preventDefault(); document.querySelector('[data-act="mfa-verify"]').click(); }
  }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P' || e.key === 'ח') && S.view !== 'admin-panel') { e.preventDefault(); toast('הדפסה מתוך האתר אינה זמינה. אפשר להזמין אלפון מודפס.'); }
});
document.addEventListener('change', async e => {
  const t = e.target, a = A();
  if (t.dataset.filter === 'street') { S.street = t.value; const d = document.getElementById('d-street'); if (d && d !== t) d.value = t.value; loadFams(); }
  if (t.dataset.vis) { S.reg.vis[t.dataset.vis] = t.value; renderPv(); }
  if (t.id === 'r-print') { S.reg.print = t.checked; render(); }
  if (t.id === 'r-print-phone') S.reg.printPhone = t.checked;
  if (t.id === 'agree') { S.reg.agree = t.checked; const b = document.querySelector('[data-act="submit-reg"]'); if (b) b.disabled = !t.checked; }
  if (t.id === 'updates') S.reg.updates = t.checked;
  if (t.id === 'offers') S.reg.offers = t.checked;
  if (t.name === 'plan') { S.biz2.plan = t.value; }
  if (t.dataset.bbind === 'cat') { S.biz2.cat = t.value; render(); renderBpv(); }
  if (t.id === 'b-emergency') { S.biz2.emergency = t.checked; renderBpv(); }
  if (t.id === 'b-agree') S.biz2.agree = t.checked;
  if (t.id === 'q-agree') S.preq.agree = t.checked;
  if (t.id === 'q-copies') { const q = document.getElementById('q-total'); if (q) q.textContent = shopNis(shopItem('print').price * (+t.value || 1)); }
  if (t.id === 'b-logo') {
    const f = t.files[0]; S.biz2.errors = {};
    if (f && !imgOk(f)) { S.biz2.logo = null; S.biz2.logoUrl = ''; S.biz2.errors = { logo: 'הקובץ צריך להיות JPG, PNG או WebP, עד 500KB' }; render(); focusErr(); return; }
    S.biz2.logo = f || null; if (S.biz2.logoUrl) URL.revokeObjectURL(S.biz2.logoUrl); S.biz2.logoUrl = f ? URL.createObjectURL(f) : ''; render();
  }
  if (t.dataset.memail && S.my.family) {
    const on = t.checked; t.disabled = true;
    try { S.my.family = await api.saveFamily({ id: S.my.family.id, [t.dataset.memail]: on }); toast('נשמר'); } catch (er) { t.checked = !on; fail(er); }
    t.disabled = false; return;
  }
  if (t.dataset.delpick) (S.my.pick = S.my.pick || {})[t.dataset.delpick] = t.checked;
  if (t.dataset.mevis && S.my.family) {
    const vis = Object.assign({}, S.my.family.vis, { [t.dataset.mevis]: t.value });
    try { S.my.family = await api.saveFamily({ id: S.my.family.id, vis }); toast('נשמר'); } catch (er) { fail(er); }
    render();
  }
  // ניהול
  if (t.dataset.afvis && a.sheet) a.sheet.f.vis[t.dataset.afvis] = t.value;
  if (t.dataset.afchk && a.sheet) a.sheet.f[t.dataset.afchk] = t.checked;
  if (t.dataset.afbind === 'status' && a.sheet) a.sheet.f.status = t.value;
  if (t.dataset.sfchk && a.setForm) setPath(a.setForm, t.dataset.sfchk, t.checked);
  if (t.dataset.ostatus) adminDo(() => api.adminUpdate('print_orders', t.dataset.ostatus, { status: t.value }), 'נשמר');
  if (t.dataset.bcat) adminDo(() => api.adminUpdate('businesses', t.dataset.bcat, { cat: t.value }), t.value === 'pro' ? 'עבר לבעלי מקצוע' : 'התחום נשמר');
  if (t.dataset.bset) { const v = t.value.trim(), k = t.dataset.bset; if (k === 'name' && !v) { toast('השם לא יכול להיות ריק'); t.focus(); } else adminDo(() => api.adminUpdate('businesses', t.dataset.id, { [k]: v }), 'השם נשמר'); }
  if (t.dataset.bphone2) { const v = t.value.trim(); if (v && dig(v).length < 9) { toast('צריך מספר מלא, או להשאיר ריק'); t.focus(); } else adminDo(() => api.adminUpdate('businesses', t.dataset.bphone2, { phone2: v }), v ? 'הטלפון הנוסף נשמר' : 'הטלפון הנוסף הוסר'); }
    if (t.dataset.bpaid) adminDo(() => api.adminUpdate('businesses', t.dataset.bpaid, { paid_until: t.value || null }), 'נשמר');
  if (t.dataset.adslot && a.adForm) { const s = new Set(a.adForm.slots); t.checked ? s.add(t.dataset.adslot) : s.delete(t.dataset.adslot); a.adForm.slots = [...s]; }
  if (t.id === 'ad-mail' && a.adForm) { a.adForm.link = t.checked ? MAIL_LINK : ''; a.adForm.errors = {}; render(); const c = document.getElementById('ad-mail'); if (c) c.focus(); return; }
  if (t.id === 'ad-file' && a.adForm) {
    const f = t.files[0]; a.adForm.errors = {};
    if (f && !imgOk(f)) { a.adForm.file = null; a.adForm.errors = { file: 'הקובץ צריך להיות JPG, PNG או WebP, עד 500KB' }; } else a.adForm.file = f || null;
    render();
  }
  if (t.id === 'hero-up') {
    const files = [...t.files]; if (!files.length) return;
    const bad = files.filter(f => !imgOk(f)); if (bad.length) { toast(`${bad.length} קבצים גדולים מדי או מסוג לא נתמך. JPG או WebP, עד 500KB.`); }
    const okf = files.filter(imgOk); if (!okf.length) return;
    const base = (a.data.hero || []).length;
    adminDo(async () => { for (let i = 0; i < okf.length; i++) { const p = await api.upload(okf[i], 'hero'); await api.adminInsert('hero_images', { path: p, sort: base + i }); } }, 'התמונות הועלו').then(loadPublicMedia);
  }
});
document.addEventListener('focusin', e => { if (e.target.matches('input[type=search],input[type=text],input:not([type]),input[inputmode],input[type=email]')) document.body.classList.add('typing'); });
document.addEventListener('focusout', () => document.body.classList.remove('typing'));
document.addEventListener('contextmenu', e => { if (e.target.closest('.rec')) e.preventDefault(); });
document.addEventListener('copy', e => { if (S.view !== 'admin-panel' && getSelection().toString().length > 40) { e.preventDefault(); toast('העתקה מהאלפון אינה זמינה.'); } });

document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-act="close-sheet"]'); if (!t) return; const d = t.dataset, a = A();
  if (d.fdel) { const f = A().data.families.find(x => x.id === d.fdel); if (f) adminDo(() => api.familyDeleteApprove(f.id, !!f.del_at, f.del_fields || []), 'נמחק. המייל למשפחה בדרך'); return; }
  if (d.viewer && api.setDemoViewer) { api.setDemoViewer(d.viewer); await refreshMe(); S.my.loaded = false; await loadMy(); render(); reloadVisible(); return; }
  if (d.homekind) { S.homeKind = d.homekind; render(); loadHome(); { const b = document.getElementById('hk-' + d.homekind); if (b) b.focus({ preventScroll: true }); } return; }
  if (d.gocat) { closeDrawer(); if (d.gocat === 'pro' && modOn('pros')) { go('pros'); return; } S.cat = d.gocat; go('businesses'); return; }
  if (d.soon) { e.preventDefault(); closeDrawer(); toast(`${d.soon}: בקרוב באלפון`); return; }
  if (d.fav) { const on = toggleFav(d.fav); t.setAttribute('aria-pressed', on); toast(on ? 'נשמר במועדפים' : 'הוסר מהמועדפים'); return; }
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); toast('המספר הועתק'); } catch (er) { toast('לא הצלחנו להעתיק'); } return; }
  if (d.recent) { S.q = d.recent; const i = document.getElementById('hq'); if (i) i.value = S.q; loadHome(); return; }
  if (d.cat) { S.cat = d.cat; render(); return; }
  if (d.pvas) { S.pvAs = d.pvas; render(); return; }
  if (d.letter) { S.letter = S.letter === d.letter ? '' : d.letter; document.querySelectorAll('.letters button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('all') ? !S.letter : b.dataset.letter === S.letter)); loadFams(); return; }
  if (d.clear) { S[d.clear] = ''; if (d.clear === 'q') { const i = document.getElementById('fq'); if (i) i.value = ''; } if (d.clear === 'street') { const s = document.getElementById('d-street'); if (s) s.value = ''; } if (d.clear === 'letter') document.querySelectorAll('.letters button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('all'))); loadFams(); return; }
  if (d.atab) { a.tab = d.atab; a.confirm = ''; render(); return; }
  if (d.bizf) { a.bizF = d.bizf; render(); return; }
  if (d.askdel) { a.confirm = d.askdel; render(); return; }
  if (d.del) {
    const [tbl, id] = d.del.split(':'); const key = (tbl === 'subscriptions' || tbl === 'admins') ? 'user_id' : 'id';
    const media = tbl === 'ads' ? (a.data.ads.find(x => x.id === id) || {}).image_path : tbl === 'hero_images' ? (a.data.hero.find(x => x.id === id) || {}).path : tbl === 'synagogues' ? (a.data.synagogues.find(x => x.id === id) || {}).image_path : '';
    adminDo(async () => { await api.adminDelete(tbl, id, key); if (media) await api.removeMedia(media).catch(() => { }); }, 'נמחק').then(() => { if (tbl === 'ads' || tbl === 'hero_images') loadPublicMedia(); if (window.loadCommunity && ['gmachim', 'synagogues', 'important_numbers'].includes(tbl)) window.loadCommunity(); });
    return;
  }
  if (d.fstatus) { adminDo(() => api.adminUpdate('families', d.id, { status: d.fstatus }), d.fstatus === 'approved' ? 'אושר ונוסף לאלפון' : 'הבקשה נדחתה'); return; }
  if (d.bstreet) { const b = a.data.businesses.find(x => x.id === d.bstreet); if (b) adminDo(() => api.adminUpdate('businesses', b.id, { street_search: !b.street_search }), b.street_search ? 'החיפוש לפי רחוב נסגר' : 'החיפוש לפי רחוב נפתח לבעל העסק'); return; }
  if (d.bstatus) { adminDo(() => api.adminUpdate('businesses', d.id, { status: d.bstatus }), d.bstatus === 'approved' ? 'העסק אושר' : 'נשמר').then(loadBiz); return; }
  if (d.bsponsor) { const b = a.data.businesses.find(x => x.id === d.bsponsor); adminDo(() => api.adminUpdate('businesses', b.id, { sponsored: !b.sponsored }), 'נשמר').then(loadBiz); return; }
  if (d.fedit) { openFamSheet(d.fedit); return; }
  if (d.adtoggle) { const x = a.data.ads.find(y => y.id === d.adtoggle); adminDo(() => api.adminUpdate('ads', x.id, { active: !x.active }), 'נשמר').then(loadPublicMedia); return; }
  switch (d.act) {
    case 'clear-home': S.q = ''; S.home.rows = []; render(); document.getElementById('hq').focus(); return;
    case 'home-go': { clearTimeout(tHome); const i = document.getElementById('hq'); if (!norm(S.q)) { i.focus(); return; } await loadHome(); const r = document.getElementById('home-results'); if (r) r.scrollIntoView({ block: 'start' }); return; }
    case 'menu': openDrawer(); return;
    case 'close-drawer': closeDrawer(); return;
    case 'hero-prev': heroGo(-1); return;
    case 'hero-next': heroGo(1); return;
    case 'hero-pause': S.heroPaused = !S.heroPaused; t.setAttribute('aria-pressed', S.heroPaused); t.setAttribute('aria-label', S.heroPaused ? 'המשך החלפת התמונות' : 'עצירת החלפת התמונות'); t.innerHTML = ic(S.heroPaused ? 'play' : 'pause'); return;
    case 'clear-recent': try { localStorage.removeItem(RKEY); } catch (er) { } paintHome(); return;
    case 'clear-all': S.q = ''; S.street = ''; S.letter = ''; if (S.sheet === 'filter') closeSheet(); render(); loadFams(); return;
    case 'retry-fams': loadFams(); return;
    case 'more-fams': loadFams(true); return;
    case 'open-sheet': openSheet(); return;
    case 'close-sheet': if (S.sheet === 'fam') { a.sheet = null; } closeSheet(); return;
    case 'human': if (await needHuman()) reloadVisible(); render(); return;
    case 'lg-send': loginSend(); return;
    case 'lg-verify': loginVerify(); return;
    case 'lg-back': S.login.step = 'email'; S.login.err = ''; render(); return;
    case 'lg-google': try { await api.google(); if (!api.live) await afterLogin(); } catch (er) { fail(er); } return;
    case 'logout': await api.logout(); await refreshMe(); S.my = { family: null, loaded: true, confirmDelete: false, deleted: false }; S.reg = EMPTY_REG(); a.stage = 'login'; a.data = null; toast('יצאתם מהחשבון'); render(true); reloadVisible(); return;
    case 'reg-start': S.reg.step = S.me.real ? 1 : 0; S.reg.errors = {}; render(true); return;
    case 'reg-back': S.reg.step = S.reg.step === 1 && S.me.real ? -1 : S.reg.step - 1; if (S.reg.step === 0 && S.me.real) S.reg.step = -1; render(true); return;
    case 'street-manual': S.reg.manualStreet = true; render(); document.getElementById('r-street').focus(); return;
    case 'street-list': S.reg.manualStreet = false; S.reg.street = ''; render(); document.getElementById('r-street').focus(); return;
    case 'to-privacy': { const er = validateReg(); S.reg.errors = er; if (Object.keys(er).length) { render(); focusErr(); return; } S.reg.step = 2; render(true); window.scrollTo({ top: 0 }); return; }
    case 'toggle-pv': S.reg.showPv = !S.reg.showPv; render(); return;
    case 'submit-reg': submitReg(); return;
    case 'preq-next': {
      const r = S.preq, er = {};
      if (!r.name.trim()) er.name = 'צריך למלא שם'; if (dig(r.phone).length < 9) er.phone = 'צריך מספר טלפון מלא'; if (!r.addr.trim()) er.addr = 'צריך כתובת למשלוח';
      const sale = shopOn('print');
      if (sale && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((r.email || '').trim())) er.email = 'צריך כתובת מייל מלאה'; if (sale && !r.agree) er.agree = 'צריך לאשר את התנאים לפני ההזמנה';
      r.errors = er; if (Object.keys(er).length) { render(); focusErr(); return; }
      if (!(await needHuman())) return;
      r.busy = true; render();
      try { await api.submitPrintOrder({ name: r.name.trim(), phone: r.phone.trim(), address: r.addr.trim(), copies: +r.copies || 1, ...(sale ? { email: r.email.trim(), terms_version: SHOP_TERMS } : {}) }); r.done = true; } catch (er2) { fail(er2); }
      r.busy = false; render(true); window.scrollTo({ top: 0 }); return;
    }
    case 'biz-start': S.biz2.step = S.me.real ? 0 : -2; render(true); return;
    case 'biz-back': S.biz2.step = -1; S.biz2.errors = {}; render(true); return;
    case 'biz-next0': { const b = S.biz2, er = {}; if (!b.name.trim()) er.name = b.pro ? 'צריך למלא שם' : 'צריך למלא את שם העסק'; if (b.pro && !b.trade.trim()) er.trade = 'צריך לבחור או להקליד מקצוע'; if (!b.cat) er.cat = 'צריך לבחור תחום'; if (Object.keys(er).length) { b.errors = er; render(); focusErr(); return; } } S.biz2.errors = {}; S.biz2.step = 1; render(true); return;
    case 'biz-next1': if (S.biz2.pro && S.biz2.phone2.trim() && dig(S.biz2.phone2).length < 9 && dig(S.biz2.phone).length >= 9) { S.biz2.errors = { phone2: 'צריך מספר מלא, או להשאיר ריק' }; render(); focusErr(); return; }
      if (dig(S.biz2.phone).length < 9) { S.biz2.errors = { phone: 'צריך מספר טלפון מלא' }; render(); focusErr(); return; }
      if (S.biz2.web && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(S.biz2.web.trim())) { S.biz2.errors = { web: 'כתובת אתר צריכה להתחיל ב-https://' }; render(); focusErr(); return; } S.biz2.errors = {}; S.biz2.step = 2; render(true); return;
    case 'to-pay': submitBiz(); return;
    case 'edit': startEdit(); return;
    case 'ask-delete': S.my.confirmDelete = true; render(); return;
    case 'cancel-delete': S.my.confirmDelete = false; render(); return;
    case 'do-delete': await delSave({ del_at: new Date().toISOString() }, 'הבקשה נשלחה לאישור מנהל'); return;
    case 'undo-delete': await delSave({ del_at: null }, 'הבקשה בוטלה'); return;
    case 'del-num': {
      const ks = PHONES.map(x => x[0]).filter(k => (S.my.pick || {})[k] && S.my.family[k]);
      if (!ks.length) { toast('צריך לסמן לפחות מספר אחד'); return; }
      await delSave({ del_fields: (S.my.family.del_fields || []).concat(ks) }, 'הבקשה נשלחה לאישור מנהל'); return;
    }
    case 'del-num-cancel': await delSave({ del_fields: [] }, 'הבקשה בוטלה. בחרו שוב מי רואה את המספרים'); return;
    // ניהול
    case 'adm-retry': adminEnter(); return;
    case 'adm-refresh': a.busy = true; await adminReload(); a.busy = false; render(); toast('הנתונים עודכנו'); return;
    case 'mfa-verify': {
      const code = dig(a.code); if (code.length !== 6) { a.err = 'צריך 6 ספרות'; render(); focusErr(); return; }
      a.busy = true; a.err = ''; render();
      try { await api.mfaVerify(a.stage === 'enroll' ? a.enroll.factorId : a.factorId, code); a.code = ''; a.busy = false; await adminEnter(); }
      catch (er) { a.busy = false; a.err = api.friendly(er); render(); focusErr(); }
      return;
    }
    case 'fam-new': openFamSheet(null); return;
    case 'fam-save': saveFamSheet(); return;
    case 'exp-fams': exportFams(); return;
    case 'copy-mails': copyMails(); return;
    case 'copy-offers': copyMails('wants_offers'); return;
    case 'exp-biz': exportBiz(); return;
    case 'exp-orders': exportOrders(); return;
    case 'save-settings': { const data = JSON.parse(JSON.stringify(a.setForm)); adminDo(() => api.saveSettings(data), 'ההגדרות נשמרו').then(() => { S.settings = data; startTimers(); }); return; }
    case 'ad-save': {
      const f = a.adForm, er = {};
      if (!f.name.trim()) er.name = 'צריך שם מפרסם'; if (f.link && !safeUrl(f.link.trim())) er.link = 'קישור צריך להתחיל ב-https://';
      if (isMailAd(f) && !S.settings.contactEmail) er.mail = 'קודם ממלאים את המייל של האלפון, בלשונית "הגדרות"';
      if (!f.slots.length) { toast('צריך לבחור לפחות מקום אחד להצגה'); return; }
      f.errors = er; if (Object.keys(er).length) { render(); focusErr(); return; }
      adminDo(async () => {
        const image_path = f.file ? await api.upload(f.file, 'ads') : '';
        await api.adminInsert('ads', { name: f.name.trim(), line: f.line.trim(), phone: f.phone.trim(), link: f.link.trim(), image_path, slots: f.slots, active: true, starts: f.starts || null, ends: f.ends || null });
        a.adForm = null;
      }, 'הפרסומת עלתה').then(loadPublicMedia);
      return;
    }
    case 'admin-add': {
      const em = a.adminEmail.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast('צריך מייל תקין'); return; }
      adminDo(async () => { await api.addAdmin(em); a.adminEmail = ''; }, 'המנהל נוסף');
      return;
    }
    case 'print': {
      buildPrint(document.getElementById('pr-order').value);
      api.logAction('הפקת אלפון מודפס', '').catch(() => { });
      document.body.classList.add('allow-print'); window.print(); document.body.classList.remove('allow-print'); return;
    }
  }
  if (d.go !== undefined) { S.reg.step = +d.go; S.reg.errors = {}; render(true); window.scrollTo({ top: 0 }); return; }
  if (d.bgo !== undefined) { S.biz2.step = +d.bgo; S.biz2.errors = {}; render(true); return; }
});
document.addEventListener('click', e => { const c = e.target.closest('a[data-carry]'); if (c) { S.letter = ''; S.street = ''; } });

window.addEventListener('hashchange', () => { if (S.sheet) closeSheet(); render(true); onEnter(); window.scrollTo({ top: 0 }); });
window.addEventListener('offline', () => document.getElementById('offline').hidden = false);
window.addEventListener('online', () => document.getElementById('offline').hidden = true);

/* ---------- טעינת נתונים ציבוריים ---------- */
async function loadBiz() { try { S.biz = await api.businesses(); } catch (e) { } if (S.view === 'businesses' || (S.view === 'home' && norm(S.q))) render(); }
async function loadPublicMedia() {
  const [ads, hero] = await Promise.allSettled([api.ads(), api.hero()]);
  if (ads.status === 'fulfilled') S.ads = ads.value;
  if (hero.status === 'fulfilled') S.hero = hero.value;
  if (S.view !== 'admin-panel') render(); else renderFixedAds();
}
async function loadPublic() {
  const [st, letters] = await Promise.allSettled([api.settings(), api.letters()]);
  if (st.status === 'fulfilled') S.settings = Object.assign({}, DEF_SETTINGS, st.value, { printReq: Object.assign({}, DEF_SETTINGS.printReq, (st.value || {}).printReq) });
  if (st.status === 'fulfilled') { S.setLoaded = true; try { localStorage.setItem(SBKEY, modOn('shabbat') ? '1' : '0'); } catch (e) { } }
  if (letters.status === 'fulfilled') S.letters = letters.value.letters || [];
  startTimers();
  await Promise.allSettled([loadBiz(), loadPublicMedia()]);
  if (S.view !== 'admin-panel') render();
}

/* החלפת תמונות ובאנרים לפי ההגדרות */
function startTimers() {
  clearInterval(startTimers.h); clearInterval(startTimers.a);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  startTimers.h = setInterval(() => { if (!S.heroPaused) heroGo(1); }, Math.max(3, +S.settings.heroSeconds || 120) * 1000);
  startTimers.a = setInterval(() => {
    if (S.ads.length < 2) return;
    S.adIdx = (S.adIdx + 1) % 1000; renderFixedAds();
    const x = document.querySelector('.ad-a'); if (x) { const n = AD_A(); if (n) x.outerHTML = n; }
    const y = document.querySelector('.ad-b'); if (y) { const n = AD_B(); if (n) y.outerHTML = n; }
  }, Math.max(3, +S.settings.adSeconds || 8) * 1000);
}

/* רחובות רכסים מהמאגר הרשמי: "רשימת רחובות בישראל" (למ"ס) ב-data.gov.il */
async function loadStreets() {
  const url = 'https://data.gov.il/api/3/action/datastore_search?resource_id=a7296d1a-f8c9-4b70-96c2-6ebb4352f8e3&limit=1000&q=' + encodeURIComponent(JSON.stringify({ 'שם_ישוב': 'רכסים' }));
  try {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
    const j = await (await fetch(url, { signal: ctl.signal })).json();
    const list = [...new Set(j.result.records.filter(r => String(r['שם_ישוב']).trim() === 'רכסים').map(r => String(r['שם_רחוב']).trim()).filter(n => n && n !== 'רכסים').concat(EXTRA_STREETS))].sort((a, b) => a.localeCompare(b, 'he'));
    if (list.length <= EXTRA_STREETS.length) throw new Error('empty');
    S.streets = { list, src: 'official', status: `${list.length} רחובות ברשימה. הרחוב לא מופיע? כותבים את השם וממשיכים.` };
  } catch (_) {
    S.streets = { list: STREETS.concat(EXTRA_STREETS), src: 'local', status: 'מוצגת רשימה חלקית. הרחוב לא מופיע? כותבים את השם וממשיכים.' };
  }
  if (S.view === 'register' && S.reg.step === 1 && !S.reg.manualStreet) {
    const dl = document.getElementById('street-list'), h = document.getElementById('r-street-h');
    if (dl) dl.innerHTML = S.streets.list.map(x => `<option value="${esc(x)}">`).join(''); if (h) h.textContent = S.streets.status;
  }
}

/* ---------- הפעלה ---------- */
(async function boot() {
  if (!api.live) document.getElementById('demo-bar').hidden = false;
  if (api.broken) { document.getElementById('app').innerHTML = `<div class="wrap page"><div class="empty">${ic('alert')}<b>לא הצלחנו להתחבר לשרת</b><span class="muted">בדקו את החיבור לאינטרנט ורעננו את הדף.</span></div></div>`; return; }
  try { await api.init(); } catch (e) { }
  await refreshMe();
  const back = sessionStorage.getItem('alfon-after-login');
  if (back && S.me.real) { sessionStorage.removeItem('alfon-after-login'); history.replaceState(null, '', location.pathname + back); }
  if (S.me.real) await loadMy();
  render(); onEnter();
  loadPublic(); loadStreets();
})();
