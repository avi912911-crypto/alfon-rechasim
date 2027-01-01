/* אלפון רכסים: ליטוש עמוד הבית.
   אותיות וגישה לרשימת המשפחות, הצטרפות, שירותים לתושבים, עסקים מקומיים,
   הצעות תוך כדי הקלדה, ו"מניין עכשיו". בלי שינוי במסד הנתונים: ההגדרות נשמרות בטבלת ההגדרות הקיימת. */
(function () {
  const M = () => window.M2 || { gm: [], sh: [], nums: [], loaded: false };

  /* ---------- אייקונים בשני גוונים: שכבה רכה מאחור וקו מלפנים ---------- */
  const DT = {
    users: '<circle cx="24" cy="17" r="8" class="dt-f"/><path d="M8 40c0-8 7-13 16-13s16 5 16 13" class="dt-f"/><circle cx="24" cy="17" r="8"/><path d="M8 40c0-8 7-13 16-13s16 5 16 13"/><circle cx="37" cy="14" r="5"/><path d="M38 25c5 1 8 5 8 10"/>',
    store: '<path d="M7 19h34v21H7z" class="dt-f"/><path d="M5 19l4-11h30l4 11"/><path d="M5 19c0 3 2.5 5 5.5 5s5.5-2 5.5-5c0 3 2.5 5 5.5 5h5c3 0 5.5-2 5.5-5 0 3 2.5 5 5.5 5S43 22 43 19" class="dt-f"/><path d="M5 19c0 3 2.5 5 5.5 5s5.5-2 5.5-5c0 3 2.5 5 5.5 5h5c3 0 5.5-2 5.5-5 0 3 2.5 5 5.5 5S43 22 43 19"/><path d="M8 25v15h32V25"/><path d="M20 40V31h8v9"/>',
    wrench: '<circle cx="31" cy="15" r="10" class="dt-f"/><path d="M33 7a9 9 0 0 0-10 12L8 34a4 4 0 0 0 6 6l15-15a9 9 0 0 0 12-10l-5 5-5-1-1-5z"/><circle cx="11" cy="37" r="1.5"/>',
    shul: '<path d="M8 41V20L24 8l16 12v21z" class="dt-f"/><path d="M8 41V20L24 8l16 12v21z"/><path d="M19 41v-9a5 5 0 0 1 10 0v9"/><path d="M24 14l3 5h-6z M24 22l-3-5h6z"/><path d="M4 41h40"/>',
    hand: '<path d="M24 12c-2-4-9-3-9 2 0 4 5 7 9 10 4-3 9-6 9-10 0-5-7-6-9-2z" class="dt-f"/><path d="M24 12c-2-4-9-3-9 2 0 4 5 7 9 10 4-3 9-6 9-10 0-5-7-6-9-2z"/><path d="M4 31h6l8 6h10a3.5 3.5 0 0 0 0-7h-6"/><path d="M10 42h18l14-10a3.5 3.5 0 0 0-4.5-5.5L28 32"/>',
    phone: '<rect x="13" y="5" width="22" height="38" rx="5" class="dt-f"/><rect x="13" y="5" width="22" height="38" rx="5"/><path d="M21 37h6"/><path d="M40 15a8 8 0 0 1 0 11M44 11a14 14 0 0 1 0 19"/>',
    clock: '<circle cx="24" cy="24" r="17" class="dt-f"/><circle cx="24" cy="24" r="17"/><path d="M24 14v10l7 5"/>',
    bolt: '<circle cx="24" cy="24" r="17" class="dt-f"/><path d="M27 6L13 27h10l-3 15 15-22H25z"/>',
    candle: '<circle cx="24" cy="14" r="10" class="dt-f"/><path d="M24 6c4 4 5 6 5 9a5 5 0 0 1-10 0c0-3 1-5 5-9z"/><path d="M24 20v4M18 24h12v14H18z"/><path d="M12 42c0-3 4-4 12-4s12 1 12 4z"/>',
    search: '<circle cx="20" cy="20" r="12" class="dt-f"/><circle cx="20" cy="20" r="12"/><path d="M29 29l11 11"/>',
    family: '<path d="M6 22L24 8l18 14v19H6z" class="dt-f"/><path d="M6 22L24 8l18 14"/><path d="M10 19v22h28V19"/><circle cx="19" cy="27" r="3"/><circle cx="29" cy="27" r="3"/><path d="M14 38c0-3 2-5 5-5s5 2 5 5M24 38c0-3 2-5 5-5s5 2 5 5"/>',
    user: '<circle cx="24" cy="24" r="18" class="dt-f"/><circle cx="24" cy="19" r="6"/><path d="M13 36c2-5 6-7 11-7s9 2 11 7"/><circle cx="24" cy="24" r="18"/>',
    print: '<rect x="8" y="17" width="32" height="16" rx="3" class="dt-f"/><path d="M14 17V7h20v10"/><rect x="8" y="17" width="32" height="16" rx="3"/><path d="M14 28h20v13H14z"/>'
  };
  const dt = (k, cls = '') => `<svg class="dt ${cls}" viewBox="0 0 48 48" aria-hidden="true">${DT[k] || DT.search}</svg>`;
  window.dtIcon = dt;
  const TILE_ICON = { candle: 'candle', users: 'users', store: 'store', wrench: 'wrench', shul: 'shul', hand: 'hand', phone: 'phone' };

  /* ---------- הגדרות עמוד הבית ---------- */
  const SECS = [['join', 'הצטרפות משפחות'], ['services', 'עוד שירותים לתושבי רכסים'], ['local', 'עסקים ופרסומים מקומיים']];
  const homeCfg = sf => {
    const h = Object.assign({ order: SECS.map(s => s[0]), show: {}, counts: false }, (sf || S.settings).home || {});
    if (!h.order.includes('services')) h.order = SECS.map(s => s[0]); // סדר שנשמר לפני העיצוב החדש
    h.order = h.order.filter(k => SECS.some(s => s[0] === k));
    SECS.forEach(([k]) => { if (!h.order.includes(k)) h.order.push(k); });
    return h;
  };
  const shown = (h, k) => (h.show || {})[k] !== false;

  /* ---------- אריחים ---------- */
  const isPro = b => b.cat === 'pro';
  function tileCount(t) {
    const m = M();
    switch (t.href) {
      case '#businesses': return S.biz.filter(b => !isPro(b)).length;
      case '#pros': return S.biz.filter(isPro).length;
      case '#shuls': return m.sh.length;
      case '#gmachim': return m.gm.length;
      case '#numbers': return m.nums.length;
    }
    return 0;
  }
  /* ---------- אלפון: אותיות, רשימה מלאה, מועדפים וחיפושים אחרונים ---------- */
  function book() {
    const have = new Set(S.letters), rec = recentList(), nf = [...favs()].length;
    return `<section class="book" aria-labelledby="h-book"><div class="book-head"><h2 id="h-book">לפי שם המשפחה</h2><a class="btn sm" href="#families" data-carry="1">${ic('users')}לכל רשימת המשפחות</a></div>
      <div class="abc" role="group" aria-label="משפחות לפי אות">${'אבגדהוזחטיכלמנסעפצקרשת'.split('').map(l => `<button type="button" data-hletter="${l}" aria-label="משפחות באות ${l}" ${have.has(l) ? '' : 'disabled'}>${l}</button>`).join('')}</div>
      <div class="book-links">${paid() ? `<a class="pill" href="#families" data-carry="1">${ic('road')}חיפוש לפי רחוב</a>` : ''}${nf ? `<a class="pill" href="#me">${ic('star')}המועדפים שלי (${nf})</a>` : ''}${rec.map(q => `<button type="button" class="pill" data-recent="${esc(q)}">${ic('clock')}${esc(q)}</button>`).join('')}${rec.length ? '<button type="button" class="btn ghost sm" data-act="clear-recent">ניקוי החיפושים</button>' : ''}</div>
      ${rec.length ? '<p class="small muted" style="margin:0">החיפושים האחרונים נשמרים רק במכשיר הזה.</p>' : ''}</section>`;
  }

  /* ---------- עוד שירותים ---------- */
  function services(h) {
    const pills = [
      modOn('shuls') && `<a class="pill" href="#minyan">${ic('clock')}מניין עכשיו</a>`,
      modOn('gmachim') && `<button type="button" class="pill" data-hact="gm-item">${ic('search')}גמ"ח לפי פריט</button>`,
      modOn('pros') && `<button type="button" class="pill" data-hact="pro-em">${ic('alert')}שירות דחוף</button>`
    ].filter(Boolean).join('');
    const add = [
      ['#business', 'רישום עסק'], ['#add-pro', 'הצטרפות בעל מקצוע'], modOn('gmachim') && ['#add-gmach', 'הוספת גמ"ח'], modOn('shuls') && ['#add-shul', 'הוספת בית כנסת'],
      S.settings.printReq && S.settings.printReq.enabled && ['#print-request', 'הזמנת אלפון מודפס']
    ].filter(Boolean).map(([a, l]) => `<a href="${a}">${l}</a>`).join('');
    return `<section class="section" aria-labelledby="h-serv"><h2 id="h-serv" class="h-sec">עוד שירותים לתושבי רכסים</h2><p class="muted sec-sub">כל מה שצריך, קרוב לבית.</p>
      <div class="serv">${tilesOn().filter(t => t.href !== '#families').map(t => {
        const inner = `<span class="sico">${dt(TILE_ICON[t.i] || 'search')}</span><span class="tl">${t.l}</span>`;
        if (tileSoon(t)) return `<button type="button" class="scard" data-soon="${esc(t.l)}">${inner}<span class="soon-tag">בקרוב</span></button>`;
        const n = h.counts ? tileCount(t) : 0;
        return `<a class="scard" href="${t.href}">${inner}${n ? `<small>${n}</small>` : ''}</a>`;
      }).join('')}</div>
      ${pills ? `<div class="serv-pills">${pills}</div>` : ''}<p class="serv-add"><span>רוצים להוסיף?</span>${add}</p></section>`;
  }

  /* ---------- מידע שימושי: שבת, בתי כנסת וכל מה שקשור ---------- */
  const INFO = [
    ['זמני שבת', 'candle', 'href="#shabbat"', () => sbOn(), 'שבת תפילות מנחה מעריב שחרית דרשה'],
    ['בתי כנסת', 'shul', 'href="#shuls" data-shkind="shul"', () => modOn('shuls'), 'בית כנסת תפילות מניינים נוסח'],
    ['מניין עכשיו', 'clock', 'href="#minyan"', () => modOn('shuls'), 'מניינים תפילה'],
    ['בתי הוראה', 'family', 'href="#shuls" data-shkind="horaa"', () => modOn('shuls'), 'בית הוראה שאלת רב'],
    ['מורי צדק', 'user', 'href="#gmachim" data-hgm="tzedek"', () => modOn('gmachim'), 'מורה צדק רב'],
    ['מספרים חשובים', 'phone', 'href="#numbers"', () => modOn('numbers'), 'טלפון חירום מוקד']
  ];
  const infoCards = L => `<div class="serv inf">${L.map(([l, i, a]) => `<a class="scard" ${a}><span class="sico">${dt(i)}</span><span class="tl">${l}</span></a>`).join('')}</div>`;
  const info = () => { const L = INFO.filter(t => t[3]()); return L.length ? `<section class="section" aria-labelledby="h-info" style="margin-top:0"><h2 id="h-info" class="h-sec">מידע שימושי</h2><p class="muted sec-sub">${sbOn() ? 'שבת, ' : ''}בתי כנסת וכל מה שקשור, במקום אחד.</p>${infoCards(L)}</section>` : ''; };
  window.infoTiles = nq => { const L = INFO.filter(t => t[3]() && norm(t[0] + ' ' + t[4]).includes(nq)); return { n: L.length, html: L.length ? `<div class="rgroup">${infoCards(L)}</div>` : '' }; };

  /* ---------- עסקים מקומיים ---------- */
  function localBiz() {
    const list = S.biz.slice().sort((a, b) => (b.sponsored - a.sponsored) || (new Date(b.created_at) - new Date(a.created_at))).slice(0, 6);
    if (!list.length) return '';
    return `<section class="section" aria-labelledby="h-local"><div class="section-head"><h2 id="h-local" class="h-sec">עסקים ופרסומים מקומיים</h2><a class="btn ghost sm" href="#businesses">לכל העסקים</a></div>
      <div class="lbiz">${list.map(b => {
        const img = b.logo_url ? `<img src="${esc(b.logo_url)}" alt="" loading="lazy">` : `<span ${tint(b.cat)} class="lb-ph"><span>${esc((b.name || '?')[0])}</span></span>`;
        return `<article class="lcard"><a class="lb-img" href="${isPro(b) && modOn('pros') ? '#pros' : '#businesses'}" tabindex="-1" aria-hidden="true">${img}</a><div class="lb-txt"><b>${esc(b.name)}</b><span>${esc(b.trade || b.role || catName(b.cat))}</span>${b.sponsored ? '<span class="spb">ממומן</span>' : ''}</div>${b.phone ? `<a class="call" href="tel:${dig(b.phone)}" aria-label="חיוג אל ${esc(b.name)}">${ic('phone')}</a>` : ''}</article>`;
      }).join('')}</div></section>`;
  }

  /* ---------- הצטרפות משפחות ---------- */
  function join() {
    const mine = S.my && S.my.family;
    return `<section class="section joinbox" aria-labelledby="h-join"><span class="jbig" aria-hidden="true">${dt('users')}</span>
      <div class="jtxt"><h2 id="h-join">המשפחה שלכם כבר באלפון?</h2><p>הצטרפו לאלפון רכסים, אפשרו לשכנים למצוא אתכם ובחרו בעצמכם אילו פרטים יוצגו.</p></div>
      <div class="jcta"><a class="btn primary" href="${mine ? '#me' : '#register'}">${ic(mine ? 'user' : 'plus')}${mine ? 'לפרטים שלי' : 'מצטרפים לאלפון'}</a>${mine ? '' : '<a class="jme" href="#me">כבר רשומים? לעדכון הפרטים</a>'}</div>
      <div class="jpriv">${ic('shield')}<p><b>אתם שולטים בפרטים</b>לכל טלפון ולכתובת בוחרים מי רואה: כולם, רק רשומים או אף אחד. אפשר לשנות או לבקש מחיקה בכל עת.</p></div></section>`;
  }

  window.homeIdle = () => {
    const h = homeCfg(), parts = { join, services: () => services(h), local: localBiz };
    if (S.homeKind === 'info') return info() + h.order.filter(k => k !== 'services' && shown(h, k)).map(k => parts[k]()).join('');
    return book() + h.order.filter(k => shown(h, k)).map(k => parts[k]()).join('');
  };

  /* ---------- מניין עכשיו ---------- */
  const PR = [['שחרית', /שחרית|ותיקין|נץ/], ['מנחה', /מנחה/], ['ערבית', /ערבית|מעריב/]];
  function upcoming() {
    const now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), sat = now.getDay() === 6;
    const out = [];
    M().sh.forEach(s => {
      const src = sat ? [s.times_shabbat] : [s.times_week, s.minyanim];
      src.filter(Boolean).join('\n').split(/\n|;/).forEach(line => {
        const p = (PR.find(([, re]) => re.test(line)) || [''])[0];
        (line.match(/\b\d{1,2}:\d{2}\b/g) || []).forEach(tm => {
          const [hh, mm] = tm.split(':').map(Number); if (hh > 23 || mm > 59) return;
          const t = hh * 60 + mm, d = t - mins;
          if (d >= -5 && d <= 180) out.push({ s, t, d, tm: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, p });
        });
      });
    });
    return out.sort((a, b) => a.t - b.t);
  }
  function vMinyan() {
    if (!modOn('shuls')) return VIEWS.shuls();
    const m = M(), list = m.loaded ? upcoming() : null;
    const hrs = h => h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h + ' שעות';
    const when = d => d <= 0 ? 'מתחיל עכשיו' : d === 1 ? 'בעוד דקה' : d < 60 ? `בעוד ${d} דקות` : `בעוד ${hrs(Math.floor(d / 60))}${d % 60 ? ` ו-${d % 60} דקות` : ''}`;
    return `${pageBanner('מניין עכשיו', 'התפילות של שלוש השעות הקרובות, לפי מה שמסרו הגבאים.', '')}<div class="wrap" style="max-width:860px">
      ${!list ? `<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div>`
        : list.length ? `<div class="mlist">${list.map(x => `<div class="mrow"><span class="mtime"><bdi dir="ltr">${x.tm}</bdi></span><div><b>${esc(x.s.name)}</b><div class="small muted">${[x.p, x.s.address || x.s.hood].filter(Boolean).map(esc).join(' · ')}</div></div><span class="mwhen">${when(x.d)}</span></div>`).join('')}</div>`
        : `<div class="empty">${ic('clock')}<b>לא מצאנו מניין בשלוש השעות הקרובות</b><span class="muted">${m.sh.length ? 'אפשר לראות את כל זמני התפילות בעמוד בתי הכנסת.' : 'עוד אין בתי כנסת באלפון.'}</span><a class="btn" href="#shuls">לבתי הכנסת</a></div>`}
      <p class="small muted">הזמנים נמסרים על ידי הגבאים ועלולים להשתנות, במיוחד בחגים ובזמנים מיוחדים. כדאי לוודא מול בית הכנסת.</p></div>`;
  }
  VIEWS.minyan = vMinyan; NAVKEY.minyan = 'shuls';

  /* ---------- הצעות תוך כדי הקלדה ---------- */
  // מציגים רק שמות. פרטים מוסתרים לא נחשפים כאן.
  let sugIdx = -1, sugItems = [];
  function buildSug() {
    const q = (S.q || '').trim(), nq = norm(q); if (q.length < 2 || !nq) return [];
    const k = S.homeKind, m = M(), has = h => norm(h).includes(nq), out = [];
    if (k === 'family') (S.home.rows || []).slice(0, 4).forEach(f => out.push(['משפחה', `משפחת ${f.last}${f.first ? ', ' + f.first : ''}`, f.last, 'users']));
    if (k === 'services') S.biz.filter(b => !isPro(b) && has(b.name)).slice(0, 3).forEach(b => out.push(['עסק', b.name, b.name, 'store']));
    if (k === 'services' && modOn('pros')) S.biz.filter(b => isPro(b) && (has(b.name) || has(b.trade))).slice(0, 3).forEach(b => out.push(['בעל מקצוע', b.name + (b.trade ? ' · ' + b.trade : ''), b.name, 'wrench']));
    if (k !== 'family' && modOn('gmachim')) m.gm.filter(g => (k === 'services' || g.cat === 'tzedek') && (has(g.name) || has(g.descr))).slice(0, 3).forEach(g => out.push([g.cat === 'tzedek' ? 'מורה צדק' : 'גמ"ח', g.name, g.name, 'hand']));
    if (k === 'info' && modOn('numbers')) m.nums.filter(n => has(n.name)).slice(0, 3).forEach(n => out.push(['מספר חשוב', n.name, n.name, 'phone']));
    if (k === 'info' && modOn('shuls')) m.sh.filter(s => has(s.name) || has(s.hood)).slice(0, 3).forEach(s => out.push([s.kind === 'horaa' ? 'בית הוראה' : 'בית כנסת', s.name, s.name, 'shul']));
    return out.slice(0, 8);
  }
  function paintSug() {
    const box = document.getElementById('hsug'), inp = document.getElementById('hq'); if (!box || !inp) return;
    sugItems = document.activeElement === inp ? buildSug() : []; sugIdx = Math.min(sugIdx, sugItems.length - 1);
    box.hidden = !sugItems.length; inp.setAttribute('aria-expanded', String(!!sugItems.length));
    box.innerHTML = sugItems.map(([type, label], i) => `<li role="option" id="hs-${i}" aria-selected="${i === sugIdx}" data-sug="${i}"><span class="st">${type}</span><span>${hl(label, S.q.trim())}</span></li>`).join('');
    if (sugIdx >= 0) inp.setAttribute('aria-activedescendant', 'hs-' + sugIdx); else inp.removeAttribute('aria-activedescendant');
  }
  window.paintSug = paintSug;
  function pick(i) {
    const it = sugItems[i]; if (!it) return;
    const inp = document.getElementById('hq'); S.q = it[2]; if (inp) inp.value = S.q;
    sugItems = []; sugIdx = -1; const box = document.getElementById('hsug'); if (box) box.hidden = true;
    if (inp) { inp.setAttribute('aria-expanded', 'false'); inp.blur(); }
    loadHome(); saveRecent(S.q);
    const r = document.getElementById('home-results'); if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }
  document.addEventListener('input', e => { if (e.target.id === 'hq') { sugIdx = -1; setTimeout(paintSug, 0); } });
  document.addEventListener('focusin', e => { if (e.target.id === 'hq') paintSug(); });
  document.addEventListener('focusout', e => { if (e.target.id === 'hq') setTimeout(() => { if (document.activeElement && document.activeElement.id === 'hq') return; const b = document.getElementById('hsug'); if (b) b.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }, 150); });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'hq' || !sugItems.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sugIdx = (sugIdx + 1) % sugItems.length; paintSug(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx - 1 + sugItems.length) % sugItems.length; paintSug(); }
    else if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); e.stopImmediatePropagation(); pick(sugIdx); }
    else if (e.key === 'Escape') { sugItems = []; paintSug(); }
  });
  document.addEventListener('mousedown', e => { const li = e.target.closest('[data-sug]'); if (li) { e.preventDefault(); pick(+li.dataset.sug); } });

  /* ---------- פעולות ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hact],[data-hmove],[data-hletter],[data-hgm]'); if (!b) return;
    if (b.dataset.hgm) { if (window.M2) { window.M2.gmCat = b.dataset.hgm; window.M2.gmQ = ''; } return; }
    if (b.dataset.hletter) { S.q = ''; S.street = ''; S.letter = b.dataset.hletter; go('families'); return; }
    if (b.dataset.hact === 'pro-em') { const m = window.M2; if (m) { m.proEm = true; m.proTrade = 'all'; } go('pros'); }
    if (b.dataset.hact === 'gm-item') { go('gmachim'); setTimeout(() => { const i = document.getElementById('gq'); if (i) i.focus(); }, 60); }
    if (b.dataset.hmove) {
      const sf = A().setForm; if (!sf) return; const h = homeCfg(sf); const i = h.order.indexOf(b.dataset.hmove), j = i + (+b.dataset.dir);
      if (j < 0 || j >= h.order.length) return; [h.order[i], h.order[j]] = [h.order[j], h.order[i]]; sf.home = h; render();
      const again = document.querySelector(`[data-hmove="${b.dataset.hmove}"][data-dir="${b.dataset.dir}"]`); if (again) again.focus();
    }
  });

  /* ---------- כרטיס בהגדרות הניהול ---------- */
  function homeCard(sf) {
    const h = homeCfg(sf); if (A().setForm) A().setForm.home = h;
    return `<section class="card"><h2>עמוד הבית</h2><p class="muted" style="margin:0">בוחרים אילו אזורים מוצגים מתחת לחיפוש ולאותיות, ובאיזה סדר.</p>
      <ol class="hsec-list">${h.order.map((k, i) => `<li><label class="check" style="margin:0"><input type="checkbox" data-sfchk="home.show.${k}" ${shown(h, k) ? 'checked' : ''}><span><b>${SECS.find(s => s[0] === k)[1]}</b></span></label><span class="hmv"><button type="button" class="mini" data-hmove="${k}" data-dir="-1" ${i ? '' : 'disabled'} aria-label="הזזה למעלה: ${SECS.find(s => s[0] === k)[1]}">${ic('chev-u')}</button><button type="button" class="mini" data-hmove="${k}" data-dir="1" ${i < h.order.length - 1 ? '' : 'disabled'} aria-label="הזזה למטה: ${SECS.find(s => s[0] === k)[1]}">${ic('chev-d')}</button></span></li>`).join('')}</ol>
      <label class="check"><input type="checkbox" data-sfchk="home.counts" ${h.counts ? 'checked' : ''}><span><b>להציג מספר פריטים על כרטיסי השירותים</b><br><span class="small muted">כדאי להשאיר כבוי בהשקה, כל עוד יש מעט פריטים.</span></span></label>
      <div><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>`;
  }
  if (window.ADM_X) { const old = window.ADM_X.settingsCard; window.ADM_X.settingsCard = sf => homeCard(sf) + old(sf); }

  if (location.hash === '#minyan') render(true);
})();
