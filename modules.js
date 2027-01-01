/* אלפון רכסים, שלב 2: בעלי מקצוע, גמ"חים, בתי כנסת ומספרים חשובים.
   נטען אחרי app.js ומשתמש בעזרים שלו (S, api, render, esc, ic ועוד). */
(function () {
  /* ---------- רשימות קבועות ---------- */
  const GM_CATS = [['simcha', 'ציוד לשמחות', 'star'], ['tables', 'שולחנות וכיסאות', 'grid'], ['tools', 'כלי עבודה', 'wrench'], ['medical', 'ציוד רפואי', 'plus'], ['baby', 'ציוד לתינוקות', 'users'], ['books', 'ספרים וספרי קודש', 'book'], ['home', 'ציוד לבית', 'home'], ['trips', 'ציוד לטיולים', 'nav'], ['loans', 'הלוואות', 'lock'], ['hosting', 'ציוד לאירוח', 'cart'], ['general', 'השאלת ציוד כללי', 'store'], ['tzedek', 'מורי צדק', 'user'], ['other', 'גמ"חים נוספים', 'hand']];
  const GM_COLORS = [['#D8EAF7', '#14598F'], ['#E3F0FA', '#103B70'], ['#E3F0FA', '#1768A5'], ['#E3F0FA', '#103B70'], ['#E3F0FA', '#1768A5'], ['#E3F0FA', '#103B70']];
  const GM_OTHER = GM_CATS[GM_CATS.length - 1], isTz = g => g.cat === 'tzedek', isHo = s => s.kind === 'horaa';
  const gmName = k => (GM_CATS.find(c => c[0] === k) || GM_OTHER)[1];
  const gmTint = k => { const i = Math.max(0, GM_CATS.findIndex(c => c[0] === k)); const c = GM_COLORS[i % GM_COLORS.length]; return `style="--tbg:${c[0]};--tic:${c[1]}"`; };
  const NUSACH = [['ashkenaz', 'אשכנז'], ['sfard', 'ספרד'], ['edot', 'עדות המזרח'], ['teiman', 'תימני'], ['other', 'אחר']];
  const nusName = k => (NUSACH.find(n => n[0] === k) || ['', ''])[1];
  const PRAYERS = [['שחרית', 'שחרית'], ['מנחה', 'מנחה'], ['ערבית', 'ערבית']];
  const NUM_CATS = [['emergency', 'מוקדי חירום והצלה'], ['council', 'מועצה מקומית ומוקד'], ['hmo', 'קופות חולים ומרפאות'], ['pharmacy', 'בתי מרקחת'], ['transport', 'תחבורה ציבורית'], ['education', 'מוסדות חינוך'], ['welfare', 'רווחה'], ['religion', 'מועצה דתית ושירותי דת'], ['mikveh', 'מקוואות'], ['post', 'דואר'], ['infra', 'תשתיות'], ['chesed', 'ארגוני חסד'], ['other', 'שונות']];
  const numCatName = k => (NUM_CATS.find(c => c[0] === k) || NUM_CATS[12])[1];

  /* ---------- מצב ---------- */
  const M = window.M2 = {
    gm: [], sh: [], nums: [], loaded: false,
    gmCat: 'all', gmQ: '', shQ: '', shKind: 'shul', shNus: '', shPray: '', numQ: '', proQ: '', proTrade: 'all', proEm: false,
    form: null, formT: '', errors: {}, busy: false, done: '', mine: {}, edit: null, admF: { gmachim: 'all', synagogues: 'all' }
  };

  async function loadCommunity() {
    const [g, s, n] = await Promise.allSettled([api.gmachim(), api.synagogues(), api.numbers()]);
    if (g.status === 'fulfilled') M.gm = g.value || [];
    if (s.status === 'fulfilled') M.sh = s.value || [];
    if (n.status === 'fulfilled') M.nums = n.value || [];
    M.loaded = true;
    if (['shuls', 'gmachim', 'numbers', 'minyan'].includes(S.view)) render();
    else if (S.view === 'home') paintHome();
  }
  window.loadCommunity = loadCommunity;

  /* ---------- עזרים ---------- */
  const upd = d => d ? `<span class="upd">${ic('clock')}עודכן ${esc(fmtDate(d))}</span>` : '';
  const telBtn = (p, name) => p ? `<a class="call" href="tel:${dig(p)}" aria-label="חיוג אל ${esc(name)}">${ic('phone')}</a>` : '';
  const navBtn = a => a ? `<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a + (/רכסים/.test(a) ? '' : ', רכסים'))}" target="_blank" rel="noopener">${ic('nav')}ניווט</a>` : '';
  // רצף של שעות ומספרים מוצג משמאל לימין, כדי ש"6:15, 7:30" לא יתהפך
  const ltr = s => s.replace(/\d[\d:.,\- –]*\d|\d/g, m => `<bdi dir="ltr">${m.trim()}</bdi>${/\s$/.test(m) ? ' ' : ''}`);
  const lines = t => ltr(esc(t)).replace(/\n/g, '<br>');
  const soonPage = (title, art) => `${pageBanner(title, 'החלק הזה עוד בהכנה.', art)}<div class="wrap"><div class="empty">${ic('clock')}<b>בקרוב באלפון</b><span class="muted">אנחנו אוספים ובודקים את המידע לפני שמפרסמים אותו.</span><a class="btn" href="#home">לעמוד הבית</a></div></div>`;
  const ART_HAND = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C40 70 90 66 150 72 V84z" fill="#A9CFEA"/><path d="M75 30c-5-7-16-5-16 3 0 7 9 12 16 18 7-6 16-11 16-18 0-8-11-10-16-3z" fill="#F58A18"/><path d="M28 62h14l16 10h22a7 7 0 0 0 0-14H66" fill="none" stroke="#103B70" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 78h38l28-18a7 7 0 0 0-9-11l-19 11" fill="none" stroke="#1768A5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ART_SHUL = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C40 70 90 66 150 72 V84z" fill="#A9CFEA"/><g transform="translate(45 14)"><path d="M0 64V28L30 6l30 22v36z" fill="#fff" stroke="#103B70" stroke-width="2"/><path d="M30 6 0 28h60z" fill="#F58A18"/><path d="M22 64V46a8 8 0 0 1 16 0v18" fill="#D8EAF7" stroke="#103B70" stroke-width="2"/><path d="M30 22l4 7h-8z" fill="#1768A5"/><circle cx="12" cy="40" r="4" fill="#D8EAF7"/><circle cx="48" cy="40" r="4" fill="#D8EAF7"/></g></svg>`;
  const ART_PHONE = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C40 70 90 66 150 72 V84z" fill="#A9CFEA"/><rect x="58" y="10" width="36" height="62" rx="7" fill="#fff" stroke="#103B70" stroke-width="2"/><rect x="64" y="20" width="24" height="36" rx="2" fill="#D8EAF7"/><circle cx="76" cy="64" r="3" fill="#1768A5"/><path d="M104 26a14 14 0 0 1 0 20M110 20a22 22 0 0 1 0 32" fill="none" stroke="#F58A18" stroke-width="3" stroke-linecap="round"/></svg>`;
  const ART_TOOLS = `<svg class="art" viewBox="0 0 150 84" aria-hidden="true"><path d="M0 84 C40 70 90 66 150 72 V84z" fill="#A9CFEA"/><g transform="translate(40 8)"><path d="M14 54 44 24" stroke="#103B70" stroke-width="7" stroke-linecap="round"/><path d="M40 10a12 12 0 0 0 14 16l-6 6-10-2-2-10z" fill="#1768A5"/><rect x="50" y="34" width="26" height="26" rx="4" fill="#F58A18"/><path d="M56 40h14M56 47h14M56 54h9" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g></svg>`;

  /* ================= בעלי מקצוע ================= */
  function vPros() {
    if (!modOn('pros')) return soonPage('בעלי מקצוע', ART_TOOLS);
    const nq = norm(M.proQ);
    const pros = S.biz.filter(b => b.cat === 'pro');
    const list = pros.filter(b => (M.proTrade === 'all' || norm(b.trade) === norm(M.proTrade)) && (!M.proEm || b.emergency) && matchBiz(b, nq))
      .sort((a, b) => (b.sponsored - a.sponsored) || (b.emergency - a.emergency) || a.name.localeCompare(b.name, 'he'));
    const used = new Set(pros.map(b => b.trade).filter(Boolean));
    const trades = TRADES.concat([...used].filter(t => !TRADES.includes(t)));
    return `${pageBanner('בעלי מקצוע', 'חשמלאים, אינסטלטורים, טכנאים ועוד. כולם מאושרים על ידי מנהלי האלפון.', ART_TOOLS)}<div class="wrap">
    <div class="search" style="max-width:760px"><label class="sr" for="pq">חיפוש בעל מקצוע</label>${ic('search')}<input id="pq" type="search" placeholder="מקצוע, שם או אזור…" value="${esc(M.proQ)}" autocomplete="off"></div>
    <div class="chips" role="group" aria-label="סוג המקצוע"><button type="button" class="chip" data-trade="all" aria-pressed="${M.proTrade === 'all'}">הכל</button>${trades.map(t => `<button type="button" class="chip" data-trade="${esc(t)}" aria-pressed="${M.proTrade === t}">${esc(t)}</button>`).join('')}</div>
    <label class="check" style="margin-top:4px"><input type="checkbox" id="pro-em" ${M.proEm ? 'checked' : ''}><span><b>רק זמינים לשירות חירום</b><br><span class="small muted">לפי מה שבעל המקצוע מסר ואושר.</span></span></label>
    <section class="section" aria-label="בעלי מקצוע"><div class="section-head"><h2>${M.proTrade === 'all' ? 'כל בעלי המקצוע' : esc(M.proTrade)}</h2><span class="count" aria-live="polite">${list.length} תוצאות</span></div>
    ${list.length ? `<div class="bgrid">${list.map(b => bizCard(b, M.proQ)).join('')}</div>` : `<div class="empty">${ic('wrench')}<b>${pros.length ? 'לא נמצאו בעלי מקצוע לפי הסינון' : 'עוד אין בעלי מקצוע באלפון'}</b><span class="muted">${pros.length ? 'אפשר לבחור "הכל" או לחפש מילה אחרת.' : 'אתם בעלי מקצוע? אפשר להיות הראשונים, בחינם.'}</span>${pros.length ? '<button type="button" class="btn" data-trade="all">הכל</button>' : '<a class="btn primary" href="#add-pro">להצטרפות בחינם</a>'}</div>`}</section>
    <div class="cta"><div><h3>אתם בעלי מקצוע?</h3><p class="muted" style="margin:4px 0 0">מצטרפים בחינם, והתושבים מוצאים אתכם לפי המקצוע.</p></div><a class="btn primary" href="#add-pro">להצטרפות בחינם</a></div></div>`;
  }

  /* ================= גמ"חים ================= */
  const matchGm = (g, nq) => !nq || [g.name, g.descr, g.contact_name, g.address, g.hours, gmName(g.cat)].some(h => norm(h).includes(nq));
  function gmCard(g, q = '') {
    if (g.id) REC['g:' + g.id] = g;
    const chips = [g.deposit ? 'נדרש פיקדון' : '', g.coordinate ? 'בתיאום מראש' : ''].filter(Boolean).map(c => `<span class="spb">${c}</span>`).join('');
    return `<article class="mcard"><div class="bimg" aria-hidden="true" ${gmTint(g.cat)}><span style="color:var(--tic)">${ic((GM_CATS.find(c => c[0] === g.cat) || GM_OTHER)[2])}</span></div>
      <div><div class="nm">${hl(g.name, q)}</div><div class="role">${isTz(g) ? 'מורה צדק' : esc(gmName(g.cat))}${g.address ? ' · ' + esc(g.address) : ''}</div>
      ${g.descr ? `<p>${lines(g.descr)}</p>` : ''}</div>
      <dl class="mini-kv">${g.contact_name ? `<dt>איש קשר</dt><dd>${esc(g.contact_name)}</dd>` : ''}${g.hours ? `<dt>שעות</dt><dd>${lines(g.hours)}</dd>` : ''}${g.terms ? `<dt>תנאי השאלה</dt><dd>${lines(g.terms)}</dd>` : ''}${g.phone ? `<dt>טלפון</dt><dd><bdi>${esc(g.phone)}</bdi></dd>` : ''}</dl>
      <div class="badges">${chips}${upd(g.updated_at)}</div>
      ${telBtn(g.phone, g.name)}<div class="acts">${navBtn(g.address)}${g.id ? starBtn('g:' + g.id, g.name) + moreBtn('g:' + g.id, g.name) : ''}</div></article>`;
  }
  function vGmachim() {
    if (!modOn('gmachim')) return soonPage('גמ"חים ושירותים', ART_HAND);
    const nq = norm(M.gmQ);
    const list = M.gm.filter(g => (M.gmCat === 'all' || g.cat === M.gmCat) && matchGm(g, nq));
    return `${pageBanner('גמ"חים ושירותים', 'כל הגמ"חים של רכסים, במקום אחד.', ART_HAND)}<div class="wrap">
    <div class="search" style="max-width:760px"><label class="sr" for="gq">חיפוש גמ&quot;ח</label>${ic('search')}<input id="gq" type="search" placeholder="${M.gmCat === 'tzedek' ? 'שם הרב, קהילה או כתובת…' : 'מה צריך להשאיל? למשל: עגלה, שולחנות…'}" value="${esc(M.gmQ)}" autocomplete="off"></div>
    <div class="cats gm" role="group" aria-label="סוגי גמ&quot;חים"><button type="button" class="cat" data-gcat="all" style="--tbg:#D8EAF7;--tic:#103B70" aria-pressed="${M.gmCat === 'all'}">${ic('grid')}הכל</button>${GM_CATS.map(([k, l, i]) => `<button type="button" class="cat" data-gcat="${k}" ${gmTint(k)} aria-pressed="${M.gmCat === k}">${ic(i)}${l}</button>`).join('')}</div>
    <section class="section" aria-label="גמ&quot;חים"><div class="section-head"><h2>${M.gmCat === 'all' ? 'כל הגמ"חים' : esc(gmName(M.gmCat))}</h2><span class="count" aria-live="polite">${list.length} ${M.gmCat === 'tzedek' ? 'מורי צדק' : 'גמ"חים'}</span></div>
    ${!M.loaded ? `<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div>` : list.length ? `<div class="bgrid">${list.map(g => gmCard(g, M.gmQ)).join('')}</div>` : `<div class="empty">${ic('hand')}<b>${M.gmCat === 'tzedek' && !M.gmQ ? 'עוד אין מורי צדק באלפון' : M.gm.length ? 'לא נמצאו גמ"חים לפי הסינון' : 'עוד אין גמ"חים באלפון'}</b><span class="muted">${M.gmCat === 'tzedek' && !M.gmQ ? 'אפשר להוסיף, והפרטים יופיעו אחרי אישור.' : M.gm.length ? 'אפשר לבחור "הכל" או לחפש מילה אחרת.' : 'יש לכם גמ"ח? אפשר להוסיף אותו, והוא יופיע אחרי אישור.'}</span>${M.gmCat === 'tzedek' && !M.gmQ ? '<a class="btn primary" href="#add-gmach" data-m-pre="tzedek">הוספת מורה צדק</a>' : M.gm.length ? '<button type="button" class="btn" data-gcat="all">הכל</button>' : '<a class="btn primary" href="#add-gmach">הוספת גמ"ח</a>'}</div>`}</section>
    <div class="cta"><div><h3>${M.gmCat === 'tzedek' ? 'להוספת מורה צדק' : 'יש לכם גמ"ח?'}</h3><p class="muted" style="margin:4px 0 0">מוסיפים או מעדכנים פרטים. כל שינוי עובר אישור מנהל.</p></div><a class="btn primary" href="#add-gmach" ${M.gmCat === 'tzedek' ? 'data-m-pre="tzedek"' : ''}>הוספה ועדכון</a></div></div>`;
  }

  /* ================= בתי כנסת ================= */
  const matchSh = (s, nq) => !nq || [isHo(s) ? 'בית הוראה' : '', s.name, s.hood, s.address, s.community, nusName(s.nusach), s.minyanim, s.shiurim].some(h => norm(h).includes(nq));
  function shCard(s, q = '') {
    if (s.id) REC['s:' + s.id] = s;
    const img = s.image_url ? `<div class="bimg"><img src="${esc(s.image_url)}" alt="" loading="lazy"></div>` : `<div class="bimg" aria-hidden="true" style="--tbg:#E3F0FA;--tic:#103B70"><span style="color:var(--tic)">${ic('shul')}</span></div>`;
    const ho = isHo(s), sub = [ho ? 'בית הוראה' : '', nusName(s.nusach) ? 'נוסח ' + nusName(s.nusach) : '', s.hood, s.address].filter(Boolean).map(esc).join(' · ');
    return `<article class="mcard">${img}<div><div class="nm">${hl(s.name, q)}</div>${sub ? `<div class="role">${sub}</div>` : ''}${s.community ? `<p>${esc(s.community)}</p>` : ''}</div>
      <dl class="mini-kv">${s.hours ? `<dt>ימים ושעות</dt><dd>${lines(s.hours)}</dd>` : ''}${s.times_week ? `<dt>תפילות בחול</dt><dd>${lines(s.times_week)}</dd>` : ''}${s.times_shabbat ? `<dt>תפילות בשבת</dt><dd>${lines(s.times_shabbat)}</dd>` : ''}${s.minyanim ? `<dt>מניינים נוספים</dt><dd>${lines(s.minyanim)}</dd>` : ''}${s.shiurim ? `<dt>שיעורי תורה</dt><dd>${lines(s.shiurim)}</dd>` : ''}${s.access ? `<dt>נגישות</dt><dd>${esc(s.access)}</dd>` : ''}${s.gabbai_name || s.gabbai_phone ? `<dt>${ho ? 'מענה' : 'גבאי'}</dt><dd>${esc(s.gabbai_name)}${s.gabbai_phone ? `${s.gabbai_name ? ' · ' : ''}<bdi>${esc(s.gabbai_phone)}</bdi>` : ''}</dd>` : ''}</dl>
      <div class="badges">${upd(s.updated_at)}</div>
      ${telBtn(s.gabbai_phone, ho ? s.name : 'הגבאי של ' + s.name)}<div class="acts">${navBtn(s.address)}${s.id ? starBtn('s:' + s.id, s.name) + moreBtn('s:' + s.id, s.name) : ''}</div></article>`;
  }
  function vShuls() {
    if (!modOn('shuls')) return soonPage('בתי כנסת', ART_SHUL);
    const nq = norm(M.shQ);
    const ho = M.shKind === 'horaa', all = M.sh.filter(s => isHo(s) === ho), list = all.filter(s => matchSh(s, nq) && (ho || ((!M.shNus || s.nusach === M.shNus) && (!M.shPray || [s.times_week, s.times_shabbat, s.minyanim].some(t => (t || '').includes(M.shPray))))));
    return `${ho ? pageBanner('בתי הוראה', 'איפה אפשר לשאול ברכסים, באילו ימים ובאילו שעות.', ART_SHUL) : pageBanner('בתי כנסת', 'בתי כנסת ובתי מדרש ברכסים, עם זמני התפילות.', ART_SHUL)}<div class="wrap">
    <div class="seg" role="group" aria-label="מה להציג" style="margin-bottom:16px">${[['shul', 'בתי כנסת'], ['horaa', 'בתי הוראה']].map(([k, l]) => `<button type="button" data-shkind="${k}" aria-pressed="${M.shKind === k}">${l}</button>`).join('')}</div>
    <div class="search" style="max-width:760px"><label class="sr" for="sq">חיפוש ${ho ? 'בית הוראה' : 'בית כנסת'}</label>${ic('search')}<input id="sq" type="search" placeholder="שם, שכונה או קהילה…" value="${esc(M.shQ)}" autocomplete="off"></div>
    ${ho ? '' : `<div class="two" style="max-width:760px"><div class="f"><label for="sh-nus">נוסח</label><select id="sh-nus"><option value="">כל הנוסחים</option>${NUSACH.map(([k, l]) => `<option value="${k}" ${M.shNus === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="f"><label for="sh-pray">תפילה</label><select id="sh-pray"><option value="">כל התפילות</option>${PRAYERS.map(([k, l]) => `<option value="${k}" ${M.shPray === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>`}
    <section class="section" aria-label="${ho ? 'בתי הוראה' : 'בתי כנסת'}"><div class="section-head"><h2>${ho ? 'בתי ההוראה' : 'בתי הכנסת'}</h2><span class="count" aria-live="polite">${list.length} ${ho ? 'בתי הוראה' : 'בתי כנסת'}</span></div>
    ${!M.loaded ? `<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div>` : list.length ? `<div class="bgrid">${list.map(s => shCard(s, M.shQ)).join('')}</div>` : `<div class="empty">${ic('shul')}<b>${all.length ? `לא נמצאו ${ho ? 'בתי הוראה' : 'בתי כנסת'} לפי הסינון` : `עוד אין ${ho ? 'בתי הוראה' : 'בתי כנסת'} באלפון`}</b><span class="muted">${all.length ? 'אפשר לנקות את הסינון.' : ho ? 'אפשר להוסיף בית הוראה, והוא יופיע אחרי אישור.' : 'גבאים יכולים להוסיף את בית הכנסת, והוא יופיע אחרי אישור.'}</span>${all.length ? '<button type="button" class="btn" data-m-act="sh-clear">ניקוי הסינון</button>' : `<a class="btn primary" href="#add-shul" data-m-pre="${M.shKind}">${ho ? 'הוספת בית הוראה' : 'הוספת בית כנסת'}</a>`}</div>`}</section>
    <p class="small muted">${ho ? 'הימים והשעות נמסרים על ידי בתי ההוראה. כדאי לוודא לפני שמגיעים, במיוחד בחגים ובבין הזמנים.' : 'זמני התפילות נמסרים על ידי הגבאים. כדאי לוודא מול בית הכנסת, במיוחד בחגים ובזמנים מיוחדים.'}</p>
    <div class="cta"><div><h3>${ho ? 'מכירים בית הוראה שחסר כאן?' : 'גבאי בית כנסת?'}</h3><p class="muted" style="margin:4px 0 0">${ho ? 'מוסיפים אותו עם הימים, השעות והכתובת.' : 'מוסיפים את בית הכנסת ומעדכנים זמני תפילות בכל עת.'}</p></div><a class="btn primary" href="#add-shul" data-m-pre="${M.shKind}">הוספה ועדכון</a></div></div>`;
  }

  /* ================= מספרים חשובים ================= */
  const matchNum = (n, nq) => !nq || [n.name, n.note, n.phone, numCatName(n.cat)].some(h => norm(h).includes(nq));
  const numRow = (n, q = '') => `<div class="numrow"><div><b>${hl(n.name, q)}</b>${n.note ? `<div class="small muted">${esc(n.note)}</div>` : ''}${n.verified_at ? `<div class="small muted">${ic('check', 'style="width:14px;height:14px;vertical-align:-2px"')} נבדק ${esc(fmtDate(n.verified_at))}</div>` : ''}</div><a class="numcall" href="tel:${dig(n.phone)}" aria-label="חיוג אל ${esc(n.name)}, ${esc(n.phone)}">${ic('phone')}<bdi>${esc(n.phone)}</bdi></a></div>`;
  function vNumbers() {
    if (!modOn('numbers')) return soonPage('מספרים חשובים', ART_PHONE);
    const nq = norm(M.numQ);
    const list = M.nums.filter(n => matchNum(n, nq));
    const groups = NUM_CATS.map(([k, l]) => [l, list.filter(n => n.cat === k)]).filter(g => g[1].length);
    return `${pageBanner('מספרים חשובים', 'חיוג מהיר לשירותים ולמוקדים, בלחיצה אחת.', ART_PHONE)}<div class="wrap" style="max-width:860px">
    <div class="note wait" style="margin-bottom:16px">${ic('alert')}<div><b>במקרה חירום מתקשרים מיד למוקד החירום.</b> המספרים כאן נבדקים מול מקורות רשמיים, וליד כל מספר מופיע מתי נבדק.</div></div>
    <div class="search"><label class="sr" for="nq">חיפוש מספר</label>${ic('search')}<input id="nq" type="search" placeholder="מה מחפשים? למשל: מועצה, קופת חולים…" value="${esc(M.numQ)}" autocomplete="off"></div>
    ${!M.loaded ? `<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div>` : groups.length ? groups.map(([l, items]) => `<section class="section numgroup" aria-label="${esc(l)}"><h2>${esc(l)}</h2><div class="numlist">${items.map(n => numRow(n, M.numQ)).join('')}</div></section>`).join('') : `<div class="empty">${ic('phone')}<b>${M.nums.length ? 'לא נמצא מספר כזה' : 'הרשימה בהכנה'}</b><span class="muted">${M.nums.length ? 'אפשר לחפש מילה אחרת.' : 'המספרים נבדקים מול מקורות רשמיים לפני שהם מתפרסמים.'}</span></div>`}</div>`;
  }

  /* ================= הוספה ועדכון על ידי הציבור ================= */
  const KIND_F = ['kind', 'מה מוסיפים?', 'select', { opts: [['shul', 'בית כנסת'], ['horaa', 'בית הוראה']] }];
  const GM_FIELDS = [
    ['name', 'שם הגמ"ח', 'text', { max: 60, req: true }], ['cat', 'סוג השירות', 'select', { opts: GM_CATS.map(c => [c[0], c[1]]) }],
    ['descr', 'פירוט הציוד או השירות', 'area', { max: 300 }], ['contact_name', 'איש קשר', 'text', { max: 40 }],
    ['phone', 'טלפון', 'tel', { max: 20 }], ['show_phone', 'אני מסכים שהטלפון יוצג באתר', 'check', { hint: 'בלי סימון, הטלפון נשמר רק אצל המנהלים.' }],
    ['address', 'כתובת', 'text', { max: 80 }], ['hours', 'שעות פעילות', 'text', { max: 120, ph: 'למשל: א-ה 20:00-21:30' }],
    ['terms', 'תנאי השאלה', 'area', { max: 300 }], ['deposit', 'נדרש פיקדון', 'check', {}], ['coordinate', 'נדרש תיאום מראש', 'check', {}]];
  const SH_FIELDS = [
    KIND_F, ['name', 'שם בית הכנסת', 'text', { max: 60, req: true }], ['nusach', 'נוסח התפילה', 'select', { opts: [['', 'לא צוין']].concat(NUSACH) }],
    ['address', 'כתובת', 'text', { max: 80 }], ['hood', 'שכונה', 'text', { max: 40 }], ['community', 'שם הקהילה', 'text', { max: 60 }],
    ['times_week', 'זמני תפילות בימות החול', 'area', { max: 400, ph: 'למשל:\nשחרית 6:15, 7:30\nמנחה 13:30\nערבית 20:00' }],
    ['times_shabbat', 'זמני תפילות בשבת', 'area', { max: 400 }], ['minyanim', 'מניינים נוספים', 'area', { max: 400 }],
    ['shiurim', 'שיעורי תורה', 'area', { max: 400 }], ['access', 'מידע על נגישות', 'text', { max: 200, ph: 'למשל: כניסה ללא מדרגות, עזרת נשים בקומה א' }],
    ['gabbai_name', 'שם הגבאי', 'text', { max: 40 }], ['gabbai_phone', 'טלפון הגבאי', 'tel', { max: 20 }],
    ['show_gabbai', 'הגבאי מסכים שהשם והטלפון יוצגו באתר', 'check', { hint: 'בלי סימון, הפרטים נשמרים רק אצל המנהלים.' }], ['image', 'תמונה של בית הכנסת', 'file', {}]];
  const NUM_FIELDS = [
    ['cat', 'קטגוריה', 'select', { opts: NUM_CATS }], ['name', 'שם', 'text', { max: 60, req: true }], ['phone', 'מספר טלפון', 'tel', { max: 20, req: true }],
    ['note', 'הערה', 'text', { max: 120, ph: 'למשל: זמין 24 שעות' }], ['verified_at', 'תאריך בדיקה מול מקור רשמי', 'date', {}], ['sort', 'סדר הופעה', 'number', {}]];
  const HO_FIELDS = [
    KIND_F, ['name', 'שם בית ההוראה', 'text', { max: 60, req: true }], ['address', 'כתובת', 'text', { max: 80, req: true }], ['hood', 'שכונה או מיקום מדויק', 'text', { max: 40, ph: 'למשל: כניסה מהחצר' }],
    ['hours', 'ימים ושעות', 'area', { max: 400, req: true, ph: 'למשל:\nימים א-ה 20:00-22:00\nיום ו 10:00-12:00\nמוצאי שבת 20:30-22:00' }],
    ['community', 'קהילה או הערה', 'text', { max: 60 }], ['access', 'מידע על נגישות', 'text', { max: 200 }],
    ['gabbai_name', 'שם הרב או איש הקשר', 'text', { max: 40 }], ['gabbai_phone', 'טלפון', 'tel', { max: 20 }],
    ['show_gabbai', 'יש הסכמה שהשם והטלפון יוצגו באתר', 'check', { hint: 'בלי סימון, הפרטים נשמרים רק אצל המנהלים.' }], ['image', 'תמונה', 'file', {}]];
  const TZ_FIELDS = [
    GM_FIELDS[1], ['name', 'שם הרב', 'text', { max: 60, req: true }], ['descr', 'קהילה ופרטים נוספים', 'area', { max: 300 }],
    ['phone', 'טלפון', 'tel', { max: 20 }], ['show_phone', 'יש הסכמה שהטלפון יוצג באתר', 'check', { hint: 'בלי סימון, הטלפון נשמר רק אצל המנהלים.' }],
    ['address', 'כתובת', 'text', { max: 80 }], ['hours', 'ימים ושעות', 'text', { max: 120, ph: 'למשל: א-ה 20:00-21:30' }], ['coordinate', 'בתיאום מראש', 'check', {}]];
  const fieldsFor = (t, f) => t === 'gmachim' && isTz(f) ? TZ_FIELDS : t === 'synagogues' && isHo(f) ? HO_FIELDS : FIELDS_OF[t];
  const FIELDS_OF = { gmachim: GM_FIELDS, synagogues: SH_FIELDS, important_numbers: NUM_FIELDS };
  const BLANK = {
    gmachim: () => ({ name: '', cat: 'general', descr: '', contact_name: '', phone: '', show_phone: false, address: '', hours: '', terms: '', deposit: false, coordinate: false }),
    synagogues: () => ({ kind: 'shul', hours: '', name: '', nusach: '', address: '', hood: '', community: '', times_week: '', times_shabbat: '', minyanim: '', shiurim: '', access: '', gabbai_name: '', gabbai_phone: '', show_gabbai: false, image_path: '' }),
    important_numbers: () => ({ cat: 'emergency', name: '', phone: '', note: '', verified_at: '', sort: 0 })
  };

  function fieldsHtml(spec, f, e, pre) {
    return spec.map(([k, l, type, o]) => {
      const id = `${pre}-${k}`, inv = e[k] ? `aria-invalid="true" aria-describedby="${id}-e"` : '', er = err(e[k], id + '-e');
      if (type === 'check') return `<label class="check"><input type="checkbox" data-mfc="${k}" ${f[k] ? 'checked' : ''}><span><b>${l}</b>${o.hint ? `<br><span class="small muted">${o.hint}</span>` : ''}</span></label>`;
      if (type === 'select') return `<div class="f"><label for="${id}">${l}</label><select id="${id}" data-mf="${k}">${o.opts.map(([v, t]) => `<option value="${v}" ${String(f[k]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
      if (type === 'area') return `<div class="f"><label for="${id}">${l}${o.req ? '' : ' <span class="hint">(לא חובה)</span>'}</label><textarea id="${id}" data-mf="${k}" maxlength="${o.max}" rows="3" placeholder="${esc(o.ph || '')}" ${inv}>${esc(f[k])}</textarea>${er}</div>`;
      if (type === 'file') return `<div class="f"><label for="${id}">${l} <span class="hint">(לא חובה)</span></label><input id="${id}" type="file" data-mfile="1" accept="image/jpeg,image/png,image/webp" style="padding-top:12px" ${inv}><span class="hint">${M.file ? 'נבחר: ' + esc(M.file.name) : f.image_path ? 'יש תמונה. אפשר לבחור חדשה במקומה.' : 'JPG, PNG או WebP, עד 500KB.'}</span>${er}</div>`;
      const t = type === 'tel' ? 'type="text" inputmode="tel" dir="ltr"' : type === 'date' ? 'type="date"' : type === 'number' ? 'type="number" min="0" max="999"' : 'type="text"';
      return `<div class="f"><label for="${id}">${l}${o.req ? '' : ' <span class="hint">(לא חובה)</span>'}</label><input id="${id}" ${t} data-mf="${k}" ${o.max ? `maxlength="${o.max}"` : ''} placeholder="${esc(o.ph || '')}" value="${esc(f[k] == null ? '' : f[k])}" ${inv}>${er}</div>`;
    }).join('');
  }
  function validate(t, f) {
    const e = {};
    if (!String(f.name || '').trim()) e.name = 'צריך למלא שם';
    ['phone', 'gabbai_phone'].forEach(k => { if (f[k] && dig(f[k]).length < (t === 'important_numbers' ? 3 : 9)) e[k] = 'המספר לא מלא'; });
    if (t === 'important_numbers' && !dig(f.phone)) e.phone = 'צריך מספר טלפון';
    if (t === 'gmachim' && f.show_phone && !dig(f.phone)) e.phone = 'סימנתם שהטלפון יוצג, אבל לא מילאתם טלפון';
    if (t === 'synagogues' && isHo(f)) { if (!f.address.trim()) e.address = 'צריך למלא כתובת'; if (!f.hours.trim()) e.hours = 'צריך למלא ימים ושעות'; }
    if (t === 'synagogues' && f.show_gabbai && !dig(f.gabbai_phone) && !String(f.gabbai_name || '').trim()) e.gabbai_name = isHo(f) ? 'סימנתם שהפרטים יוצגו, אבל לא מילאתם אותם' : 'סימנתם שפרטי הגבאי יוצגו, אבל לא מילאתם אותם';
    return e;
  }
  function clean(t, f) {
    const row = {};
    Object.keys(BLANK[t]()).forEach(k => { let v = f[k]; if (typeof v === 'string') v = v.trim(); row[k] = v; });
    // שדות שלא שייכים לסוג שנבחר לא נשמרים
    if (t === 'synagogues') (isHo(row) ? ['nusach', 'times_week', 'times_shabbat', 'minyanim', 'shiurim'] : ['hours']).forEach(k => { row[k] = ''; });
    if (t === 'gmachim' && isTz(row)) Object.assign(row, { terms: '', deposit: false, contact_name: '' });
    if (t === 'important_numbers') { row.verified_at = row.verified_at || null; row.sort = +row.sort || 0; }
    return row;
  }
  async function loadMine(t) { try { M.mine[t] = await api.myRows(t); } catch (e) { M.mine[t] = []; } if (S.view === (t === 'gmachim' ? 'add-gmach' : 'add-shul')) render(); }

  function vAdd(t) {
    const isG = t === 'gmachim', title = isG ? 'הוספה ועדכון של גמ"ח או מורה צדק' : 'הוספה ועדכון של בית כנסת או בית הוראה', back = isG ? '#gmachim' : '#shuls';
    if (!S.me.real) return `<div class="wrap page"><div class="page-head"><h1>${title}</h1><p class="muted" style="margin:0">כדי שתוכלו לעדכן את הפרטים בהמשך, נכנסים פעם אחת עם המייל.</p></div>${loginBox('כניסה', 'נשלח אליכם קוד למייל. בלי סיסמה.')}</div>`;
    if (M.done === t) return `<div class="wrap page" style="max-width:720px"><div class="card"><h2>הפרטים נשלחו</h2><div class="note wait">${ic('clock')}<div><b>הם יופיעו באתר אחרי אישור מנהל.</b><br>שינוי של זמנים, שעות ופרטי קשר אחרי האישור מתעדכן מיד. שינוי של שם או כתובת עובר שוב לאישור.</div></div><div class="actions" style="justify-content:flex-start"><a class="btn" href="${back}">חזרה</a><button type="button" class="btn primary" data-m-act="add-another" data-t="${t}">הוספה נוספת</button></div></div></div>`;
    if (M.mine[t] === undefined) { M.mine[t] = null; loadMine(t); }
    if (!M.form || M.formT !== t) { M.form = BLANK[t](); if (M.pre) M.form[isG ? 'cat' : 'kind'] = M.pre; M.pre = ''; M.formT = t; M.errors = {}; M.file = null; }
    const mine = M.mine[t] || [];
    const myList = mine.length ? `<section class="card"><h2>מה שהוספתי</h2><div class="tbl">${mine.map(r => `<div class="trow"><div><b>${esc(r.name)}</b><div class="small muted">עודכן ${esc(fmtDate(r.updated_at))}</div></div>${stChip(r.status)}<div class="tacts"><button type="button" class="btn sm" data-m-act="my-edit" data-t="${t}" data-id="${r.id}">עריכה</button></div></div>`).join('')}</div></section>` : '';
    return `<div class="wrap page" style="max-width:820px"><div class="page-head"><h1>${title}</h1><p class="muted" style="margin:0">מחוברים בתור <bdi>${esc(S.me.email)}</bdi>. הפרטים יופיעו באתר אחרי אישור מנהל.</p></div>
    <div style="display:grid;gap:24px">${myList}
    <section class="card" aria-label="טופס"><h2>${M.form.id ? 'עריכת ' + esc(M.form.name || '') : (isG ? (isTz(M.form) ? 'מורה צדק חדש' : 'גמ"ח חדש') : isHo(M.form) ? 'בית הוראה חדש' : 'בית כנסת חדש')}</h2>${fieldsHtml(fieldsFor(t, M.form), M.form, M.errors, 'mf')}
      <div class="actions">${M.form.id ? `<button type="button" class="btn" data-m-act="form-reset" data-t="${t}">ביטול העריכה</button>` : `<a class="btn" href="${back}">חזרה</a>`}<button type="button" class="btn primary" data-m-act="form-send" data-t="${t}" ${M.busy ? 'disabled' : ''}>${M.busy ? 'שולח…' : M.form.id ? 'שמירת השינויים' : 'שליחה לאישור'}</button></div></section></div></div>`;
  }
  async function sendForm(t) {
    const f = M.form; M.errors = validate(t, f);
    if (Object.keys(M.errors).length) { render(); focusErr(); return; }
    M.busy = true; render();
    try {
      const row = clean(t, f);
      if (t === 'synagogues' && M.file) row.image_path = await api.upload(M.file, `shuls/${await api.uid()}`);
      if (f.id) await api.adminUpdate(t, f.id, row); else await api.submitRow(t, row);
      M.done = t; M.form = null; M.file = null; M.mine[t] = undefined; loadCommunity();
    } catch (e) { fail(e); }
    M.busy = false; render(true); window.scrollTo({ top: 0 });
  }

  /* ================= חיפוש מדף הבית ================= */
  window.moreResults = (nq, kind = 'services') => {
    if (!nq) return { count: 0, html: '' };
    const g = modOn('gmachim') ? M.gm.filter(x => (kind === 'services' || (kind === 'info' && isTz(x))) && matchGm(x, nq)) : [];
    const s = modOn('shuls') && kind === 'info' ? M.sh.filter(x => matchSh(x, nq)) : [];
    const n = modOn('numbers') && kind === 'info' ? M.nums.filter(x => matchNum(x, nq)) : [];
    const sec = (title, href, arr, fn, wrap) => arr.length ? `<div class="rgroup"><div class="section-head"><h3>${title} <span class="count">${arr.length}</span></h3>${arr.length > 4 ? `<a class="btn ghost sm" href="${href}" ${href === '#shuls' ? `data-shkind="${arr[0].kind || 'shul'}"` : ''}>לכולם</a>` : ''}</div><div class="${wrap}">${arr.slice(0, 4).map(x => fn(x, S.q)).join('')}</div></div>` : '';
    const t = kind === 'info' && window.infoTiles ? window.infoTiles(nq) : { n: 0, html: '' };
    return { count: t.n + g.length + s.length + n.length, html: t.html + sec(kind === 'info' ? 'מורי צדק' : 'גמ"חים', '#gmachim', g, gmCard, 'bgrid') + sec('בתי כנסת', '#shuls', s.filter(x => !isHo(x)), shCard, 'bgrid') + sec('בתי הוראה', '#shuls', s.filter(isHo), shCard, 'bgrid') + sec('מספרים חשובים', '#numbers', n, numRow, 'numlist') };
  };

  /* ================= ניהול ================= */
  const TNAME = { gmachim: 'גמ"ח', synagogues: 'בית כנסת', important_numbers: 'מספר' };
  const tName = (t, r) => t === 'synagogues' && isHo(r) ? 'בית הוראה' : t === 'gmachim' && isTz(r) ? 'מורה צדק' : TNAME[t];
  const shSub = r => isHo(r) ? 'בית הוראה' : nusName(r.nusach);
  function admList(t) {
    const d = A().data, rows = t === 'gmachim' ? d.gmachim : d.synagogues, F = M.admF[t];
    const list = rows.filter(r => F === 'all' || r.status === F);
    const isG = t === 'gmachim';
    return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2>${isG ? 'גמ"חים ומורי צדק' : 'בתי כנסת ובתי הוראה'} (${rows.length})</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-m-act="m-new" data-t="${t}">${ic('plus')}הוספה</button><button type="button" class="btn sm" data-m-act="m-export" data-t="${t}">ייצוא לאקסל</button></div></div>
    <div class="seg" role="group" aria-label="סינון">${[['all', 'הכל'], ['approved', 'מאושרים'], ['pending', 'ממתינים'], ['paused', 'מושהים'], ['rejected', 'נדחו']].map(([k, l]) => `<button type="button" data-madmf="${k}" data-t="${t}" aria-pressed="${F === k}">${l}</button>`).join('')}</div>
    <div class="tbl">${list.map(r => `<div class="trow biz"><div><b>${esc(r.name)}</b><div class="small muted">${isG ? esc(gmName(r.cat)) : esc(shSub(r) || 'נוסח לא צוין')}${r.address ? ' · ' + esc(r.address) : ''} · עודכן ${esc(fmtDate(r.updated_at))}</div>${ownerLine(A().data, r)}</div>${stChip(r.status)}
      <div class="tacts">${r.status !== 'approved' ? `<button type="button" class="btn primary sm" data-mstatus="approved" data-t="${t}" data-id="${r.id}">אישור</button>` : `<button type="button" class="btn sm" data-mstatus="paused" data-t="${t}" data-id="${r.id}">השהיה</button>`}${r.status === 'pending' ? `<button type="button" class="btn sm" data-mstatus="rejected" data-t="${t}" data-id="${r.id}">דחייה</button>` : ''}<button type="button" class="btn sm" data-m-act="m-edit" data-t="${t}" data-id="${r.id}">עריכה</button>${delBtn(t + ':' + r.id)}</div></div>`).join('') || `<p class="muted">אין ${isG ? 'גמ"חים' : 'בתי כנסת'} ברשימה הזו.</p>`}</div></section>`;
  }
  function admNumbers() {
    const d = A().data;
    return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2>מספרים חשובים (${d.numbers.length})</h2><button type="button" class="btn primary sm" data-m-act="m-new" data-t="important_numbers">${ic('plus')}הוספת מספר</button></div>
    <div class="note wait">${ic('alert')}<div><b>לפני פרסום, בודקים כל מספר מול מקור רשמי</b> (אתר המועצה, אתר קופת החולים וכדומה), ומעדכנים את תאריך הבדיקה.</div></div>
    <div class="tbl">${NUM_CATS.map(([k, l]) => { const items = d.numbers.filter(n => n.cat === k); return items.length ? `<h3 style="margin:16px 0 4px">${esc(l)}</h3>` + items.map(n => `<div class="trow"><div><b>${esc(n.name)}</b> · <bdi>${esc(n.phone)}</bdi><div class="small muted">${n.verified_at ? 'נבדק ' + esc(fmtDate(n.verified_at)) : '<b style="color:var(--bad,#B23A33)">לא סומן תאריך בדיקה</b>'}${n.note ? ' · ' + esc(n.note) : ''}</div></div><span></span><div class="tacts"><button type="button" class="btn sm" data-m-act="m-edit" data-t="important_numbers" data-id="${n.id}">עריכה</button>${delBtn('important_numbers:' + n.id)}</div></div>`).join('') : ''; }).join('') || '<p class="muted">עוד אין מספרים. כשהרשימה ריקה, מוצג באתר "הרשימה בהכנה".</p>'}</div></section>`;
  }
  function editSheet() {
    const s = M.edit; if (!s) return;
    S.sheet = 'mod';
    const statusSel = s.t === 'important_numbers' ? '' : `<div class="f"><label for="ms-status">סטטוס</label><select id="ms-status" data-mf="status">${[['approved', 'מאושר ומופיע'], ['pending', 'ממתין'], ['paused', 'מושהה'], ['rejected', 'נדחה']].map(([v, l]) => `<option value="${v}" ${s.f.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
    document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet wide" role="dialog" aria-modal="true" aria-labelledby="ms-t"><div class="grab" aria-hidden="true"></div><h2 id="ms-t">${s.f.id ? 'עריכת ' : 'הוספת '}${tName(s.t, s.f)}</h2>
      ${fieldsHtml(fieldsFor(s.t, s.f), s.f, s.errors || {}, 'ms')}${statusSel}
      <div class="foot"><button type="button" class="btn" data-act="close-sheet">ביטול</button><button type="button" class="btn primary" data-m-act="m-save">${s.f.id ? 'שמירה' : 'הוספה'}</button></div></div>`;
    const first = document.getElementById(s.focus || 'ms-' + FIELDS_OF[s.t][0][0]); if (first) first.focus();
  }
  function openEdit(t, id) {
    const d = A().data, src = id ? (t === 'gmachim' ? d.gmachim : t === 'synagogues' ? d.synagogues : d.numbers).find(x => x.id === id) : null;
    const f = Object.assign(BLANK[t](), { status: 'approved' }, src ? JSON.parse(JSON.stringify(src)) : {});
    if (f.verified_at === null) f.verified_at = '';
    M.edit = { t, f, errors: {} }; M.file = null; editSheet();
  }
  async function saveEdit() {
    const s = M.edit, er = validate(s.t, s.f);
    s.errors = er; if (Object.keys(er).length) { s.focus = 'ms-' + Object.keys(er)[0]; editSheet(); return; }
    const row = clean(s.t, s.f); if (s.t !== 'important_numbers') row.status = s.f.status || 'approved';
    const id = s.f.id, t = s.t, file = M.file;
    S.sheet = false; M.edit = null; M.file = null; document.getElementById('sheet-root').innerHTML = '';
    await adminDo(async () => {
      if (t === 'synagogues' && file) row.image_path = await api.upload(file, 'shuls/admin');
      if (id) await api.adminUpdate(t, id, row); else await api.adminInsert(t, Object.assign(t === 'important_numbers' ? {} : { owner_id: null }, row));
    }, id ? 'נשמר' : 'נוסף');
    loadCommunity();
  }
  function exportT(t) {
    const d = A().data;
    if (t === 'gmachim') downloadCSV('גמחים', ['שם', 'סוג', 'פירוט', 'איש קשר', 'טלפון', 'טלפון מוצג', 'כתובת', 'שעות', 'תנאים', 'פיקדון', 'תיאום', 'סטטוס', 'עודכן'], d.gmachim.map(g => [g.name, gmName(g.cat), g.descr, g.contact_name, g.phone, g.show_phone ? 'כן' : 'לא', g.address, g.hours, g.terms, g.deposit ? 'כן' : '', g.coordinate ? 'כן' : '', LOG_S[g.status] || g.status, fmtDate(g.updated_at)]));
    else downloadCSV('בתי-כנסת', ['סוג', 'ימים ושעות', 'שם', 'נוסח', 'כתובת', 'שכונה', 'קהילה', 'חול', 'שבת', 'מניינים', 'שיעורים', 'נגישות', 'גבאי', 'טלפון גבאי', 'פרטי גבאי מוצגים', 'סטטוס', 'עודכן'], d.synagogues.map(s => [isHo(s) ? 'בית הוראה' : 'בית כנסת', s.hours || '', s.name, nusName(s.nusach), s.address, s.hood, s.community, s.times_week, s.times_shabbat, s.minyanim, s.shiurim, s.access, s.gabbai_name, s.gabbai_phone, s.show_gabbai ? 'כן' : 'לא', LOG_S[s.status] || s.status, fmtDate(s.updated_at)]));
  }
  window.ADM_X = {
    tabs: d => { const pg = (d.gmachim || []).filter(x => x.status === 'pending').length, ps = (d.synagogues || []).filter(x => x.status === 'pending').length; return [['gmachim', 'גמ"חים' + (pg ? ` (${pg})` : '')], ['shuls', 'בתי כנסת' + (ps ? ` (${ps})` : '')], ['numbers', 'מספרים חשובים']]; },
    pending: d => (d.gmachim || []).filter(x => x.status === 'pending').length + (d.synagogues || []).filter(x => x.status === 'pending').length,
    bodies: { gmachim: () => admList('gmachim'), shuls: () => admList('synagogues'), numbers: admNumbers },
    requests: d => {
      const rows = [...(d.gmachim || []).filter(x => x.status === 'pending').map(x => ['gmachim', x]), ...(d.synagogues || []).filter(x => x.status === 'pending').map(x => ['synagogues', x])];
      return rows.map(([t, r]) => `<div class="req"><div class="hd"><b>${esc(r.name)}</b><span class="status wait">${ic('clock')}${tName(t, r)} · ממתין</span></div><div class="small muted">${t === 'gmachim' ? esc(gmName(r.cat)) : esc(shSub(r) || '')}${r.address ? ' · ' + esc(r.address) : ''} · ${esc(fmtTime(r.updated_at || r.created_at))}</div>${ownerLine(d, r)}<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-mstatus="approved" data-t="${t}" data-id="${r.id}">אישור</button><button type="button" class="btn sm" data-mstatus="rejected" data-t="${t}" data-id="${r.id}">דחייה</button><button type="button" class="btn ghost sm" data-m-act="m-edit" data-t="${t}" data-id="${r.id}">צפייה ועריכה</button></div></div>`).join('');
    },
    settingsCard: sf => { const m = sf.modules || {}; return `<section class="card"><h2>חלקים באתר</h2><p class="muted" style="margin:0">חלק מוסתר מופיע באתר כ"בקרוב". לשונית שבת נעלמת לגמרי כשהיא מוסתרת. כדאי להציג רק כשיש מספיק מידע.</p>${[['pros', 'בעלי מקצוע'], ['shabbat', 'שבת ברכסים'], ['shuls', 'בתי כנסת'], ['gmachim', 'גמ"חים ושירותים'], ['numbers', 'מספרים חשובים']].map(([k, l]) => `<label class="check"><input type="checkbox" data-sfchk="modules.${k}" ${m[k] !== false ? 'checked' : ''}><span><b>להציג: ${l}</b></span></label>`).join('')}<div><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>`; }
  };

  /* ================= אירועים ================= */
  // הטופס הפעיל: חלון העריכה של המנהל אם הוא פתוח, אחרת הטופס שבדף
  const curForm = () => (S.sheet === 'mod' && M.edit) ? M.edit.f : M.form;
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'gq') { M.gmQ = t.value; render(); }
    if (t.id === 'sq') { M.shQ = t.value; render(); }
    if (t.id === 'nq') { M.numQ = t.value; render(); }
    if (t.id === 'pq') { M.proQ = t.value; render(); }
    if (t.dataset.mf) { const f = curForm(); if (f) f[t.dataset.mf] = t.value; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'sh-nus') { M.shNus = t.value; render(); }
    if (t.id === 'sh-pray') { M.shPray = t.value; render(); }
    if (t.id === 'pro-em') { M.proEm = t.checked; render(); }
    // החלפת סוג משנה את השדות בטופס
    if (t.tagName === 'SELECT' && (t.dataset.mf === 'kind' || t.dataset.mf === 'cat')) {
      const f = curForm(), sheet = S.sheet === 'mod' && M.edit, tt = sheet ? M.edit.t : M.formT; if (!f || tt === 'important_numbers') return;
      f[t.dataset.mf] = t.value; const id = t.id; if (sheet) { M.edit.errors = {}; editSheet(); } else { M.errors = {}; render(); } const x = document.getElementById(id); if (x) x.focus(); return;
    }
    if (t.dataset.mfc) { const f = curForm(); if (f) f[t.dataset.mfc] = t.checked; }
    if (t.dataset.mfile) {
      const file = t.files[0], inSheet = S.sheet === 'mod' && M.edit, tgt = inSheet ? M.edit : M;
      tgt.errors = tgt.errors || {};
      if (file && !imgOk(file)) { M.file = null; tgt.errors.image = 'הקובץ צריך להיות JPG, PNG או WebP, עד 500KB'; } else { M.file = file || null; delete tgt.errors.image; }
      if (inSheet) editSheet(); else render();
    }
  });
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-m-pre]'), k = e.target.closest('a[data-shkind]');
    if (p) { M.pre = p.dataset.mPre; M.form = null; M.done = ''; } if (k) { M.shKind = k.dataset.shkind; M.shQ = ''; }
  }, true);
  document.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.shkind) { M.shKind = d.shkind; M.shQ = ''; render(); const x = document.querySelector('[data-shkind="' + d.shkind + '"]'); if (x) x.focus(); return; }
    if (d.gcat) { M.gmCat = d.gcat; render(); return; }
    if (d.trade) { M.proTrade = d.trade; render(); return; }
    if (d.madmf) { M.admF[d.t] = d.madmf; render(); return; }
    if (d.mstatus) { adminDo(() => api.adminUpdate(d.t, d.id, { status: d.mstatus }), d.mstatus === 'approved' ? 'אושר ומופיע באתר' : 'נשמר').then(loadCommunity); return; }
    switch (d.mAct) {
      case 'sh-clear': M.shQ = ''; M.shNus = ''; M.shPray = ''; render(); return;
      case 'add-another': M.done = ''; M.form = null; render(true); return;
      case 'form-send': sendForm(d.t); return;
      case 'form-reset': M.form = null; render(true); return;
      case 'my-edit': { const r = (M.mine[d.t] || []).find(x => x.id === d.id); if (r) { M.form = Object.assign(BLANK[d.t](), JSON.parse(JSON.stringify(r))); M.formT = d.t; M.errors = {}; M.file = null; render(); const el = document.getElementById('mf-name'); if (el) el.focus(); } return; }
      case 'm-new': openEdit(d.t, null); return;
      case 'm-edit': openEdit(d.t, d.id); return;
      case 'm-save': saveEdit(); return;
      case 'm-export': exportT(d.t); return;
    }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-act="close-sheet"]') && M.edit) M.edit = null; }, true);
  window.addEventListener('hashchange', () => { if (location.hash !== '#add-gmach' && location.hash !== '#add-shul') { M.done = ''; } });

  /* ================= רישום המסכים ================= */
  Object.assign(VIEWS, { pros: vPros, gmachim: vGmachim, shuls: vShuls, numbers: vNumbers, 'add-gmach': () => vAdd('gmachim'), 'add-shul': () => vAdd('synagogues') });
  loadCommunity();
  if (VIEWS[location.hash.slice(1)] && ['pros', 'gmachim', 'shuls', 'numbers', 'add-gmach', 'add-shul'].includes(location.hash.slice(1))) render(true);
})();
