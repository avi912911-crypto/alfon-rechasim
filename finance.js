/* אלפון רכסים, שלב 16: הכנסות, הוצאות וסיכום חודשי. מעקב פנימי למנהלים בלבד. */
(() => {
  const CAT = { out: { print: 'דפוס', ship: 'משלוחים', ads: 'פרסום', site: 'אתר ותוכנות', fees: 'עמלות סליקה', office: 'ציוד ומשרד', pro: 'אנשי מקצוע', other: 'אחר' }, in: { biz: 'רישום עסקים', print: 'אלפון מודפס', ads: 'פרסום באתר', support: 'תמיכה וחסות', other: 'אחר' } };
  const catOf = r => (r.kind === 'out' ? CAT.out : CAT.in)[r.cat] || 'אחר';
  const KN = { in: 'הכנסה', out: 'הוצאה', refund: 'החזר' };
  const F = { data: null, loading: false, err: '', month: '', seg: 'all', q: '', form: null, file: null, busy: false, tick: 0 };
  // החישוב באגורות, כדי שלא יהיו שגיאות עיגול
  const ag = n => Math.round(Number(n) * 100);
  const money = a => `<bdi dir="ltr">${a < 0 ? '-' : ''}₪${(Math.abs(a) / 100).toLocaleString('he-IL', { minimumFractionDigits: a % 100 ? 2 : 0, maximumFractionDigits: 2 })}</bdi>`;
  const mName = m => new Date(m + '-15T12:00:00').toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
  const dName = d => new Date(d + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const shift = (m, n) => { const [y, k] = m.split('-').map(Number), t = y * 12 + k - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
  const thisMonth = () => F.data.today.slice(0, 7);
  function sum(rows) { const s = { in: 0, out: 0, refund: 0 }; rows.forEach(r => { s[r.kind] += ag(r.amount); }); s.net = s.in - s.refund; s.left = s.net - s.out; return s; }
  const ofMonth = m => F.data.rows.filter(r => r.day.slice(0, 7) === m);

  async function load() {
    if (F.loading) return; F.loading = true; F.err = ''; const t = F.tick;
    try { const d = await api.finLoad(); if (t === F.tick) { F.data = d; if (!F.month) F.month = thisMonth(); } } catch (e) { F.err = api.friendly(e); }
    F.loading = false; if (A().tab === 'finance') render();
  }

  /* ---------- מסך ---------- */
  function vFinance(d) {
    if (!F.data && !F.err && !F.loading) setTimeout(load, 0);
    if (!F.data) return F.err ? `<div class="note wait">${ic('alert')}<div>${esc(F.err)}</div></div><div style="margin-top:12px"><button type="button" class="btn" data-fin="reload">ניסיון נוסף</button></div>` : `<div class="list" aria-busy="true"><div class="skel"><i></i><i></i></div></div>`;
    const m = F.month, s = sum(ofMonth(m)), prev = sum(ofMonth(shift(m, -1))), wait = (d.shopOrders || []).filter(o => o.status === 'new').length + d.orders.filter(o => o.status === 'new').length;
    const K = (v, k, sub = '') => `<div class="kpi"><div class="v" style="font-size:clamp(22px,5.5vw,32px)">${money(v)}</div><div class="k">${k}${sub ? `<br>${sub}` : ''}</div></div>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:24px">
      ${F.err ? `<div class="note wait">${ic('alert')}<div>${esc(F.err)}</div></div>` : ''}
      ${F.form ? formHtml() : `<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-fin="new-out">הוספת הוצאה</button><button type="button" class="btn" data-fin="new-in">הוספת הכנסה</button></div>`}
      <section class="card" aria-labelledby="fin-m"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2 id="fin-m" aria-live="polite">${mName(m)}</h2>
        <div style="display:flex;gap:8px"><button type="button" class="btn sm" data-fin="prev">חודש קודם</button><button type="button" class="btn sm" data-fin="next" ${m >= thisMonth() ? 'disabled' : ''}>חודש הבא</button></div></div>
        <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))">${K(s.net, 'נכנס', s.refund ? `אחרי החזרים של ${money(s.refund)}` : '')}${K(s.out, 'יצא')}${K(Math.abs(s.left), s.left < 0 ? '<b style="color:var(--bad)">הפסד החודש</b>' : 'רווח החודש')}</div>
        <p class="small muted" style="margin:0">ב${mName(shift(m, -1))}: ${prev.in || prev.out || prev.refund ? `${prev.left < 0 ? 'הפסד' : 'רווח'} של ${money(Math.abs(prev.left))}` : 'אין רישומים'}.</p>
        ${wait ? `<div class="note wait">${ic('clock')}<div>${wait === 1 ? 'רכישה אחת ממתינה לאישור תשלום. היא תיכנס' : wait + ' רכישות ממתינות לאישור תשלום. הן ייכנסו'} לכאן אחרי האישור.</div></div>` : ''}</section>
      ${listHtml(m)}${fixedHtml()}${yearHtml()}
      <p class="small muted" style="margin:0">זה מעקב פנימי. הוא לא מחליף קבלות, חשבוניות או הנהלת חשבונות. הסכומים נרשמים כמו שהוקלדו, בלי חישוב של מע"מ או מסים.</p></div>`;
  }
  function filtered(m) {
    const q = norm(F.q); return (q ? F.data.rows : ofMonth(m)).filter(r => (F.seg === 'all' || (F.seg === 'out' ? r.kind === 'out' : r.kind !== 'out')) && (!q || norm([r.name, r.who, r.note, catOf(r), Number(r.amount)].join(' ')).includes(q)));
  }
  function rowsHtml(m) {
    const l = filtered(m); if (!l.length) return `<p class="muted">${F.q.trim() ? 'לא נמצאו רישומים.' : 'אין רישומים בחודש הזה.'}</p>`;
    return l.slice(0, 300).map(r => {
      const auto = r.source === 'shop' || r.source === 'print', key = 'fin:' + r.id;
      return `<div class="trow"><div style="min-width:0;overflow-wrap:anywhere"><b>${esc(r.name)}</b><div class="small muted">${dName(r.day)} · ${esc(catOf(r))}${r.who ? ` · ${r.kind === 'out' ? 'הוציא: ' : ''}${esc(r.who)}` : ''}${auto ? ' · נרשם מרכישה' : r.source === 'fixed' ? ' · הוצאה קבועה' : ''}</div>${r.note ? `<div class="small">${esc(r.note)}</div>` : ''}</div>
        <div style="text-align:end"><b style="font-size:18px;font-variant-numeric:tabular-nums">${money(ag(r.amount))}</b><div class="small ${r.kind === 'in' ? '' : 'muted'}">${KN[r.kind]}</div></div>
        <div class="tacts">${r.receipt ? `<button type="button" class="btn sm" data-fin="receipt" data-id="${r.id}">קבלה</button>` : ''}<button type="button" class="btn sm" data-fin="edit" data-id="${r.id}" aria-label="${auto && r.kind === 'in' ? 'הערה' : 'עריכה'}: ${esc(r.name)}">${auto && r.kind === 'in' ? 'הערה' : 'עריכה'}</button>${auto ? '' : A().confirm === key ? `<button type="button" class="btn danger sm" data-fin="del" data-id="${r.id}">לחצו שוב למחיקה</button>` : `<button type="button" class="btn sm" data-askdel="${key}">מחיקה</button>`}</div></div>`;
    }).join('') + (l.length > 300 ? '<p class="muted">מוצגים 300 הרישומים הראשונים. אפשר לצמצם בחיפוש.</p>' : '');
  }
  function listHtml(m) {
    return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2 id="fin-lt">${F.q.trim() ? 'תוצאות בכל החודשים' : 'הרישומים של ' + mName(m)}</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-fin="xl-month">החודש לאקסל</button><button type="button" class="btn sm" data-fin="xl-all">הכול לאקסל</button></div></div>
      <div class="two"><div class="f"><label for="fin-q">חיפוש בכל החודשים</label><input id="fin-q" type="text" autocomplete="off" value="${esc(F.q)}" placeholder="שם, סכום או הערה"></div>
      <div class="f"><label for="fin-seg">מה להציג</label><select id="fin-seg">${[['all', 'הכול'], ['in', 'הכנסות והחזרים'], ['out', 'הוצאות']].map(([k, l]) => `<option value="${k}" ${F.seg === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      <div class="tbl" id="fin-rows">${rowsHtml(m)}</div></section>`;
  }
  function fixedHtml() {
    const l = F.data.fixed; if (!l.length) return '';
    return `<section class="card"><h2>הוצאות קבועות</h2><p class="small muted" style="margin:0">נרשמות לבד פעם בחודש. שינוי סכום חל מהרישום הבא.</p><div class="tbl">${l.map(x => { const key = 'finx:' + x.id; return `<div class="trow"><div style="min-width:0;overflow-wrap:anywhere"><b>${esc(x.name)}</b><div class="small muted">ב-${+x.starts.slice(8)} בכל חודש · ${esc(CAT.out[x.cat] || 'אחר')}${x.who ? ' · הוציא: ' + esc(x.who) : ''}${x.starts > F.data.today ? ' · מתחיל ב-' + dName(x.starts) : ''}</div></div><b style="font-variant-numeric:tabular-nums">${money(ag(x.amount))}</b><div class="tacts"><button type="button" class="btn sm" data-fin="edit-fixed" data-id="${x.id}">עריכה</button>${A().confirm === key ? `<button type="button" class="btn danger sm" data-fin="stop-fixed" data-id="${x.id}">לחצו שוב להפסקה</button>` : `<button type="button" class="btn sm" data-askdel="${key}">הפסקה</button>`}</div></div>`; }).join('')}</div></section>`;
  }
  function yearHtml() {
    const all = F.data.rows.map(r => r.day.slice(0, 7)), first = all.length ? all.reduce((a, b) => a < b ? a : b) : thisMonth(), ms = [];
    for (let m = thisMonth(); m >= first && ms.length < 12; m = shift(m, -1)) ms.push(m);
    const T = 'padding:10px 0 10px 12px;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums;white-space:nowrap', data = ms.map(m => [m, sum(ofMonth(m))]), tot = k => data.reduce((a, x) => a + x[1][k], 0);
    return `<section class="card"><h2>לפי חודשים</h2><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>${['חודש', 'נכנס', 'יצא', 'רווח'].map(h => `<th scope="col" style="text-align:start;${T}">${h}</th>`).join('')}</tr></thead>
      <tbody>${data.map(([m, s]) => `<tr><th scope="row" style="text-align:start;font-weight:500;${T}"><button type="button" class="btn ghost sm" style="padding-inline:0" data-fin="month" data-id="${m}" ${m === F.month ? 'aria-current="true"' : ''}>${mName(m)}</button></th><td style="${T}">${money(s.net)}</td><td style="${T}">${money(s.out)}</td><td style="${T}"><b ${s.left < 0 ? 'style="color:var(--bad)"' : ''}>${money(s.left)}</b></td></tr>`).join('')}</tbody>
      ${ms.length > 1 ? `<tfoot><tr><th scope="row" style="text-align:start;${T}">סך הכול</th><td style="${T}"><b>${money(tot('net'))}</b></td><td style="${T}"><b>${money(tot('out'))}</b></td><td style="${T}"><b>${money(tot('left'))}</b></td></tr></tfoot>` : ''}</table></div></section>`;
  }

  /* ---------- טופס ---------- */
  function openForm(kind, r, fixedId) {
    F.file = null;
    F.form = r ? { kind, id: fixedId ? '' : r.id, fixedId: fixedId || '', source: r.source || '', amount: String(Number(r.amount)), day: r.day || '', name: r.name, who: r.who, cat: r.cat, note: r.note, receipt: r.receipt || '', fixed: false, errors: {} }
      : { kind, id: '', fixedId: '', source: '', amount: '', day: F.data.today, name: '', who: '', cat: 'other', note: '', receipt: '', fixed: false, errors: {} };
    render(); const el = document.getElementById(['shop', 'print'].includes(F.form.source) && kind === 'in' ? 'ff-note' : 'ff-amount'); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
  }
  function formHtml() {
    const f = F.form, e = f.errors, auto = ['shop', 'print'].includes(f.source), lock = auto && f.kind === 'in', edit = f.id || f.fixedId;
    const I = (k, label, attrs = '', hint = '') => `<div class="f"><label for="ff-${k}">${label}</label><input id="ff-${k}" data-ff="${k}" ${attrs} value="${esc(f[k])}" ${e[k] ? 'aria-invalid="true"' : ''} aria-describedby="ff-${k}-h ff-${k}-e">${hint ? `<span class="hint" id="ff-${k}-h">${hint}</span>` : ''}${err(e[k], `ff-${k}-e`)}</div>`;
    const whos = [...new Set(F.data.rows.filter(r => r.kind === 'out').map(r => r.who).filter(Boolean))].slice(0, 30);
    return `<section class="card" aria-labelledby="ff-t"><h2 id="ff-t">${f.fixedId ? 'עריכת הוצאה קבועה' : (edit ? 'עריכת ' : 'הוספת ') + KN[f.kind]}</h2>
      ${lock ? `<p style="margin:0"><b>${esc(f.name)}</b> · ${money(ag(f.amount))}. ההכנסה נרשמה מרכישה, ולכן אי אפשר לשנות כאן את הסכום. אפשר להוסיף הערה או קובץ.</p>` : `
      <div class="two">${I('amount', 'סכום בשקלים', 'inputmode="decimal" autocomplete="off" dir="ltr" style="text-align:right"', f.kind === 'refund' ? 'נרשם ההחזר המלא. אם החזרתם פחות, מתקנים כאן.' : '')}${f.fixedId ? '' : I('day', f.fixed ? 'תאריך התשלום הראשון' : 'תאריך', 'type="date"', f.fixed ? 'מכאן ייקבע גם היום בחודש' : '')}</div>
      ${auto ? '' : `<div class="two">${I('name', 'על מה', 'maxlength="160"')}${I('who', f.kind === 'out' ? 'מי הוציא' : 'ממי התקבל <span class="hint">(לא חובה)</span>', `maxlength="60" ${f.kind === 'out' ? 'list="ff-whos"' : ''}`)}</div><datalist id="ff-whos">${whos.map(w => `<option value="${esc(w)}">`).join('')}</datalist>
      <div class="f"><label for="ff-cat">קטגוריה</label><select id="ff-cat" data-ff="cat">${Object.entries(CAT[f.kind]).map(([k, l]) => `<option value="${k}" ${f.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`}
      ${!edit && f.kind === 'out' ? `<label class="check"><input type="checkbox" id="ff-fixed" ${f.fixed ? 'checked' : ''}><span><b>הוצאה קבועה</b><br><span class="small muted">תירשם לבד בכל חודש, עד שתפסיקו אותה</span></span></label>` : ''}`}
      ${I('note', 'הערה <span class="hint">(לא חובה)</span>', 'maxlength="500"')}
      ${f.fixed || f.fixedId ? '' : `<div class="f"><label for="ff-file">צילום קבלה <span class="hint">(לא חובה)</span></label><input id="ff-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" style="padding-block:12px" aria-describedby="ff-file-h ff-file-e"><span class="hint" id="ff-file-h">${F.file ? 'נבחר: ' + esc(F.file.name) : f.receipt ? 'כבר שמורה קבלה. קובץ חדש יחליף אותה.' : 'תמונה או מסמך סרוק. רק מנהלים יכולים לראות.'}</span>${err(e.file, 'ff-file-e')}</div>`}
      <div class="actions"><button type="button" class="btn" data-fin="close">ביטול</button><button type="button" class="btn primary" data-fin="save" ${F.busy ? 'disabled' : ''}>${F.busy ? 'שומר…' : 'שמירה'}</button></div></section>`;
  }
  // צילום מהטלפון שוקל הרבה. מקטינים אותו לפני השמירה
  async function shrink(file) {
    if (!/^image\//.test(file.type)) return file;
    try {
      const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); return out && out.size < file.size ? new File([out], 'receipt.jpg', { type: 'image/jpeg' }) : file;
    } catch (e) { return file; }
  }
  async function save() {
    const f = F.form, er = {}, amt = f.amount.replace(/[,₪\s]/g, ''), auto = ['shop', 'print'].includes(f.source), lock = auto && f.kind === 'in'; if (F.busy) return;
    if (!lock) {
      if (!/^\d{1,7}(\.\d{1,2})?$/.test(amt) || !+amt) er.amount = 'צריך סכום גדול מאפס, למשל 120 או 49.90';
      if (!f.fixedId) { if (!/^\d{4}-\d\d-\d\d$/.test(f.day) || f.day < '2020-01-01') er.day = 'צריך לבחור תאריך'; else if (!f.fixed && f.day > F.data.today) er.day = 'התאריך עוד לא הגיע'; else if (f.fixed && Math.abs(new Date(f.day) - new Date(F.data.today)) > 700 * 864e5) er.day = 'התאריך רחוק מדי'; }
      if (!auto && !f.name.trim()) er.name = 'צריך לכתוב על מה'; if (!auto && f.kind === 'out' && !f.who.trim()) er.who = 'צריך לכתוב מי הוציא';
    }
    if (F.file && !f.fixed) { if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(F.file.type)) er.file = 'אפשר לצרף תמונה או מסמך סרוק'; else if (F.file.type === 'application/pdf' && F.file.size > 5e6) er.file = 'הקובץ גדול מדי. עד 5 מגה'; }
    f.errors = er; if (Object.keys(er).length) { render(); const x = document.getElementById('ff-' + Object.keys(er)[0]); if (x) x.focus(); return; }
    F.busy = true; render(); let up = '';
    try {
      const row = lock ? { note: f.note.trim() } : auto ? { amount: +amt, day: f.day, note: f.note.trim() } : { amount: +amt, name: f.name.trim(), who: f.who.trim(), cat: f.cat, note: f.note.trim() };
      if (f.fixedId) await api.finFixedSave(f.fixedId, row);
      else if (f.fixed) await api.finFixedSave('', Object.assign(row, { starts: f.day }));
      else {
        if (F.file) { const small = await shrink(F.file); if (small.size > 5e6) throw new Error('payload too large receipt'); up = row.receipt = await api.finUpload(small); }
        if (!auto) row.day = f.day;
        await api.finSave(f.id, f.id ? row : Object.assign(row, { kind: f.kind }));
        if (up && f.receipt) api.finRemoveFile(f.receipt).catch(() => { });
        F.month = lock ? F.month : f.day.slice(0, 7);
      }
      F.form = null; F.file = null; F.q = ''; toast('נשמר'); F.tick++; F.loading = false; await load();
    } catch (e) { if (up) api.finRemoveFile(up).catch(() => { }); fail(e); }
    F.busy = false; render();
  }

  /* ---------- אקסל ---------- */
  function excel(all) {
    const rows = (all ? F.data.rows : ofMonth(F.month)).slice().reverse(), s = sum(rows), n = a => (a / 100).toFixed(2), v = (r, k) => r.kind === k ? Number(r.amount).toFixed(2) : '';
    downloadCSV(all ? 'הכנסות-והוצאות' : 'הכנסות-והוצאות-' + F.month, ['תאריך', 'סוג', 'על מה', 'קטגוריה', 'מי', 'הכנסה', 'החזר', 'הוצאה', 'קבלה', 'הערה'],
      [...rows.map(r => [dName(r.day), KN[r.kind], r.name, catOf(r), r.who, v(r, 'in'), v(r, 'refund'), v(r, 'out'), r.receipt ? 'יש' : '', r.note]), ['', '', 'סך הכול', '', '', n(s.in), n(s.refund), n(s.out), '', ''], ['', '', s.left < 0 ? 'הפסד' : 'רווח', '', '', n(Math.abs(s.left)), '', '', '', '']]);
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => {
    const t = e.target; if (t.dataset.ff && F.form) F.form[t.dataset.ff] = t.value;
    if (t.id === 'fin-q') { F.q = t.value; document.getElementById('fin-rows').innerHTML = rowsHtml(F.month); document.getElementById('fin-lt').textContent = F.q.trim() ? 'תוצאות בכל החודשים' : 'הרישומים של ' + mName(F.month); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (t.id === 'fin-seg') { F.seg = t.value; render(); }
    if (t.id === 'ff-fixed') { F.form.fixed = t.checked; if (t.checked) F.file = null; render(); }
    if (t.id === 'ff-file') { F.file = t.files[0] || null; document.getElementById('ff-file-h').textContent = F.file ? 'נבחר: ' + F.file.name : ''; }
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-fin]'); if (!b) return; const id = b.dataset.id, r = F.data && F.data.rows.find(x => x.id === id);
    const act = async (fn, msg) => { if (F.busy) return; F.busy = true; try { await fn(); toast(msg); A().confirm = ''; F.tick++; F.loading = false; await load(); } catch (x) { fail(x); } F.busy = false; };
    switch (b.dataset.fin) {
      case 'reload': load(); render(); return;
      case 'new-out': openForm('out'); return;
      case 'new-in': openForm('in'); return;
      case 'edit': openForm(r.kind, r); return;
      case 'edit-fixed': openForm('out', F.data.fixed.find(x => x.id === id), id); return;
      case 'close': F.form = null; F.file = null; render(); return;
      case 'save': save(); return;
      case 'prev': F.month = shift(F.month, -1); render(); return;
      case 'next': F.month = shift(F.month, 1); render(); return;
      case 'month': F.month = id; F.q = ''; render(); document.querySelector('.adm-body').scrollIntoView({ block: 'start' }); return;
      case 'xl-month': excel(false); return;
      case 'xl-all': excel(true); return;
      case 'del': act(async () => { await api.finDelete(id); if (r.receipt) api.finRemoveFile(r.receipt).catch(() => { }); }, 'הרישום נמחק'); return;
      case 'stop-fixed': act(() => api.finFixedDelete(id), 'ההוצאה הקבועה הופסקה. מה שכבר נרשם נשאר'); return;
      case 'receipt': { // פותחים חלון לפני ההמתנה, כדי שהדפדפן לא יחסום אותו
        const w = window.open('', '_blank'); try { const u = await api.finFileUrl(r.receipt); if (w) { w.opener = null; w.location.href = u; } else location.href = u; } catch (x) { if (w) w.close(); fail(x); } return;
      }
    }
  });
  const clear = () => { F.tick++; F.loading = false; F.data = null; F.err = ''; };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-atab="finance"]')) { F.err = ''; if (F.data) setTimeout(load, 0); }
    if (e.target.closest('[data-act="adm-refresh"]')) clear();
    if (e.target.closest('[data-act="logout"]')) { clear(); F.form = F.file = null; F.q = F.month = ''; }
  }, true);
  if (window.ADM_X) { const t0 = window.ADM_X.tabs; window.ADM_X.tabs = d => { const t = t0(d), i = t.findIndex(x => x[0] === 'shop'); t.splice(i + 1, 0, ['finance', 'הכנסות והוצאות']); return t; }; window.ADM_X.bodies.finance = vFinance; }
})();
