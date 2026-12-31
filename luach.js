/* אלפון רכסים, שלב 26: הכנסת לוח שלם של שבתות בבת אחת, ובדיקה של מה שהגיע מתיבת המייל.
   נטען אחרי shabbat.js ומשתמש בעזרים שלו (window.M24). */
(() => {
  const H = window.M24; if (!H || !H.SLOTS) return;
  const SL = H.SLOTS.shabbat, SHORT = { fs: 'שחרית ע״ש', fm: 'מנחה ע״ש', fe: 'מעריב ע״ש', sh: 'שחרית', sm: 'מנחה שבת', me: 'מוצ״ש' };
  const D = () => A().data, plural = (n, one, many) => n === 1 ? one : `${n} ${many}`;

  /* ================= קריאת לוח מטקסט ================= */
  const ALIAS = { 'בחקתי': 'בחוקותי', 'בחוקתי': 'בחוקותי', 'בחקותי': 'בחוקותי', 'חוקת': 'חקת', 'פינחס': 'פנחס', 'ניצבים': 'נצבים', 'תצווה': 'תצוה', 'שלח לך': 'שלח', 'אחרי': 'אחרי מות', 'בהעלתך': 'בהעלותך', 'תשא': 'כי תשא', 'כי תבא': 'כי תבוא', 'תבוא': 'כי תבוא', 'תצא': 'כי תצא', 'לך-לך': 'לך לך', 'במידבר': 'במדבר' };
  const NAMES = [...H.PARSHIYOT, ...Object.keys(ALIAS)].sort((a, b) => b.length - a.length);
  const RE = new RegExp(`(?<![א-ת"'])(?:${NAMES.join('|')})(?![א-ת"'])|(?<![\\d:.])(?:[01]?\\d|2[0-3])[:.][0-5]\\d(?![\\d:.]\\d)`, 'g');
  const mode = a => { const c = {}; a.forEach(x => { if (x) c[x] = (c[x] || 0) + 1; }); return +(Object.entries(c).sort((x, y) => y[1] - x[1] || y[0] - x[0])[0] || [0])[0]; };
  function readBoard(raw) {
    const s = String(raw || '').replace(/[\u0591-\u05C7\u200e\u200f\u202a-\u202e]/g, '').replace(/[״“”]/g, '"').replace(/[׳’‘]/g, "'").replace(/ש"ק|שב"ק/g, 'שבת'), tk = [];
    for (const m of s.matchAll(RE)) {
      if (/^\d/.test(m[0])) { const [h, i] = m[0].split(/[:.]/); if (+h) tk.push({ t: `${+h}:${i}` }); continue; }
      const p = ALIAS[m[0]] || m[0], i = H.PARSHIYOT.indexOf(p), l = tk[tk.length - 1];
      // שתי פרשות מחוברות נכתבות יחד, למשל "מטות מסעי"
      if (l && l.p !== undefined && l.i === i - 1 && [21, 26, 28, 31, 41, 50].includes(l.i) && /^[\s\-־–,/]*$/.test(s.slice(l.end, m.index)) && !s.slice(l.end, m.index).includes('\n')) { l.p += ' ' + p; l.end = m.index + m[0].length; continue; }
      tk.push({ p, i, end: m.index + m[0].length });
    }
    const pick = rows => { const n = mode(rows.map(r => r.v.length)); return { n, good: n >= 2 ? rows.filter(r => r.v.length === n).length : 0, rows: rows.filter(r => r.v.length) }; };
    const P = tk.filter(x => x.p), T = tk.filter(x => x.t); if (P.length < 3 || T.length < 6) return null;
    const fwd = [], back = []; let cur = null, hold = [];
    tk.forEach(x => { if (x.p) { cur = { title: x.p, v: [] }; fwd.push(cur); back.push({ title: x.p, v: hold }); hold = []; } else { if (cur) cur.v.push(x.t); hold.push(x.t); } });
    const c = [pick(fwd), pick(back)];
    // יש קריאות שמחזירות עמודה אחרי עמודה: קודם כל שמות הפרשות, ואחריהן כל השעות
    if (T.length % P.length === 0) { const n = T.length / P.length, f = tk.findIndex(x => x.p), g = tk.length - 1 - tk.slice().reverse().findIndex(x => x.p); if (g - f + 1 === P.length && n >= 2) c.push({ n, good: P.length - .5, rows: P.map((x, r) => ({ title: x.p, v: Array.from({ length: n }, (_, k) => T[k * P.length + r].t) })) }); }
    const best = c.sort((a, b) => b.good - a.good)[0]; if (best.good < 3 || best.n > 12) return null;
    const good = best.rows.filter(r => r.v.length === best.n), flip = r => ({ title: r.title, v: r.v.slice().reverse() });
    const m1 = mapCols(good, best.n), m2 = mapCols(good.map(flip), best.n), rev = m2.cost < m1.cost;
    return { n: best.n, cols: (rev ? m2 : m1).cols, sure: Math.min(m1.cost, m2.cost) < 25, rows: best.rows.map(r => { const x = rev ? flip(r) : r; return { title: x.title, v: Array.from({ length: best.n }, (_, i) => x.v[i] || ''), warn: x.v.length !== best.n }; }) };
  }
  // לאיזו תפילה שייכת כל עמודה: הסדר קבוע, ובודקים איזו חלוקה מסתדרת עם השעות
  function mapCols(rows, n) {
    const S = rows.filter((r, i) => i % Math.ceil(rows.length / 6) === 0), pm = t => { let [h, m] = t.split(':').map(Number); if (h < 11) h += 12; return h * 60 + m; }, am = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    let best = { cost: 1e9, cols: [] };
    const cost = g => {
      let c = 0; const at = []; let k = 0; g.forEach(x => { at.push([k, k + x]); k += x; }); [10, 12, 14, 14, 10].forEach((w, i) => { if (!g[i]) c += w; }); if (g[1] > 1) c += 4;
      S.forEach(r => {
        const [fm, fe, sh, sm, me] = at.map(([a, b], i) => r.v.slice(a, b).map(i === 2 ? am : pm)); let q = 0;
        [[fm, 400], [fe, 40], [sh, 120], [sm, 400], [me, 50]].forEach(([a, mx]) => a.forEach((x, i) => { if (i && x <= a[i - 1]) q += 40; if (i && x - a[i - 1] > mx) q += 12; }));
        sh.forEach(x => { if (x < 300 || x > 660) q += 60; }); [fm, fe, sm, me].forEach(a => a.forEach(x => { if (x > 21 * 60 + 45) q += 30; }));
        const gap = (a, b) => { if (!a.length || !b.length) return; const d = b[0] - a[a.length - 1]; if (d <= 0) q += 60; else if (d < 35 || d > 130) q += 14; }; gap(fm, fe); gap(sm, me);
        c += q / S.length;
      });
      return c;
    };
    const go = (g, left) => { if (g.length === 4) { const x = [...g, left], c = cost(x); if (c < best.cost) best = { cost: c, cols: x.flatMap((k, i) => Array(k).fill(['fm', 'fe', 'sh', 'sm', 'me'][i])) }; return; } for (let i = 0; i <= Math.min(left, 6); i++) go([...g, i], left - i); };
    go([], n); return best;
  }
  window.readLuach = readBoard; // לבדיקות

  // התאריך הקרוב שבו קוראים את הפרשה
  function dayFor(title) { const b = H.satOf(H.today()); for (const dir of [1, -1]) for (let i = dir > 0 ? 0 : 1; i < (dir > 0 ? 36 : 20); i++) { const x = H.add(b, dir * i * 7), p = H.calParasha(x); if (p && (p === title || (' ' + p + ' ').includes(' ' + title + ' '))) return x; } return ''; }
  const liveRow = (shul, day) => H.rowsOf(D()).find(r => r.status === 'approved' && r.kind === 'shabbat' && r.shul_id === shul && r.day === day);

  /* ================= טבלת הלוח ================= */
  const openBoard = o => { H.bd = Object.assign({ shul_id: '', src: 'manual', raw: '', cols: [], rows: [], paste: '', er: '', sure: true, late: 0 }, o); };
  const setRows = (b, r) => {
    b.cols = r.cols; b.sure = r.sure; let last = '';
    const all = r.rows.map(x => ({ title: x.title, day: dayFor(x.title), v: x.v, warn: x.warn, on: true }));
    // לוח של חורף וקיץ: אם פרשה קפצה אחורה בזמן, היא כבר עברה
    b.late = all.filter(x => x.day && x.day < H.satOf(H.today())).length; b.lost = all.filter(x => !x.day).map(x => x.title);
    b.rows = all.filter(x => x.day && x.day >= H.satOf(H.today())).sort((a, c) => a.day < c.day ? -1 : 1).filter(x => { const dup = x.day === last; last = x.day; return !dup; });
  };
  const mins = t => { const a = H.parseHrs(t); return a && a.length === 1 ? H.toMin('sm', a[0]) : null; };
  const isOdd = (b, i, k) => { // שעה שקופצת לעומת השבתות שלידה: אולי נקראה לא נכון
    const x = mins(b.rows[i].v[k]); if (x === null) return !b.rows[i].v[k]; const near = [i - 1, i + 1].filter(j => b.rows[j]).map(j => mins(b.rows[j].v[k])).filter(y => y !== null);
    return near.length > 0 && near.every(y => Math.abs(x - y) > 13);
  };
  const okCell = t => { if (!String(t).trim()) return true; const a = H.parseHrs(t); return !!a && a.length === 1; };
  function boardHtml(d) {
    const b = H.bd, L = withCur(d, b.shul_id), on = b.rows.filter(r => r.on).length, odd = b.rows.reduce((n, r, i) => n + (r.on ? r.v.filter((_, k) => b.cols[k] && isOdd(b, i, k)).length : 0), 0), has = b.ids ? 0 : b.rows.filter(r => liveRow(b.shul_id, r.day)).length;
    return `<section class="card" aria-labelledby="lu-h"><h2 id="lu-h">${b.ids ? 'בדיקת הלוח' : 'הכנסת לוח שלם'}</h2><p class="muted" style="margin:0">כל השבתות של הלוח נכנסות יחד, והעמוד מתחלף לבד משבת לשבת.</p>
      ${H.picBox()}
      ${b.rows.length ? '' : `<div class="sb-paste"><div class="f"><label for="lu-paste">הטקסט של הלוח</label><textarea id="lu-paste" rows="7" maxlength="20000" placeholder="בכל שורה: שם הפרשה, ואחריו השעות לפי הסדר">${esc(b.paste)}</textarea></div><div><button type="button" class="btn primary" data-lu="read">${ic('pencil')}קריאת הלוח</button></div>${b.er ? `<div class="note wait" role="alert">${ic('alert')}<div>${esc(b.er)}</div></div>` : ''}</div>`}
      <div class="f"><label for="lu-shul">בית כנסת</label><select id="lu-shul" ${b.erS ? 'aria-invalid="true" aria-describedby="lu-shul-e"' : ''}><option value="">בוחרים</option>${L.map(s => `<option value="${s.id}" ${s.id === b.shul_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>${err(b.erS, 'lu-shul-e')}${waits(d, b.shul_id)}</div>
      ${b.rows.length ? `<div class="note ${odd || !b.sure ? 'wait' : 'ok'}" role="status">${ic(odd || !b.sure ? 'alert' : 'check')}<div><b>${plural(b.rows.length, 'שבת אחת', 'שבתות')} בלוח.</b> ${!b.sure ? 'לא היינו בטוחים איזו עמודה שייכת לאיזו תפילה. בדקו את הכותרות. ' : ''}${odd ? `${plural(odd, 'שעה אחת מסומנת', 'שעות מסומנות')} בצהוב, כי היא קופצת לעומת השבתות שלידה.` : 'השעות מתקדמות משבת לשבת בלי קפיצות.'}${b.late ? ` ${plural(b.late, 'שבת אחת שכבר עברה לא נכנסת', 'שבתות שכבר עברו לא נכנסות')}.` : ''}${b.lost && b.lost.length ? ` לא מצאנו תאריך ל: ${esc(b.lost.join(', '))}.` : ''}</div></div>
      ${has ? `<div class="note">${ic('info')}<div>${has === 1 ? 'לשבת אחת כבר יש זמנים באתר. היא לא מסומנת, ותוחלף רק אם תסמנו אותה.' : `ל-${has} שבתות כבר יש זמנים באתר. הן לא מסומנות, ויוחלפו רק אם תסמנו אותן.`}</div></div>` : ''}
      <div class="lu-w" tabindex="0" role="region" aria-label="טבלת הלוח"><table class="lu-t"><thead><tr><th scope="col">שבת</th>${b.cols.map((c, k) => `<th scope="col"><select data-lucol="${k}" aria-label="לאיזו תפילה שייכת עמודה ${k + 1}"><option value="">לא להעלות</option>${SL.map(([v]) => `<option value="${v}" ${v === c ? 'selected' : ''}>${SHORT[v]}</option>`).join('')}</select></th>`).join('')}</tr></thead>
        <tbody>${b.rows.map((r, i) => `<tr class="${r.on ? '' : 'off'}"><th scope="row"><label><input type="checkbox" data-luon="${i}" ${r.on ? 'checked' : ''}><span>${esc(r.title)}<small>${esc(H.greg(r.day))}</small></span></label></th>${r.v.map((v, k) => `<td class="${/[א-ת]/.test(v) ? 'w' : ''}"><input type="text" ${/[א-ת]/.test(v) ? '' : 'dir="ltr"'} maxlength="34" data-lucell="${i}:${k}" class="${b.cols[k] && isOdd(b, i, k) ? 'odd' : ''}" value="${esc(v)}" ${okCell(v) ? '' : 'aria-invalid="true"'} aria-label="${esc(r.title)}, ${b.cols[k] ? SHORT[b.cols[k]] : 'עמודה ' + (k + 1)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${b.er ? `<div class="note wait" role="alert">${ic('alert')}<div>${esc(b.er)}</div></div>` : ''}` : ''}
      <div class="actions"><button type="button" class="btn" data-lu="cancel">ביטול</button>${b.rows.length ? `${b.ids ? '' : '<button type="button" class="btn" data-lu="draft">שמירה בלי לפרסם</button>'}<button type="button" class="btn primary" data-lu="publish" ${on ? '' : 'disabled'}>אישור ופרסום של ${plural(on, 'שבת אחת', 'שבתות')}</button>` : ''}</div></section>`;
  }
  function saveBoard(status) {
    const b = H.bd; b.er = ''; b.erS = b.shul_id ? '' : 'צריך לבחור בית כנסת';
    const use = b.rows.filter(r => r.on);
    if (!b.cols.some(Boolean)) b.er = 'צריך לבחור לפחות תפילה אחת בכותרות הטבלה.';
    else if (use.some(r => r.v.some((v, k) => b.cols[k] && !okCell(v)))) b.er = 'יש בטבלה שעה שלא כתובה נכון. כותבים שעה אחת בכל תא, למשל 4:19.';
    if (b.er || b.erS) { render(); const x = document.querySelector('[aria-invalid="true"]') || document.querySelector('[role="alert"]'); if (x) { x.scrollIntoView({ block: 'center' }); if (x.focus) x.focus(); } return; }
    const rows = use.map(r => { const times = {}; r.v.forEach((v, k) => { const c = b.cols[k], a = c && H.parseHrs(v); if (a && a.length) (times[c] = times[c] || []).push(a[0]); }); return { r, row: { shul_id: b.shul_id, kind: 'shabbat', day: r.day, title: r.title, times, src: b.src, raw: b.raw.slice(0, 6000), unclear: [], status } }; }).filter(x => Object.keys(x.row.times).length);
    if (!rows.length) { b.er = 'אין שעות לשמירה.'; render(); return; }
    adminDo(async () => {
      if (b.ids) for (const x of rows) await api.adminUpdate('shul_times', x.r.id, { times: x.row.times, shul_id: b.shul_id, unclear: [], status });
      else await api.adminInsertMany('shul_times', rows.map(({ r, row }) => { const old = liveRow(b.shul_id, r.day); return Object.assign({}, row, old ? { speaker: old.speaker, topic: old.topic, shiurim: old.shiurim, notes: old.notes } : {}); }));
      await H.ibDone(b.shul_id); H.bd = null; H.paste = ''; if (status === 'approved') rows.forEach(x => H.published(x.row)); H.load();
    }, status === 'approved' ? `${plural(rows.length, 'שבת אחת פורסמה', 'שבתות פורסמו')} באתר` : 'הלוח נשמר, וממתין לאישור');
  }
  // לוח שממתין לאישור: כרטיס אחד לכל בית כנסת
  const groupRows = (d, id) => H.pend(d).filter(r => r.kind === 'shabbat' && r.shul_id === id).sort((a, b) => a.day < b.day ? -1 : 1);
  H.groupHtml = (d, L) => [...new Set(L.map(r => r.shul_id))].map(id => { const R = groupRows(d, id); return `<div class="req"><div class="hd"><b>${esc(H.nameOf(d, id))}</b><span class="status wait">${ic('clock')}לוח · ממתין</span></div><div class="small muted">${R.length} שבתות, מפרשת ${esc(R[0].title)} (${esc(H.greg(R[0].day))}) עד ${esc(R[R.length - 1].title)} (${esc(H.greg(R[R.length - 1].day))})</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-lu="group" data-id="${id}">בדיקה ואישור הלוח</button><button type="button" class="btn sm" data-lu="gno" data-id="${id}">דחיית הלוח</button></div></div>`; }).join('');
  function openGroup(id) {
    const R = groupRows(D(), id), cols = SL.flatMap(([k]) => Array(Math.max(...R.map(r => (r.times[k] || []).length))).fill(k));
    openBoard({ ids: true, shul_id: id, cols, rows: R.map(r => { const n = {}; return { id: r.id, title: r.title, day: r.day, on: true, v: cols.map(k => { n[k] = n[k] || 0; return (r.times[k] || [])[n[k]++] || ''; }) }; }) });
  }
  // בית כנסת שעוד ממתין לאישור: מציגים אותו, ומזכירים לאשר גם אותו
  const cur = (d, id) => (d.synagogues || []).find(s => s.id === id), withCur = (d, id) => { const L = H.admShuls(d), s = cur(d, id); return s && !L.includes(s) ? [s, ...L] : L; };
  const waits = (d, id) => { const s = cur(d, id); return s && s.status !== 'approved' ? `<span class="hint" style="color:var(--wait)">בית הכנסת עוד לא מאושר. הזמנים יופיעו באתר אחרי שתאשרו גם אותו, בלשונית "בתי כנסת".</span>` : ''; };
  H.withCur = withCur; H.waits = waits;
  H.boardHtml = boardHtml;
  H.asBoard = (text, shul) => { const r = readBoard(text); if (!r) return false; openBoard({ shul_id: shul || H.shulIn(text), src: H.ib ? 'mail' : 'manual', raw: text }); setRows(H.bd, r); if (H.bd.rows.length) { sync(H.bd); return true; } H.bd = null; return false; };
  const sync = b => { if (!b.ids) b.rows.forEach(r => { r.on = !liveRow(b.shul_id, r.day); }); };

  /* ================= מה שהגיע במייל ================= */
  const IN = d => d.timesInbox || []; H.inboxN = d => IN(d).length;
  H.inboxHtml = d => {
    const L = IN(d), m = d.timesMail; if (!L.length && !(m && m.on)) return '';
    return `<section class="card"><h2>הגיעו במייל (${L.length})</h2>${m && m.on ? `<p class="small muted" style="margin:0">${m.seen ? `התיבה נבדקה לאחרונה: ${esc(fmtTime(m.seen))}. בשבת ובחג היא לא נבדקת.` : 'התיבה עוד לא התחברה.'}</p>` : ''}
      ${L.length ? `<div style="display:grid;gap:12px">${L.map(x => { const lu = readBoard(x.txt), s = x.shul_id && H.nameOf(d, x.shul_id); return `<div class="req"><div class="hd"><b>${esc(x.subject || 'מייל בלי נושא')}</b><span class="status wait">${ic('mail')}${lu ? 'לוח שלם' : x.pic_type ? 'תמונה או קובץ' : 'מייל'}</span></div><div class="small muted">${s ? esc(s) + ' · ' : ''}<bdi>${esc(x.sender)}</bdi> · ${esc(fmtTime(x.got_at))}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-lu="open" data-id="${x.id}">בדיקה ואישור</button><button type="button" class="btn sm" data-lu="skip" data-id="${x.id}">לא קשור</button><button type="button" class="btn sm" data-lu="block" data-id="${x.id}">להתעלם מהשולח</button></div></div>`; }).join('')}</div>` : '<p class="muted" style="margin:0">אין מיילים חדשים.</p>'}</section>`;
  };
  async function openMail(x) {
    H.ib = { id: x.id, pic: '', zoom: false, has: !!x.pic_type }; H.f = null; H.bd = null; H.paste = x.txt.slice(0, 6000);
    const shul = x.shul_id && H.admShuls(D()).some(s => s.id === x.shul_id) ? x.shul_id : '';
    if (!H.asBoard(x.txt, shul)) { const wk = /ימי החול|ימות החול|לשבוע/.test(x.subject + ' ' + x.txt) && !/ערב שבת|מוצ|ליל שבת|ערש/.test(x.txt); H.f = H.blank(Object.assign({ shul_id: shul, src: 'mail' }, wk ? { kind: 'week', title: '', day: H.add(H.satOf(H.today()), -6) } : {})); H.readInto(H.f); }
    A().tab = 'shtimes'; render(); window.scrollTo({ top: 0 });
    if (x.pic_type) { const me = H.ib; try { const p = await api.timesPic(x.id); me.pic = p.pic ? `data:${p.pic_type};base64,${p.pic}` : ''; } catch (e) { me.bad = true; } if (H.ib === me) render(); }
  }
  H.picBox = () => { const x = H.ib; if (!x || !x.has) return ''; return `<div class="lu-pic"><div class="note wait">${ic('alert')}<div><b>נקרא מתמונה או מקובץ.</b> משווים כל שעה לתמונה לפני שמאשרים.</div></div>${x.pic ? `<div class="bx ${x.zoom ? 'z' : ''}" tabindex="0" role="region" aria-label="התמונה המקורית"><img src="${x.pic}" alt="לוח הזמנים כמו שהגיע במייל"></div><div><button type="button" class="btn sm" data-lu="zoom">${x.zoom ? 'הקטנה' : 'הגדלת התמונה'}</button></div>` : x.bad ? '<p class="muted">התמונה לא נטענה. אפשר לסגור ולפתוח שוב.</p>' : '<p class="muted" role="status">התמונה נטענת…</p>'}</div>`; };
  H.ibDone = async shul => { if (H.ib) { await api.timesInboxSet(H.ib.id, { status: 'done', shul_id: shul }); H.ib = null; } };

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => {
    const t = e.target, b = H.bd; if (!b) return; if (t.id === 'lu-paste') b.paste = t.value;
    if (t.dataset.lucell) { const [i, k] = t.dataset.lucell.split(':').map(Number); b.rows[i].v[k] = t.value; t.classList.toggle('odd', !!b.cols[k] && isOdd(b, i, k)); if (okCell(t.value)) t.removeAttribute('aria-invalid'); else t.setAttribute('aria-invalid', 'true'); }
  });
  document.addEventListener('change', e => {
    const t = e.target, b = H.bd; if (!b) return;
    if (t.id === 'lu-shul') { b.shul_id = t.value; b.erS = ''; sync(b); render(); }
    if (t.dataset.lucol) { b.cols[+t.dataset.lucol] = t.value; render(); }
    if (t.dataset.luon) { b.rows[+t.dataset.luon].on = t.checked; render(); }
  });
  document.addEventListener('click', e => {
    const x = e.target.closest('[data-lu]'); if (!x) return; const k = x.dataset.lu, id = x.dataset.id, mail = id && IN(D()).find(m => m.id === id);
    if (k === 'new') { H.ib = null; H.f = null; H.ready = ''; openBoard({}); render(); window.scrollTo({ top: 0 }); }
    if (k === 'cancel') { H.bd = null; H.ib = null; render(); }
    if (k === 'read') { const b = H.bd, r = readBoard(b.paste); b.er = ''; if (r) { b.raw = b.paste; if (!b.shul_id) b.shul_id = H.shulIn(b.paste); setRows(b, r); sync(b); } if (!r || !b.rows.length) b.er = r ? 'כל השבתות שבלוח כבר עברו.' : 'לא זיהינו לוח. צריך לפחות שלוש שורות, ובכל אחת שם פרשה ואחריו השעות.'; render(); }
    if (k === 'draft') saveBoard('pending'); if (k === 'publish') saveBoard('approved');
    if (k === 'group') { H.ib = null; H.f = null; openGroup(id); A().tab = 'shtimes'; render(); window.scrollTo({ top: 0 }); }
    if (k === 'gno') { if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'לחצו שוב לדחייה'; return; } adminDo(async () => { for (const r of groupRows(D(), id)) await api.adminUpdate('shul_times', r.id, { status: 'rejected' }); }, 'הלוח נדחה, ולא יופיע באתר'); }
    if (k === 'open' && mail) openMail(mail);
    if (k === 'skip') adminDo(() => api.timesInboxSet(id, { status: 'skip' }), 'הוסר מהרשימה');
    if (k === 'block') { if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'לחצו שוב להתעלם תמיד'; return; } adminDo(() => api.timesInboxSet(id, { status: 'block' }), 'מיילים מהשולח הזה לא יופיעו יותר'); }
    if (k === 'zoom') { H.ib.zoom = !H.ib.zoom; render(); }
  });
  if (location.hash === '#admin-panel') render();
})();
