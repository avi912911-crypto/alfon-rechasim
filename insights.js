/* אלפון רכסים, שלב 15: בניהול - כמה נכנסו וחיפשו היום, ושליטה בתוכן ובתזמון של המיילים. */
(() => {
  /* ---------- ספירה באתר: מספרים בלבד. מנהלים לא נספרים ---------- */
  const hit = k => { if (S.me.adminUser && api.live) return; api.siteHit(k).catch(() => { }); };
  setTimeout(() => {
    if (location.hash === '#admin-panel') return;
    try {
      if (!sessionStorage.getItem('alfon-in')) { sessionStorage.setItem('alfon-in', '1'); hit('visit'); }
      const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
      if (localStorage.getItem('alfon-day') !== day) { localStorage.setItem('alfon-day', day); hit('visitor'); }
    } catch (e) { }
  }, 3000);
  // חיפוש אחד = הקלדה שהסתיימה, ולא כל אות
  let tq = 0, last = '', wait = '';
  const flush = () => { clearTimeout(tq); if (wait && wait !== last) { last = wait; hit('search'); } wait = ''; };
  document.addEventListener('input', e => {
    const t = e.target; if (t.type !== 'search' || S.view === 'admin-panel') return;
    clearTimeout(tq); const v = norm(t.value); wait = v.length >= 2 ? v : ''; if (!v) last = ''; tq = setTimeout(flush, 1500);
  });
  window.addEventListener('hashchange', flush); window.addEventListener('pagehide', flush);
  document.addEventListener('click', e => { if (e.target.closest('[data-letter]:not([disabled]),[data-recent],[data-hletter]:not([disabled])')) hit('search'); });
  document.addEventListener('change', e => { if (e.target.dataset.filter === 'street' && e.target.value) hit('search'); });

  /* ---------- טעינה ---------- */
  const X = { stats: null, mail: null, form: null, kind: 'approved', loading: '', err: '' };
  async function load(k) {
    if (X.loading === k) return; X.loading = k; X.err = '';
    try {
      if (k === 'stats') X.stats = await api.siteStats();
      else { X.mail = await api.mailGet(); X.form = mk(X.mail); }
    } catch (e) { X.err = api.friendly(e); }
    X.loading = ''; render();
  }
  const mk = m => JSON.parse(JSON.stringify({ digest_on: m.digest_on, digest_empty: m.digest_empty, digest_hour: m.digest_hour, texts: Object.assign({}, m.defaults, m.texts) }));
  const box = (k, has) => X.err ? `<div class="note wait">${ic('alert')}<div>${esc(X.err)}</div></div><div><button type="button" class="btn" data-ins="${k}">ניסיון נוסף</button></div>` : has ? '' : `<div class="list" aria-busy="true"><div class="skel"><i></i><i></i></div></div>`;
  const auto = (k, has) => { if (!has && !X.err && !X.loading) setTimeout(() => load(k), 0); };

  /* ---------- כניסות וחיפושים ---------- */
  const nf = n => Number(n || 0).toLocaleString('he-IL');
  function vStats() {
    auto('stats', X.stats); if (!X.stats) return box('stats', false);
    const t = X.stats[0] || {}, max = Math.max(1, ...X.stats.map(r => Math.max(r.visit, r.search)));
    const K = (v, k) => `<div class="kpi"><div class="v">${nf(v)}</div><div class="k">${k}</div></div>`;
    const bar = (n, c) => `<span style="display:grid;grid-template-columns:44px minmax(0,1fr);align-items:center;gap:8px"><b style="font-variant-numeric:tabular-nums">${nf(n)}</b><span aria-hidden="true" style="height:10px;border-radius:5px;background:${c};width:${n ? Math.max(2, Math.round(n / max * 100)) : 0}%"></span></span>`;
    const dayName = d => new Date(d + 'T12:00:00').toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' });
    return `<div style="display:grid;gap:24px"><section class="card" aria-labelledby="ins-t"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2 id="ins-t">היום באתר</h2><button type="button" class="btn sm" data-ins="stats">${ic('clock')}רענון</button></div>
      <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${K(t.visit, 'כניסות')}${K(t.visitor, 'מבקרים שונים')}${K(t.search, 'חיפושים')}</div>
      <p class="small muted" style="margin:0">מבקר שונה הוא מכשיר אחד ביום. הכניסות של מנהלים מחוברים לא נספרות. האתר לא שומר מי נכנס ומה חיפש.</p></section>
      <section class="card"><h2>לפי ימים</h2><p class="small muted" style="margin:0">הספירה התחילה ביום ההתקנה. מוצגים עד 30 ימים.</p>
      <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;min-width:300px"><thead><tr>${['יום', 'כניסות', 'חיפושים'].map(h => `<th scope="col" style="text-align:start;padding:8px 0 8px 12px;border-bottom:1px solid var(--line)">${h}</th>`).join('')}</tr></thead>
      <tbody>${X.stats.map(r => `<tr><th scope="row" style="text-align:start;font-weight:500;padding:10px 0 10px 12px;border-bottom:1px solid var(--line)">${esc(dayName(r.day))}</th><td style="padding:10px 0 10px 12px;border-bottom:1px solid var(--line)">${bar(r.visit, 'var(--primary-2)')}</td><td style="padding:10px 0 10px 12px;border-bottom:1px solid var(--line)">${bar(r.search, 'var(--accent)')}</td></tr>`).join('')}</tbody></table></div></section></div>`;
  }

  /* ---------- מיילים ---------- */
  const MK = { approved: ['ההרשמה אושרה', 'נשלח למשפחה כשמאשרים אותה בפעם הראשונה.', ['{משפחה}']], again: ['השינויים אושרו', 'נשלח למשפחה כשמאשרים שינוי של שם או כתובת.', ['{משפחה}']], del_num: ['מספרים נמחקו', 'נשלח אחרי אישור של מחיקת מספרים. לא יוצא בשבת ובחג.', ['{משפחה}', '{פרטים}']], del_fam: ['המשפחה נמחקה', 'נשלח אחרי אישור של מחיקת משפחה. לא יוצא בשבת ובחג.', ['{משפחה}']], digest: ['הסיכום היומי', 'נשלח רק למנהלים, בשעה שבחרתם.', ['{בקשות}', '{המתנה}']] };
  const TAGS = { '{משפחה}': 'שם המשפחה', '{פרטים}': 'מה נמחק', '{בקשות}': 'כמה ממתינים', '{המתנה}': 'כמה זמן ממתינים', '{כפתור}': 'הכפתור' };
  const BTN = { approved: 'לאזור שלי', again: 'לאזור שלי', del_num: 'לאזור שלי', del_fam: 'להרשמה מחדש', digest: 'לאישור בניהול' };
  const fill = t => t.replace(/\{משפחה\}/g, 'ישראלי').replace(/\{פרטים\}/g, 'פלאפון 1, פקס').replace(/\{בקשות\}/g, '3 משפחות ממתינות לאישור').replace(/\{המתנה\}/g, 'הוותיקה ביותר ממתינה יומיים.');
  function previewHtml() {
    const t = X.form.texts[X.kind]; let ps = t.body.split(/\n[ \t]*\n+/).map(x => x.trim()).filter(Boolean); if (!ps.includes('{כפתור}')) ps.push('{כפתור}');
    return `<p style="margin:0 0 12px;padding-bottom:12px;border-bottom:1px solid var(--line)"><span class="small muted">נושא:</span> <b>${esc(fill(t.subj))}</b></p>${ps.map(x => x === '{כפתור}' ? `<p style="margin:6px 0 20px"><span style="display:inline-block;background:#103B70;color:#fff;padding:12px 22px;border-radius:10px;font-weight:700">${BTN[X.kind]}</span></p>` : `<p style="margin:0 0 14px">${esc(fill(x)).replace(/\n/g, '<br>')}</p>`).join('')}`;
  }
  const same = (a, b) => a.subj.trim() === b.subj.trim() && a.body.trim() === b.body.trim();
  const dirty = () => JSON.stringify(X.form) !== JSON.stringify(mk(X.mail));
  const kindName = m => { const t = /^test_/.test(m.kind), k = m.kind.replace('test_', ''); return (t ? 'ניסיון: ' : '') + (MK[k] ? MK[k][0] : k === 'alert' ? 'התראה על מכסת צפייה' : m.subj || 'מייל'); };
  function vMail() {
    auto('mail', X.mail); if (!X.mail) return box('mail', false);
    const f = X.form, k = X.kind, t = f.texts[k], D = X.mail.defaults;
    return `<div class="admin" style="margin-top:0"><div style="display:grid;gap:24px;min-width:0">
      ${X.mail.enabled ? '' : `<div class="note wait">${ic('alert')}<div><b>שליחת המיילים כבויה כרגע.</b></div></div>`}
      <section class="card"><h2>הסיכום היומי למנהלים</h2>
        <label class="check"><input type="checkbox" id="ml-on" data-mlc="digest_on" ${f.digest_on ? 'checked' : ''}><span><b>לשלוח סיכום יומי</b></span></label>
        <div class="f"><label for="ml-hour">באיזו שעה</label><select id="ml-hour" data-mlh="1" ${f.digest_on ? '' : 'disabled'}>${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === f.digest_hour ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select><span class="hint">הסיכום נשלח פעם אחת ביום. בשבת ובחג הוא לא נשלח.</span></div>
        <label class="check"><input type="checkbox" id="ml-empty" data-mlc="digest_empty" ${f.digest_empty ? 'checked' : ''} ${f.digest_on ? '' : 'disabled'}><span>לשלוח גם ביום שאין בו בקשות שממתינות</span></label></section>
      <section class="card"><h2>תוכן המיילים</h2>
        <div class="f"><label for="ml-kind">איזה מייל לערוך</label><select id="ml-kind" data-mlk="1">${Object.entries(MK).map(([x, v]) => `<option value="${x}" ${x === k ? 'selected' : ''}>${v[0]}${same(f.texts[x], D[x]) ? '' : ' (נוסח שלכם)'}</option>`).join('')}</select><span class="hint">${MK[k][1]}</span></div>
        <div class="f"><label for="ml-subj">נושא</label><input id="ml-subj" data-mlt="subj" maxlength="150" value="${esc(t.subj)}"></div>
        <div class="f"><label for="ml-body">תוכן</label><textarea id="ml-body" data-mlt="body" rows="12" maxlength="3000" style="width:100%;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;line-height:1.6;resize:vertical">${esc(t.body)}</textarea><span class="hint">שורה ריקה פותחת פסקה חדשה. מילים בסוגריים מתחלפות לבד בפרטים האמיתיים.</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="small muted">להוספה במקום הסמן:</span>${[...MK[k][2], '{כפתור}'].map(x => `<button type="button" class="btn sm" data-mltag="${x}">${TAGS[x]}</button>`).join('')}</div>
        ${same(t, D[k]) ? '' : '<div><button type="button" class="btn ghost sm" data-ins="reset">חזרה לנוסח הרגיל</button></div>'}</section>
      <div class="actions"><button type="button" class="btn" data-ins="test">שליחת ניסיון אליי</button><button type="button" class="btn primary" data-ins="save">שמירה</button></div></div>
      <div style="display:grid;gap:24px;min-width:0;align-content:start"><section class="card"><h2>כך המייל ייראה</h2><div id="ml-pv" style="overflow-wrap:anywhere">${previewHtml()}</div></section>
      <section class="card"><h2>המיילים האחרונים</h2><div class="tbl">${X.mail.recent.map(m => `<div class="trow"><div><b>${esc(kindName(m))}</b><div class="small muted" style="overflow-wrap:anywhere"><bdi>${esc(m.to)}</bdi> · ${esc(fmtTime(m.at))}</div></div>${m.sent ? `<span class="status ok">${ic('check')}נשלח</span>` : m.tries >= 5 ? `<span class="status bad">${ic('x')}לא נשלח</span>` : `<span class="status wait">${ic('clock')}ממתין</span>`}</div>`).join('') || '<p class="muted">עוד לא נשלחו מיילים.</p>'}</div></section></div></div>`;
  }
  async function save(quiet) {
    const bad = Object.keys(MK).find(k => !X.form.texts[k].subj.trim() || !X.form.texts[k].body.replace('{כפתור}', '').trim());
    if (bad) { X.kind = bad; render(); toast('צריך למלא נושא ותוכן'); return false; }
    try { await api.mailSave(X.form); X.mail = await api.mailGet(); X.form = mk(X.mail); if (!quiet) toast('נשמר'); render(); return true; } catch (e) { fail(e); return false; }
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => { const d = e.target.dataset; if (d.mlt && X.form) { X.form.texts[X.kind][d.mlt] = e.target.value; const p = document.getElementById('ml-pv'); if (p) p.innerHTML = previewHtml(); } });
  document.addEventListener('change', e => {
    const t = e.target, d = t.dataset; if (!X.form) return;
    if (d.mlc) { X.form[d.mlc] = t.checked; render(); } if (d.mlh) X.form.digest_hour = +t.value; if (d.mlk) { X.kind = t.value; render(); }
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ins],[data-mltag]'); if (!b) return;
    if (b.dataset.mltag) {
      const a = document.getElementById('ml-body'), g = b.dataset.mltag, own = g === '{כפתור}', s = a.selectionStart, ins = own ? '\n\n' + g + '\n\n' : g;
      const src = own ? a.value.slice(0, s).replace('{כפתור}', '') + ins + a.value.slice(a.selectionEnd).replace('{כפתור}', '') : a.value.slice(0, s) + ins + a.value.slice(a.selectionEnd);
      X.form.texts[X.kind].body = own ? src.replace(/\n{3,}/g, '\n\n').trim() : src; render(); const n = document.getElementById('ml-body'); n.focus(); if (!own) n.setSelectionRange(s + ins.length, s + ins.length); return;
    }
    switch (b.dataset.ins) {
      case 'stats': X.err = ''; load('stats'); return;
      case 'mail': X.err = ''; load('mail'); return;
      case 'reset': X.form.texts[X.kind] = JSON.parse(JSON.stringify(X.mail.defaults[X.kind])); render(); toast('הנוסח הרגיל חזר. לחצו על שמירה'); return;
      case 'save': b.disabled = true; if (!(await save())) b.disabled = false; return;
      case 'test':
        if (dirty()) { toast('קודם לוחצים על שמירה, ואז שולחים ניסיון'); return; }
        b.disabled = true; try { toast('הניסיון נשלח אל ' + await api.mailTest(X.kind)); } catch (er) { fail(er); } b.disabled = false; return;
    }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-act="adm-refresh"]')) { X.stats = null; if (!X.form || !dirty()) X.mail = X.form = null; } if (e.target.closest('[data-act="logout"]')) { X.stats = X.mail = X.form = null; X.err = ''; } }, true);

  if (window.ADM_X) { const t0 = window.ADM_X.tabs; window.ADM_X.tabs = d => t0(d).concat([['stats', 'כניסות וחיפושים'], ['mail', 'מיילים']]); Object.assign(window.ADM_X.bodies, { stats: vStats, mail: vMail }); }
})();
