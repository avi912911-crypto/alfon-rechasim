/* אלפון רכסים, שלב 4: קליטת הרשמות מנדרים פלוס בניהול.
   קורא קובץ, בודק מה חסר, מזהה משפחה שכבר קיימת, והמנהל מחליט. נטען אחרי extras.js. */
(function () {
  const N = window.M4 = { file: null, map: {}, err: '', busy: false, sheet: null, imp: null };
  const PH = ['home', 'm1', 'm2', 'fax'];
  const VISK = [['addr', 'street', 'כתובת'], ['home', 'home', 'טלפון בית'], ['m1', 'm1', 'פלאפון 1'], ['m2', 'm2', 'פלאפון 2'], ['fax', 'fax', 'פקס'], ['email', 'email', 'מייל']];
  const VT = { p: 'כולם', m: 'רק רשומים', h: 'אף אחד' };
  // השדות שלנו: מפתח, שם, ומילים שלפיהן מנחשים את העמודה בקובץ
  const COLS = [
    ['ext_id', 'מספר הרשמה', /^(מזהה|מספר (הרשמה|רישום|טופס|רשומה|אסמכתא)|אסמכתא|id)$/i], ['submitted_at', 'תאריך ההרשמה', /^תאריך|זמן (הרשמה|רישום|שליחה)/],
    ['last_name', 'שם משפחה', /^(שם )?משפחה$/], ['first_name', 'שם פרטי', /^(שם )?פרטי$/], ['street', 'רחוב', /^רחוב$|^שם רחוב/], ['house_num', 'מספר בית', /^(מספר|מס'?) ?(ה)?בית$|^בית$/],
    ['home', 'טלפון בית', /^טלפון( ב?בית)?$/], ['m1', 'פלאפון 1', /^(פלאפון|נייד|טלפון נייד|סלולרי)( 1)?$/], ['m1_name', 'שם בעל פלאפון 1', /^שם.*(פלאפון|נייד).*1/],
    ['m2', 'פלאפון 2', /^(פלאפון|נייד|טלפון נייד|סלולרי) (2|נוסף)$/], ['m2_name', 'שם בעל פלאפון 2', /^שם.*(פלאפון|נייד).*2/], ['fax', 'פקס', /^פקס$/],
    ['email', 'מייל להצגה באלפון', /^(מייל|דוא"?ל|אימייל)( להצגה.*)?$/], ['manage_email', 'מייל לניהול הרישום', /^(מייל|דוא"?ל|אימייל).*ניהול/],
    ['vis_addr', 'מי רואה את הכתובת', /^מי.*כתובת/], ['vis_home', 'מי רואה את טלפון הבית', /^מי.*טלפון/], ['vis_m1', 'מי רואה את פלאפון 1', /^מי.*(פלאפון|נייד).*1/], ['vis_m2', 'מי רואה את פלאפון 2', /^מי.*(פלאפון|נייד).*2/], ['vis_fax', 'מי רואה את הפקס', /^מי.*פקס/], ['vis_email', 'מי רואה את המייל', /^מי.*(מייל|דוא)/],
    ['in_print', 'להופיע באלפון המודפס', /^(להופיע )?.*מודפס/], ['print_phones', 'טלפונים באלפון המודפס', /טלפונים.*(מודפס|הדפסה)/],
    ['wants_updates', 'עדכונים במייל', /עדכונים/], ['consent', 'אישור מדיניות הפרטיות', /פרטיות/]
  ];
  const MISS = { last_name: 'שם משפחה', first_name: 'שם פרטי', street: 'רחוב', phone: 'טלפון אחד לפחות', print: 'בחירה לגבי האלפון המודפס', consent: 'אישור מדיניות הפרטיות', bad_home: 'טלפון בית לא תקין', bad_m1: 'פלאפון 1 לא תקין', bad_m2: 'פלאפון 2 לא תקין', bad_fax: 'פקס לא תקין' };
  VISK.forEach(([k, , l]) => { MISS['vis_' + k] = 'מי רואה: ' + l; });
  LOG_T.family_requests = 'בקשה מנדרים פלוס';

  /* ================= בדיקות ================= */
  // אותה בדיקה נעשית שוב בשרת לפני אישור
  function missing(d) {
    const m = [], v = d.vis || {}; let n = 0;
    ['last_name', 'first_name', 'street'].forEach(k => { if (!(d[k] || '').trim()) m.push(k); });
    PH.forEach(k => { if ((d[k] || '').trim()) { if (!/^0\d{8,9}$/.test(dig(d[k]))) m.push('bad_' + k); else if (k !== 'fax') n++; } });
    if (!n) m.push('phone');
    VISK.forEach(([k, f]) => { if ((d[f] || '').trim() && !VT[v[k]]) m.push('vis_' + k); });
    if (typeof d.in_print !== 'boolean' || (d.in_print && typeof d.print_phones !== 'boolean')) m.push('print');
    if (!d.consent_at) m.push('consent');
    return m;
  }
  const phonesOfRow = r => ['home', 'm1', 'm2'].map(k => dig(r[k])).filter(x => x.length >= 9);
  const sameFam = (a, b) => {
    const pa = phonesOfRow(a); if (phonesOfRow(b).some(x => pa.includes(x))) return true;
    const nm = r => norm((r.last_name || '') + '|' + (r.first_name || '')), ad = r => norm(r.street) + '|' + String(r.house_num || '').trim();
    return !!a.last_name && !!a.street && nm(a) === nm(b) && ad(a) === ad(b);
  };
  const matches = d => (A().data.families || []).filter(f => sameFam(d, f));
  const pend = d => (d.famreqs || []).filter(r => r.status === 'pending');

  /* ================= קריאת הקובץ ================= */
  async function unzip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf); let p = buf.byteLength - 22;
    while (p >= 0 && dv.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw new Error('file');
    let n = dv.getUint16(p + 10, true), o = dv.getUint32(p + 16, true); const out = {};
    while (n--) {
      const nl = dv.getUint16(o + 28, true), name = new TextDecoder().decode(u8.subarray(o + 46, o + 46 + nl));
      out[name] = { method: dv.getUint16(o + 10, true), size: dv.getUint32(o + 20, true), full: dv.getUint32(o + 24, true), at: dv.getUint32(o + 42, true) };
      o += 46 + nl + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true);
    }
    return async name => {
      const e = out[name]; if (!e) return null; if (e.full > 4e7) throw new Error('big');
      const s = e.at + 30 + dv.getUint16(e.at + 26, true) + dv.getUint16(e.at + 28, true), part = u8.slice(s, s + e.size);
      const txt = e.method === 0 ? new TextDecoder().decode(part) : await new Response(new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      return new DOMParser().parseFromString(txt, 'application/xml');
    };
  }
  const tags = (x, t) => [...x.getElementsByTagNameNS('*', t)];
  async function readXlsx(buf) {
    const get = await unzip(buf), ss = await get('xl/sharedStrings.xml');
    const text = si => tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
    const strs = ss ? tags(ss, 'si').map(text) : [];
    let path = 'xl/worksheets/sheet1.xml';
    const wb = await get('xl/workbook.xml'), rel = await get('xl/_rels/workbook.xml.rels');
    if (wb && rel && tags(wb, 'sheet')[0]) {
      const id = tags(wb, 'sheet')[0].getAttribute('r:id'), r = tags(rel, 'Relationship').find(x => x.getAttribute('Id') === id);
      if (r) { const t = r.getAttribute('Target'); path = t[0] === '/' ? t.slice(1) : 'xl/' + t; }
    }
    const sh = await get(path); if (!sh) throw new Error('file');
    return tags(sh, 'row').map(row => {
      const out = [];
      tags(row, 'c').forEach((c, i) => {
        const ref = (c.getAttribute('r') || '').replace(/\d/g, ''); const col = ref ? [...ref].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : i;
        const v = tags(c, 'v')[0], t = c.getAttribute('t');
        out[col] = t === 's' ? strs[+v.textContent] || '' : t === 'inlineStr' ? text(c) : v ? v.textContent : '';
      });
      return Array.from(out, x => String(x || '').trim());
    });
  }
  function readCsv(t) {
    const first = t.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && !cur) q = true;
      else if (c === sep) { row.push(cur.trim()); cur = ''; }
      else if (c === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
    if (cur || row.length) { row.push(cur.trim()); rows.push(row); }
    return rows.map(r => r.map(x => { const m = /^="?(.*?)"?$/.exec(x); return m ? m[1] : x; }));
  }
  function decode(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (_) { return new TextDecoder('windows-1255').decode(buf); }
  }
  async function readFile(f) {
    if (f.size > 5e6) throw new Error('big');
    const buf = await f.arrayBuffer(), b = new Uint8Array(buf); let rows;
    if (b[0] === 0x50 && b[1] === 0x4B) rows = await readXlsx(buf);
    else if (b[0] === 0xD0 && b[1] === 0xCF) throw new Error('xls');
    else {
      const t = decode(buf).replace(/^﻿/, '');
      if (/^\s*<[\s\S]*<table/i.test(t)) rows = [...new DOMParser().parseFromString(t, 'text/html').querySelectorAll('tr')].map(r => [...r.children].map(c => c.textContent.trim()));
      else rows = readCsv(t);
    }
    const h = rows.findIndex(r => r.filter(Boolean).length >= 3); if (h < 0) throw new Error('empty');
    const body = rows.slice(h + 1).filter(r => r.some(Boolean));
    if (!body.length) throw new Error('empty'); if (body.length > 3000) throw new Error('big');
    return { name: f.name, head: rows[h], rows: body };
  }
  const FERR = { big: 'הקובץ גדול מדי. אפשר עד 3,000 שורות ועד 5 מגה.', xls: 'זה קובץ אקסל בפורמט ישן. פותחים אותו באקסל, בוחרים "שמירה בשם" ואת הסוג "חוברת עבודה של אקסל", ומעלים שוב.', empty: 'לא מצאנו בקובץ שורת כותרות ונרשמים.' };

  /* ================= משורה בקובץ לבקשה ================= */
  function phone(v) {
    let d = dig(v); if (!d) return '';
    if (d.startsWith('972')) d = '0' + d.slice(3);
    else if (d[0] !== '0' && (d.length === 8 || (d.length === 9 && /[57]/.test(d[0])))) d = '0' + d; // אקסל מוחק את האפס הראשון
    return d.length === 10 ? d.slice(0, 3) + '-' + d.slice(3) : d.length === 9 ? d.slice(0, 2) + '-' + d.slice(2) : String(v).slice(0, 20);
  }
  const yes = v => { v = String(v || '').trim(); return !v ? null : /^(לא|אין|בלי|0|false|no)(\s|$)/i.test(v) ? false : /^(כן|מאשר|מסכים|אישר|קראתי|עם|1|v|true|yes|on)/i.test(v) ? true : null; };
  const vis = v => { v = String(v || ''); return /אף אחד|לא מוצג|לא להציג|מוסתר/.test(v) ? 'h' : /רשומים/.test(v) ? 'm' : /כולם|לכל/.test(v) ? 'p' : ''; };
  function when(v) {
    v = String(v || '').trim(); let d = null, m;
    if (/^\d{5}(\.\d+)?$/.test(v)) { const u = new Date(Math.round((+v - 25569) * 864e5)); d = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes()); }
    else if ((m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?:\D+(\d{1,2}):(\d{2}))?/.exec(v))) { d = new Date(+m[3] + (m[3].length === 2 ? 2000 : 0), m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)); if (d.getDate() !== +m[1]) d = null; }
    else if (/^\d{4}-\d\d-\d\d/.test(v)) d = new Date(v);
    return d && !isNaN(d) && d <= new Date(Date.now() + 864e5) ? d.toISOString() : null;
  }
  function hash(s) { // מזהה קבוע לשורה בלי מספר הרשמה
    let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  function toReq(row) {
    const g = k => N.map[k] >= 0 ? String(row[N.map[k]] || '').trim() : '', cut = (k, n) => g(k).slice(0, n);
    const d = { last_name: cut('last_name', 40), first_name: cut('first_name', 40), street: cut('street', 60), house_num: cut('house_num', 10), m1_name: cut('m1_name', 30), m2_name: cut('m2_name', 30), email: cut('email', 100), vis: {} };
    PH.forEach(k => { d[k] = phone(g(k)); });
    VISK.forEach(([k, f]) => { const x = vis(g('vis_' + k)); if (d[f] && x) d.vis[k] = x; });
    const pr = g('in_print'); d.in_print = yes(pr); d.print_phones = yes(g('print_phones'));
    if (d.in_print && d.print_phones === null) d.print_phones = /בלי/.test(pr) ? false : /עם/.test(pr) ? true : null;
    d.wants_updates = yes(g('wants_updates')) === true;
    const at = when(g('submitted_at'));
    if (yes(g('consent')) === true) { d.consent_at = at || new Date().toISOString(); d.policy_version = CFG.policyVersion || ''; }
    return { source: 'nedarim', ext_id: cut('ext_id', 78) || 'h-' + hash(row.join('|')), data: d, manage_email: cut('manage_email', 100).toLowerCase(), submitted_at: at };
  }
  function openFile() {
    S.sheet = 'nfile'; const F = N.file, need = ['last_name', 'first_name'].filter(k => !(N.map[k] >= 0));
    const reqs = F.rows.map(toReq), bad = reqs.filter(r => missing(r.data).length).length;
    const ex = k => { const i = N.map[k]; const v = i >= 0 && F.rows.find(r => r[i]); return v ? 'לדוגמה: ' + v[i].slice(0, 30) : ''; };
    document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet wide" role="dialog" aria-modal="true" aria-labelledby="nf-t"><div class="grab" aria-hidden="true"></div><h2 id="nf-t">איזו עמודה היא מה?</h2>
      <p class="muted" style="margin:0">בקובץ יש ${F.rows.length} נרשמים. זיהינו עמודות לפי הכותרות. עברו ובדקו שהכל נכון.</p>
      <div class="two">${COLS.map(([k, l]) => `<div class="f"><label for="nm-${k}">${l}</label><select id="nm-${k}" data-nmap="${k}" aria-describedby="nm-${k}-h"><option value="-1">אין בקובץ</option>${F.head.map((h, i) => h ? `<option value="${i}" ${N.map[k] === i ? 'selected' : ''}>${esc(h)}</option>` : '').join('')}</select><span class="hint" id="nm-${k}-h">${esc(ex(k))}</span></div>`).join('')}</div>
      <div class="note ${bad ? 'wait' : 'ok'}" role="status">${ic(bad ? 'alert' : 'check')}<div>${bad ? `ב-${bad} מתוך ${reqs.length} הרשמות חסרים פרטים. הן ייקלטו, ואפשר יהיה לאשר אותן אחרי שמשלימים.` : 'לכל ההרשמות יש את כל הפרטים.'}${N.map.ext_id >= 0 ? '' : '<br>לא נבחר מספר הרשמה, ולכן הזיהוי של הרשמה שכבר נקלטה פחות מדויק.'}</div></div>
      ${need.length ? err('צריך לבחור עמודה לשם משפחה ולשם פרטי', 'nf-e') : ''}
      <div class="foot"><button type="button" class="btn" data-act="close-sheet">ביטול</button><button type="button" class="btn primary" data-nact="import" ${need.length || N.busy ? 'disabled' : ''}>${N.busy ? 'קולט…' : `קליטת ${reqs.length} הרשמות`}</button></div></div>`;
    const f = document.getElementById(N.focus || 'nm-ext_id'); if (f) f.focus(); N.focus = '';
  }
  async function pick(f) {
    N.err = '';
    try {
      N.file = await readFile(f); N.map = {};
      let old = {}; try { old = JSON.parse(localStorage.getItem('alfon-nedarim-map') || '{}'); } catch (_) { }
      const H = N.file.head;
      COLS.forEach(([k, , re]) => { const i = old[k] ? H.indexOf(old[k]) : -1; N.map[k] = i >= 0 ? i : H.findIndex(h => h && re.test(h)); });
      openFile();
    } catch (e) { N.err = FERR[e.message] || 'לא הצלחנו לקרוא את הקובץ. אפשר לנסות לשמור אותו שוב באקסל ולהעלות.'; render(); const i = document.getElementById('nd-file'); if (i) i.focus(); }
  }
  async function doImport() {
    if (N.busy) return; N.busy = true; openFile();
    try {
      const seen = new Set(), rows = N.file.rows.map(toReq).filter(r => !seen.has(r.ext_id) && seen.add(r.ext_id)), total = N.file.rows.length;
      const added = await api.famReqAdd(rows);
      const m = {}; COLS.forEach(([k]) => { if (N.map[k] >= 0) m[k] = N.file.head[N.map[k]]; }); try { localStorage.setItem('alfon-nedarim-map', JSON.stringify(m)); } catch (_) { }
      N.imp = { added, old: total - added }; N.file = null;
      await api.logAction('קליטה מנדרים פלוס', `${added} חדשות`).catch(() => { });
      closeSheet(); await adminReload(); render(); toast(`נקלטו ${added} הרשמות חדשות`);
    } catch (e) { fail(e); }
    N.busy = false; if (N.file && S.sheet === 'nfile') openFile();
  }

  /* ================= מסך הבקשות ================= */
  const nameOf = d => `משפחת ${d.last_name || '(חסר שם)'}${d.first_name ? ', ' + d.first_name : ''}`;
  function top(d) {
    if (d.famreqs === null) return ''; // הטבלה עוד לא קיימת במסד הנתונים
    const list = pend(d);
    return `<section class="card" style="margin-bottom:16px"><h2>הרשמות מנדרים פלוס${list.length ? ` (${list.length})` : ''}</h2>
      <p class="muted" style="margin:0">מורידים מנדרים פלוס את קובץ הנרשמים, ומעלים אותו כאן. שום דבר לא מופיע באלפון לפני אישור. אפשר להעלות שוב את אותו קובץ: מי שכבר נקלט לא ייקלט פעמיים.</p>
      <div class="f"><label for="nd-file">קובץ נרשמים (אקסל או קובץ טבלה)</label><input id="nd-file" type="file" accept=".xlsx,.csv,.txt,.xls,.htm,.html" style="padding-top:12px" ${N.err ? 'aria-invalid="true" aria-describedby="nd-file-e"' : ''}>${err(N.err, 'nd-file-e')}</div>
      ${N.imp ? `<div class="note ok">${ic('check')}<div>נקלטו ${N.imp.added} הרשמות חדשות.${N.imp.old ? ` ${N.imp.old} כבר נקלטו בעבר או כפולות, ולא נוספו.` : ''}</div></div>` : ''}
      ${list.map(r => {
        const m = missing(r.data), ex = matches(r.data), twin = list.some(x => x !== r && sameFam(x.data, r.data)), nm = nameOf(r.data);
        return `<div class="req"><div class="hd"><b>${esc(nm)}</b><span style="display:flex;gap:6px;flex-wrap:wrap">${m.length ? `<span class="status bad">${ic('alert')}חסרים פרטים</span>` : ''}${ex.length ? `<span class="status wait">${ic('users')}כבר באלפון</span>` : ''}${!m.length && !ex.length ? `<span class="status ok">${ic('check')}מוכן לאישור</span>` : ''}</span></div>
          <div class="small muted">${famLine(r.data) || '—'} · ${esc(fmtTime(r.submitted_at || r.created_at))}</div>
          ${m.length ? `<div class="small">חסר: ${m.map(k => MISS[k]).join(', ')}</div>` : ''}${twin ? '<div class="small">יש עוד הרשמה ברשימה שנראית של אותה משפחה.</div>' : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap">${!m.length && !ex.length ? `<button type="button" class="btn primary sm" data-nok="${r.id}" aria-label="אישור: ${esc(nm)}">אישור</button>` : ''}<button type="button" class="btn sm" data-nopen="${r.id}" aria-label="בדיקה: ${esc(nm)}">${m.length ? 'השלמת פרטים' : ex.length ? 'השוואה והחלטה' : 'צפייה ועריכה'}</button><button type="button" class="btn ${A().confirm === 'n' + r.id ? 'danger' : 'ghost'} sm" data-nno="${r.id}" aria-label="${A().confirm === 'n' + r.id ? 'לחצו שוב לדחייה' : 'דחייה'}: ${esc(nm)}">${A().confirm === 'n' + r.id ? 'לחצו שוב לדחייה' : 'דחייה'}</button></div></div>`;
      }).join('')}</section>`;
  }

  /* ================= חלון הבדיקה ================= */
  const vname = (r, k) => VT[(r.vis || {})[k]] || 'לא נבחר';
  const G = [
    ['name', 'שם', r => `${r.last_name || ''}, ${r.first_name || ''}`], ['addr', 'כתובת', r => r.street ? `${r.street} ${r.house_num || ''}`.trim() + ` (${vname(r, 'addr')})` : ''],
    ...[['home', 'טלפון בית'], ['m1', 'פלאפון 1'], ['m2', 'פלאפון 2'], ['fax', 'פקס'], ['email', 'מייל']].map(([k, l]) => [k, l, r => r[k] ? `${PH.includes(k) ? phone(r[k]) : r[k]}${r[k + '_name'] ? ' ' + r[k + '_name'] : ''} (${vname(r, k)})` : '']),
    ['print', 'אלפון מודפס', r => r.in_print === true ? (r.print_phones ? 'כן, עם טלפונים' : 'כן, בלי טלפונים') : r.in_print === false ? 'לא' : '']
  ];
  const groupsNow = s => { const f = A().data.families.find(x => x.id === s.fam); return f ? G.filter(([, , t]) => t(s.d) && t(s.d) !== t(f)).map(([k, l, t]) => ({ k, l, was: t(f), now: t(s.d), on: k in s.pick ? s.pick[k] : !t(f) || (k === 'print' && s.d.in_print === false) })) : []; };
  function openReq(id) {
    const r = pend(A().data).find(x => x.id === id); if (!r) return;
    const d = JSON.parse(JSON.stringify(r.data)); d.vis = d.vis || {};
    const ex = matches(d); N.sheet = { id, d, manage: r.manage_email || '', noConsent: !d.consent_at, fam: ex[0] ? ex[0].id : '', pick: {}, tried: false };
    reqSheet();
  }
  function reqSheet() {
    const s = N.sheet, d = s.d; S.sheet = 'nreq';
    const inp = (k, l, x = '') => `<div class="f"><label for="nr-${k}">${l}</label><input id="nr-${k}" data-nr="${k}" value="${esc(d[k])}" ${x}></div>`;
    const pv = d.in_print === false ? 'no' : d.in_print && typeof d.print_phones === 'boolean' ? (d.print_phones ? 'full' : 'name') : '';
    document.getElementById('sheet-root').innerHTML = `<div class="sheet-back" data-act="close-sheet"></div><div class="sheet wide" role="dialog" aria-modal="true" aria-labelledby="nr-t"><div class="grab" aria-hidden="true"></div><h2 id="nr-t">הרשמה מנדרים פלוס</h2>
      <div id="nr-miss" role="status"></div>
      <div class="two">${inp('last_name', 'שם משפחה', 'maxlength="40"')}${inp('first_name', 'שם פרטי', 'maxlength="40"')}</div>
      <div class="two">${inp('street', 'רחוב', 'maxlength="60" list="nr-streets"')}<datalist id="nr-streets">${S.streets.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>${inp('house_num', 'מספר בית', 'maxlength="10"')}</div>
      <div class="two">${inp('home', 'טלפון בית', 'inputmode="tel" maxlength="20"')}${inp('fax', 'פקס', 'inputmode="tel" maxlength="20"')}</div>
      <div class="two">${inp('m1', 'פלאפון 1', 'inputmode="tel" maxlength="20"')}${inp('m1_name', 'שם בעל פלאפון 1', 'maxlength="30"')}</div>
      <div class="two">${inp('m2', 'פלאפון 2', 'inputmode="tel" maxlength="20"')}${inp('m2_name', 'שם בעל פלאפון 2', 'maxlength="30"')}</div>
      <div class="two">${inp('email', 'מייל להצגה באלפון', 'type="email" dir="ltr" maxlength="100"')}<div class="f"><label for="nr-manage">מייל לניהול הרישום</label><input id="nr-manage" data-nrm="1" type="email" dir="ltr" maxlength="100" value="${esc(s.manage)}"><span class="hint">לא מוצג לאף אחד</span></div></div>
      <div class="visgrid"><b>מי רואה</b>${VISK.map(([k, , l]) => `<label>${l} <select data-nrv="${k}"><option value="">לא נבחר</option>${Object.keys(VT).map(v => `<option value="${v}" ${d.vis[k] === v ? 'selected' : ''}>${VT[v]}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="f"><label for="nr-print">אלפון מודפס</label><select id="nr-print" data-nrp="1">${[['', 'לא נבחר'], ['full', 'כן, עם טלפונים'], ['name', 'כן, בלי טלפונים'], ['no', 'לא']].map(([v, l]) => `<option value="${v}" ${pv === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${s.noConsent ? `<label class="check"><input type="checkbox" data-nrc="1" ${d.consent_at ? 'checked' : ''}><span>דיברתי עם המשפחה, והיא אישרה את מדיניות הפרטיות</span></label>` : `<p class="small muted" style="margin:0">מדיניות הפרטיות אושרה ב-${esc(fmtDate(d.consent_at))}.</p>`}
      <div id="nr-cmp"></div>
      <div class="foot" id="nr-foot" style="flex-wrap:wrap"></div></div>`;
    live(); const f = document.getElementById('nr-last_name'); if (f) f.focus();
  }
  // החלקים שמשתנים תוך כדי עריכה, בלי לבנות מחדש את השדות
  function live() {
    const s = N.sheet; if (!s) return; const m = missing(s.d), ex = matches(s.d);
    if (s.fam && !ex.some(f => f.id === s.fam)) s.fam = ''; if (!s.fam && !s.other && ex[0]) s.fam = ex[0].id;
    const set = (id, h) => { const e = document.getElementById(id); if (e && e.innerHTML !== h) e.innerHTML = h; };
    set('nr-miss', m.length ? `<div class="note wait">${ic('alert')}<div><b>לפני אישור צריך להשלים:</b> ${m.map(k => MISS[k]).join(', ')}</div></div>` : '');
    const gs = groupsNow(s);
    set('nr-cmp', ex.length ? `<section class="req"><h3 style="margin:0">נראה שהמשפחה כבר באלפון</h3>
      <div class="f"><label for="nr-fam">מה לעשות?</label><select id="nr-fam" data-nrf="1">${ex.map(f => `<option value="${f.id}" ${s.fam === f.id ? 'selected' : ''}>לעדכן את ${esc(f.last_name)}, ${esc(f.first_name)}${f.street ? ' · ' + esc(f.street) + ' ' + esc(f.house_num) : ''}${f.status === 'approved' ? '' : ' · ' + LOG_S[f.status]}</option>`).join('')}<option value="" ${s.fam ? '' : 'selected'}>זו משפחה אחרת, להוסיף בנפרד</option></select></div>
      ${s.fam ? (gs.length ? `<p class="small muted" style="margin:0">מסמנים מה להחליף. כל אחד יכול למלא טופס בשם של אחר, לכן כדאי להתקשר למספר הקיים ולוודא.</p>${gs.map(g => `<label class="check"><input type="checkbox" data-nrg="${g.k}" ${g.on ? 'checked' : ''}><span><b>${g.l}</b><br>היום: ${esc(g.was) || 'ריק'}<br>בטופס: ${esc(g.now)}</span></label>`).join('')}` : '<p class="small" style="margin:0">כל הפרטים זהים למה שכבר באלפון.</p>') : ''}</section>` : '');
    const lab = !s.fam ? 'אישור והוספה לאלפון' : gs.some(g => g.on) ? 'עדכון הפרטים שסומנו' : 'השארת הקיים וסגירת הבקשה';
    set('nr-foot', `<button type="button" class="btn" data-nact="save">שמירה בלבד</button><button type="button" class="btn primary" data-nact="approve" ${m.length ? 'disabled' : ''}>${lab}</button>`);
  }
  const tidy = d => { Object.keys(d).forEach(k => { if (typeof d[k] === 'string') d[k] = d[k].trim(); }); VISK.forEach(([k, f]) => { if (!d[f]) delete d.vis[k]; }); return d; };
  async function finish(approve) {
    const s = N.sheet; if (!s || A().busy) return; const d = tidy(s.d), g = groupsNow(s).filter(x => x.on).map(x => x.k), fam = s.fam || null;
    if (approve && missing(d).length) return live();
    N.sheet = null; closeSheet();
    await adminDo(async () => { await api.adminUpdate('family_requests', s.id, { data: d, manage_email: s.manage.trim().toLowerCase() }); if (approve) await api.famReqApprove(s.id, fam, g); }, !approve ? 'נשמר. הבקשה עדיין ממתינה' : !fam ? 'המשפחה נוספה לאלפון' : g.length ? 'הפרטים שסומנו עודכנו' : 'הבקשה נסגרה, הפרטים הקיימים נשארו');
  }

  /* ================= חיבור למסך הניהול ================= */
  window.ADM_X.requestsTop = top;
  const p0 = window.ADM_X.pending; window.ADM_X.pending = d => p0(d) + pend(d).length;
  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.nopen) openReq(d.nopen);
    else if (d.nok) adminDo(() => api.famReqApprove(d.nok, null, []), 'המשפחה נוספה לאלפון');
    else if (d.nno) {
      if (A().confirm !== 'n' + d.nno) { A().confirm = 'n' + d.nno; render(); const b = document.querySelector(`[data-nno="${d.nno}"]`); if (b) b.focus(); }
      else adminDo(() => api.adminUpdate('family_requests', d.nno, { status: 'rejected', data: {}, manage_email: '', decided_at: new Date().toISOString() }), 'הבקשה נדחתה והפרטים נמחקו');
    } else if (d.nact === 'import') doImport(); else if (d.nact === 'save') finish(false); else if (d.nact === 'approve') finish(true);
  });
  document.addEventListener('input', e => {
    const d = e.target.dataset || {}, s = N.sheet; if (!s) return;
    if (d.nr) { s.d[d.nr] = e.target.value; live(); } else if (d.nrm) s.manage = e.target.value;
  });
  document.addEventListener('change', e => {
    const t = e.target, d = t.dataset || {}, s = N.sheet;
    if (t.id === 'nd-file') { if (t.files[0]) pick(t.files[0]); return; }
    if (d.nmap) { N.map[d.nmap] = +t.value; N.focus = t.id; openFile(); return; }
    if (!s) return;
    if (d.nrv) { if (t.value) s.d.vis[d.nrv] = t.value; else delete s.d.vis[d.nrv]; live(); }
    else if (d.nrp) { s.d.in_print = t.value ? t.value !== 'no' : null; s.d.print_phones = t.value ? t.value === 'full' : null; live(); }
    else if (d.nrc) { if (t.checked) { s.d.consent_at = new Date().toISOString(); s.d.policy_version = CFG.policyVersion || ''; } else { delete s.d.consent_at; delete s.d.policy_version; } live(); }
    else if (d.nrf) { s.fam = t.value; s.other = !t.value; s.pick = {}; live(); const f = document.getElementById('nr-fam'); if (f) f.focus(); }
    else if (d.nrg) { s.pick[d.nrg] = t.checked; live(); const f = document.querySelector(`[data-nrg="${d.nrg}"]`); if (f) f.focus(); }
  });
})();
