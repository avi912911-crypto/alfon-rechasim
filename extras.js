/* אלפון רכסים, שלב 3: מועדפים בחשבון, שמירה לאנשי קשר, דיווח על טעות, אזור אישי מורחב.
   נטען אחרי app.js ו-modules.js ומשתמש בעזרים שלהם. */
(function () {
  const X = window.M3 = { favFam: null, favLoading: false, mine: null, report: null, admF: 'new', pulledFor: '' };
  const KIND_HE = { f: 'משפחה', b: 'עסק', g: 'גמ"ח', s: 'בית כנסת', n: 'מספר' };
  const REASONS = { phone: 'מספר טלפון שגוי', address: 'הכתובת השתנתה', left: 'המשפחה עזבה את רכסים', closed: 'נסגר או לא פעיל', details: 'פרטים אחרים לא נכונים', other: 'אחר' };
  const reasonsFor = k => k === 'f' ? ['phone', 'address', 'left', 'details', 'other'] : ['phone', 'address', 'closed', 'details', 'other'];
  const nameOf = (k, r) => k === 'f' ? `משפחת ${r.last}${r.first ? ', ' + r.first : ''}` : (r.name || '');

  /* ================= מועדפים בחשבון ================= */
  // כשנכנסים לחשבון: מאחדים את המועדפים מהמכשיר עם אלה שבחשבון
  window.favPull = async () => {
    if (!S.me.real || X.pulledFor === S.me.email) return;
    X.pulledFor = S.me.email;
    try {
      const server = new Set(await api.favList());
      const local = favs();
      for (const k of local) if (!server.has(k) && /^[fbgs]:[0-9a-f-]{36}$/.test(k)) { try { await api.favAdd(k); server.add(k); } catch (e) { } }
      try { localStorage.setItem(FKEY, JSON.stringify([...server])); } catch (e) { }
      X.favFam = null;
      if (['me', 'families', 'businesses', 'pros', 'gmachim', 'shuls', 'home'].includes(S.view)) render();
    } catch (e) { X.pulledFor = ''; }
  };
  window.favSync = (k, on) => {
    if (!S.me.real) return;
    (on ? api.favAdd(k) : api.favDel(k)).catch(e => toast('השינוי נשמר רק במכשיר הזה. ' + api.friendly(e)));
    X.favFam = null;
  };

  /* ================= שמירה לאנשי קשר ================= */
  const vEsc = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  function vcard(k, r) {
    const L = ['BEGIN:VCARD', 'VERSION:3.0'];
    const tel = (n, type) => { if (dig(n)) L.push(`TEL;TYPE=${type}:${dig(n)}`); };
    const adr = a => { if (a) L.push(`ADR;TYPE=HOME:;;${vEsc(a)};רכסים;;;ישראל`); };
    if (k === 'f') {
      L.push(`N:${vEsc(r.last)};${vEsc(r.first)};;;`, `FN:${vEsc(`משפחת ${r.last}${r.first ? ' ' + r.first : ''}`)}`);
      tel(r.home, 'HOME'); tel(r.m1, 'CELL'); tel(r.m2, 'CELL');
      if (r.email) L.push(`EMAIL:${vEsc(r.email)}`);
      adr(addr(r));
    } else {
      const nm = k === 's' ? `גבאי ${r.name}` : r.name;
      L.push(`N:${vEsc(nm)};;;;`, `FN:${vEsc(nm)}`, `ORG:${vEsc(r.name)}`);
      tel(k === 's' ? r.gabbai_phone : r.phone, 'WORK'); if (k === 'b') tel(r.phone2, 'WORK');
      adr(r.address);
      if (k === 'b' && safeUrl(r.web)) L.push(`URL:${r.web}`);
    }
    L.push('NOTE:מתוך אלפון רכסים', 'END:VCARD');
    return L.join('\r\n');
  }
  const phonesOf = (k, r) => k === 'f' ? [r.home, r.m1, r.m2].filter(dig) : [k === 's' ? r.gabbai_phone : r.phone, k === 'b' ? r.phone2 : ''].filter(dig);
  function saveContact(k, r) {
    const blob = new Blob([vcard(k, r)], { type: 'text/vcard;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${nameOf(k, r).replace(/[\\/:*?"<>|]/g, '').slice(0, 40) || 'איש קשר'}.vcf`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('נפתח קובץ איש קשר. בטלפון בוחרים "שמירה" או "הוספה לאנשי הקשר".');
  }

  /* ================= חלון "עוד אפשרויות" ================= */
  function sheet(html) {
    S.sheet = 'more';
    document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mo-t" style="max-width:520px;margin-inline:auto"><div class="grab" aria-hidden="true"></div>${html}</div>`;
    const f = document.querySelector('#sheet-root [autofocus], #sheet-root button.opt, #sheet-root input'); if (f) f.focus();
  }
  function openMore(key) {
    const r = REC[key]; if (!r) return;
    const k = key[0];
    X.report = null;
    const canContact = human() && phonesOf(k, r).length;
    sheet(`<h2 id="mo-t">${esc(nameOf(k, r))}</h2>
      <div class="opts">
        ${canContact ? `<button type="button" class="opt" data-x-act="contact" data-key="${esc(key)}">${ic('contact')}<span><b>שמירה באנשי הקשר</b><span class="small muted">רק הפרטים שמוצגים לכם באלפון</span></span></button>` : ''}
        ${!human() && k === 'f' ? `<p class="small muted" style="margin:0">כדי לשמור באנשי הקשר צריך קודם לעבור בדיקה קצרה ולהציג את הפרטים.</p>` : ''}
        <button type="button" class="opt" data-x-act="report" data-key="${esc(key)}">${ic('flag')}<span><b>דיווח על טעות</b><span class="small muted">המנהלים יבדקו ויתקנו</span></span></button>
      </div>
      <div class="foot"><button type="button" class="btn" data-act="close-sheet">סגירה</button></div>`);
  }
  function openReport(key) {
    const r = REC[key]; if (!r) return;
    const k = key[0];
    X.report = X.report && X.report.key === key ? X.report : { key, reason: '', note: '', err: '', busy: false, done: false };
    const R = X.report;
    if (R.done) return sheet(`<h2 id="mo-t">תודה על הדיווח</h2><div class="note ok">${ic('check')}<div><b>הדיווח נשלח למנהלי האלפון.</b><br>הם יבדקו ויעדכנו את הפרטים.</div></div><div class="foot"><button type="button" class="btn primary" data-act="close-sheet" autofocus>סגירה</button></div>`);
    sheet(`<h2 id="mo-t">דיווח על טעות</h2><p class="muted" style="margin:0">${esc(KIND_HE[k])}: ${esc(nameOf(k, r))}</p>
      <fieldset class="f" style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:8px">מה לא נכון?</legend>
        ${reasonsFor(k).map(x => `<label class="check"><input type="radio" name="rp-reason" value="${x}" ${R.reason === x ? 'checked' : ''}><span>${REASONS[x]}</span></label>`).join('')}
        ${R.err ? err(R.err, 'rp-e') : ''}</fieldset>
      <div class="f"><label for="rp-note">פרטים נוספים <span class="hint">(לא חובה)</span></label><textarea id="rp-note" maxlength="500" rows="3" placeholder="למשל: המספר הנכון הוא…">${esc(R.note)}</textarea></div>
      <div class="foot"><button type="button" class="btn" data-act="close-sheet">ביטול</button><button type="button" class="btn primary" data-x-act="report-send" ${R.busy ? 'disabled' : ''}>${R.busy ? 'שולח…' : 'שליחת הדיווח'}</button></div>`);
  }
  async function sendReport() {
    const R = X.report; if (!R) return;
    const nt = document.getElementById('rp-note'); if (nt) R.note = nt.value;
    if (!R.reason) { R.err = 'צריך לבחור מה לא נכון'; openReport(R.key); return; }
    if (!human()) { const ok = await needHuman(); if (!ok) { openReport(R.key); return; } }
    const r = REC[R.key], k = R.key[0];
    R.busy = true; R.err = ''; openReport(R.key);
    try {
      await api.report({ kind: k, item_id: R.key.slice(2), item_name: nameOf(k, r).slice(0, 120), reason: R.reason, note: R.note.trim().slice(0, 500) });
      R.done = true;
    } catch (e) { R.err = /rate_limited/.test((e && e.message) || '') ? 'אפשר לשלוח עד 5 דיווחים ביום. תודה על העזרה!' : api.friendly(e); }
    R.busy = false; openReport(R.key);
  }

  /* ================= האזור האישי ================= */
  async function loadFavFams(ids) {
    if (X.favLoading) return; X.favLoading = true;
    try { X.favFam = ids.length ? await api.familiesByIds(ids) : []; } catch (e) { X.favFam = []; }
    X.favLoading = false; if (S.view === 'me') render();
  }
  async function loadMine() {
    X.mine = { loading: true };
    const [g, s] = await Promise.allSettled([api.myRows('gmachim'), api.myRows('synagogues')]);
    X.mine = { g: g.status === 'fulfilled' ? g.value : [], s: s.status === 'fulfilled' ? s.value : [] };
    if (S.view === 'me') render();
  }
  window.meExtras = () => {
    const keys = [...favs()];
    const ids = k => keys.filter(x => x[0] === k).map(x => x.slice(2));
    const famIds = ids('f');
    if (X.favFam === null && famIds.length) loadFavFams(famIds);
    const M = window.M2 || { gm: [], sh: [] };
    const fams = famIds.length ? (X.favFam || []) : [];
    const bizs = S.biz.filter(b => ids('b').includes(b.id));
    const gms = M.gm.filter(g => ids('g').includes(g.id));
    const shs = M.sh.filter(s => ids('s').includes(s.id));
    const total = fams.length + bizs.length + gms.length + shs.length;
    const grp = (t, arr, html) => arr.length ? `<h3 style="margin:8px 0 0">${t} (${arr.length})</h3>${html}` : '';
    const favCard = `<section class="card" aria-label="המועדפים שלי"><h2>המועדפים שלי</h2>
      ${total || (famIds.length && X.favFam === null) ? '' : `<p class="muted" style="margin:0">עוד לא שמרתם כלום. לוחצים על הכוכב ליד משפחה, עסק, גמ"ח או בית כנסת, והם יופיעו כאן בכל מכשיר שתיכנסו ממנו.</p>`}
      ${famIds.length && X.favFam === null ? '<div class="skel"><i></i><i></i></div>' : ''}
      ${grp('משפחות', fams, `<div class="list">${fams.map(f => famRec(f)).join('')}</div>`)}
      ${grp('עסקים', bizs, `<div class="bgrid">${bizs.map(b => bizCard(b)).join('')}</div>`)}
      ${grp('גמ"חים', gms, `<div class="list">${gms.map(g => `<a class="minirow" href="#gmachim">${ic('hand')}<b>${esc(g.name)}</b>${g.phone ? `<bdi>${esc(g.phone)}</bdi>` : ''}</a>`).join('')}</div>`)}
      ${grp('בתי כנסת', shs, `<div class="list">${shs.map(s => `<a class="minirow" href="#shuls">${ic('shul')}<b>${esc(s.name)}</b>${s.address ? `<span class="muted">${esc(s.address)}</span>` : ''}</a>`).join('')}</div>`)}
    </section>`;
    if (!X.mine) loadMine();
    const mine = X.mine && !X.mine.loading ? X.mine : null;
    const row = (r, href, label) => `<div class="trow"><div><b>${esc(r.name)}</b><div class="small muted">${label} · עודכן ${esc(fmtDate(r.updated_at))}</div></div>${stChip(r.status)}<div class="tacts"><a class="btn sm" href="${href}">עדכון</a></div></div>`;
    const manage = mine && (mine.g.length || mine.s.length) ? `<section class="card"><h2>מה שאני מנהל</h2><div class="tbl">${mine.g.map(r => row(r, '#add-gmach', 'גמ"ח')).join('')}${mine.s.map(r => row(r, '#add-shul', 'בית כנסת')).join('')}</div><p class="small muted" style="margin:0">שינוי שם או כתובת עובר שוב לאישור מנהל. שינוי של זמנים ופרטי קשר מתעדכן מיד.</p></section>` : '';
    return favCard + manage;
  };

  /* ================= ניהול: דיווחים ================= */
  function admReports() {
    const all = A().data.reports || [];
    const list = all.filter(r => X.admF === 'all' || r.status === X.admF);
    const href = r => ({ f: '#families', b: '#businesses', g: '#gmachim', s: '#shuls', n: '#numbers' })[r.kind] || '#home';
    return `<section class="card"><h2>דיווחים על טעויות (${all.length})</h2>
      <div class="seg" role="group" aria-label="סינון">${[['new', 'חדשים'], ['done', 'טופלו'], ['all', 'הכל']].map(([k, l]) => `<button type="button" data-x-admf="${k}" aria-pressed="${X.admF === k}">${l}</button>`).join('')}</div>
      <div class="tbl">${list.map(r => `<div class="trow biz"><div><b>${esc(KIND_HE[r.kind] || '')}: ${esc(r.item_name)}</b><div class="small muted">${esc(REASONS[r.reason] || r.reason)} · ${esc(fmtTime(r.created_at))}</div>${r.note ? `<p style="margin:6px 0 0">${esc(r.note)}</p>` : ''}</div>${r.status === 'new' ? `<span class="status wait">${ic('clock')}חדש</span>` : `<span class="status ok">${ic('check')}טופל</span>`}
        <div class="tacts"><a class="btn sm" href="${href(r)}">לרשימה</a>${r.status === 'new' ? `<button type="button" class="btn primary sm" data-x-done="${r.id}">סימון שטופל</button>` : ''}${delBtn('reports:' + r.id)}</div></div>`).join('') || `<p class="muted">${X.admF === 'new' ? 'אין דיווחים חדשים.' : 'אין דיווחים ברשימה הזו.'}</p>`}</div>
      <p class="small muted" style="margin:0">מי שדיווח לא מוצג כאן. אפשר לשלוח עד 5 דיווחים ביום מכל משתמש.</p></section>`;
  }
  if (window.ADM_X) {
    const t0 = window.ADM_X.tabs;
    window.ADM_X.tabs = d => { const n = (d.reports || []).filter(r => r.status === 'new').length; return t0(d).concat([['reports', 'דיווחים' + (n ? ` (${n})` : '')]]); };
    window.ADM_X.bodies.reports = admReports;
  }

  /* ================= אירועים ================= */
  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.more) { openMore(d.more); return; }
    if (d.xAdmf) { X.admF = d.xAdmf; render(); return; }
    if (d.xDone) { adminDo(() => api.adminUpdate('reports', d.xDone, { status: 'done' }), 'סומן שטופל'); return; }
    switch (d.xAct) {
      case 'contact': { const r = REC[d.key]; if (r) saveContact(d.key[0], r); return; }
      case 'report': openReport(d.key); return;
      case 'report-send': sendReport(); return;
    }
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'rp-reason' && X.report) { X.report.reason = e.target.value; X.report.err = ''; }
  });
  document.addEventListener('input', e => { if (e.target.id === 'rp-note' && X.report) X.report.note = e.target.value; });
  // יציאה מהחשבון: מאפסים את מה שנטען לחשבון הקודם
  document.addEventListener('click', e => { if (e.target.closest('[data-act="logout"]')) { X.pulledFor = ''; X.favFam = null; X.mine = null; } }, true);
  window.addEventListener('hashchange', () => { if (location.hash === '#me') { X.mine = null; X.favFam = null; } });

  window.favPull();
})();
