/* אלפון רכסים, שלב 24: לשונית "שבת ברכסים", אישור זמנים בניהול והודעות לתושבים.
   נטען אחרון, ומשתמש בעזרים של app.js ו-modules.js. */
(() => {
  const MYK = 'alfon_my_shul', SEENK = 'alfon_msg_seen';
  const H = window.M24 = { rows: [], msgs: [], loaded: false, mode: '', view: 's', slot: '', day: '', fresh: null, f: null, paste: '', open: false, mf: null, askSend: false, busy: false };
  const SLOTS = {
    shabbat: [['fs', 'שחרית ערב שבת'], ['fm', 'מנחה ערב שבת'], ['fe', 'מעריב ליל שבת'], ['sh', 'שחרית שבת'], ['sm', 'מנחה שבת'], ['me', 'מעריב מוצאי שבת']],
    week: [['sh', 'שחרית'], ['sh25', 'שחרית שני וחמישי'], ['shf', 'שחרית שישי'], ['mi', 'מנחה'], ['ma', 'מעריב']]
  };
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  /* ---------- תאריכים, תמיד לפי שעון ישראל ---------- */
  const TZ = 'Asia/Jerusalem';
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  const nowMin = () => { const [h, m] = new Date().toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).split(':').map(Number); return (h % 24) * 60 + m; };
  const D = s => new Date(s + 'T12:00:00Z');
  const add = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dow = s => D(s).getUTCDay();
  const satOf = s => add(s, 6 - dow(s));
  const sunOf = s => dow(s) === 6 ? add(s, 1) : add(s, -dow(s));
  // תאריך עברי בחישוב עצמי: יש דפדפנים שלא תומכים בלוח העברי
  const gem = n => { let r = ''; n %= 1000; for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק']]) while (n >= v) { r += c; n -= v; } if (n === 15 || n === 16) r += n === 15 ? 'טו' : 'טז'; else { r += ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'][Math.floor(n / 10)] + ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'][n % 10]; } return r.length > 1 ? r.slice(0, -1) + '״' + r.slice(-1) : r + '׳'; };
  const leap = y => (7 * y + 1) % 19 < 7;
  const newYear = y => { const mo = Math.floor((235 * y - 234) / 19), pt = 12084 + 13753 * mo; let d = 29 * mo + Math.floor(pt / 25920); if ((3 * (d + 1)) % 7 < 3) d++; return d; };
  const roshH = y => { const a = newYear(y - 1), b = newYear(y), c = newYear(y + 1); return b + (c - b === 356 ? 2 : b - a === 382 ? 1 : 0); };
  const absOf = s => Math.round((D(s) - Date.UTC(2026, 8, 12, 12)) / 864e5) + roshH(5787); // א׳ בתשרי תשפ"ז
  const yearOf = n => { let y = 5787; while (roshH(y + 1) <= n) y++; while (roshH(y) > n) y--; return y; };
  const months = y => { const k = (roshH(y + 1) - roshH(y)) % 10; return [['תשרי', 30], ['חשוון', k === 5 ? 30 : 29], ['כסלו', k === 3 ? 29 : 30], ['טבת', 29], ['שבט', 30], ...(leap(y) ? [['אדר א׳', 30], ['אדר ב׳', 29]] : [['אדר', 29]]), ['ניסן', 30], ['אייר', 29], ['סיוון', 30], ['תמוז', 29], ['אב', 30], ['אלול', 29]]; };
  function heb(s) {
    const n = absOf(s), y = yearOf(n); let d = n - roshH(y);
    for (const [m, l] of months(y)) { if (d < l) return `${gem(d + 1)} ב${m} ${gem(y)}`; d -= l; } return '';
  }
  window.hebDate = heb; // לבדיקות
  const PARSHIYOT = 'בראשית,נח,לך לך,וירא,חיי שרה,תולדות,ויצא,וישלח,וישב,מקץ,ויגש,ויחי,שמות,וארא,בא,בשלח,יתרו,משפטים,תרומה,תצוה,כי תשא,ויקהל,פקודי,ויקרא,צו,שמיני,תזריע,מצורע,אחרי מות,קדושים,אמור,בהר,בחוקותי,במדבר,נשא,בהעלותך,שלח,קרח,חקת,בלק,פנחס,מטות,מסעי,דברים,ואתחנן,עקב,ראה,שופטים,כי תצא,כי תבוא,נצבים,וילך,האזינו'.split(',');
  // איזו פרשה קוראים בכל שבת, לפי הסדר בארץ ישראל. בשבת של חג אין שם פרשה
  const cycles = {};
  function cycle(y) {
    if (cycles[y]) return cycles[y];
    const at = (m, d) => { let n = roshH(y); for (const [x, l] of months(y)) { if (x === m) return n + d - 1; n += l; } }, sat = n => n + ((roshH(5787) - n) % 7 + 7) % 7; // א׳ בתשרי תשפ"ז היה שבת
    const o = {}, range = (a, b, no = []) => { const r = []; for (let n = sat(a); n <= b; n += 7) if (!no.includes(n)) r.push(n); return r; };
    const lay = (days, from, to, order) => { let need = to - from + 1 - days.length; const j = new Set(order.filter(i => i >= from && i < to && need-- > 0)); let i = from; days.forEach(n => { o[n] = j.has(i) ? PARSHIYOT[i] + ' ' + PARSHIYOT[i + 1] : PARSHIYOT[i]; i += j.has(i) ? 2 : 1; }); return i === to + 1; };
    const lp = leap(y), pes = at('ניסן', 15), av = at('אב', 9), nx = roshH(y + 1), s1 = range(roshH(y) + 22, pes - 1), end = lp ? s1.length - 1 : 24;
    const s2 = range(pes + 7, av, [at('סיוון', 6)]), s3 = range(av + 1, nx - 1), s4 = range(nx + 2, nx + 13, [nx + 9]);
    let ok = lay(s1, 0, end, lp ? [] : [21]) && lay(s2, end + 1, 43, lp ? [41] : [26, 28, 41, 31]) && lay(s3, 44, 50, []);
    if (s4.length === 1) { o[s3[s3.length - 1]] = 'נצבים וילך'; o[s4[0]] = 'האזינו'; } else if (s4.length === 2) { o[s4[0]] = 'וילך'; o[s4[1]] = 'האזינו'; } else ok = false;
    o.ok = ok; return cycles[y] = o;
  }
  const calParasha = s => { const n = absOf(s), y = yearOf(n); return cycle(y)[n] || cycle(y - 1)[n] || ''; };
  window.parashaOf = calParasha; window.parashaCycle = cycle; // לבדיקות
  const greg = s => D(s).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  const mode = () => H.mode || (dow(today()) >= 4 ? 'shabbat' : 'week');
  const dayOf = m => m === 'shabbat' ? satOf(today()) : sunOf(today());

  /* ---------- נתונים ---------- */
  async function load() {
    const [t, m] = await Promise.allSettled([api.shulTimes(), api.messages()]);
    if (t.status === 'fulfilled') H.rows = t.value || [];
    if (m.status === 'fulfilled') H.msgs = m.value || [];
    H.loaded = true; badge();
    if (S.view === 'shabbat' || (S.view === 'me' && H.msgs.length)) render();
  }
  const shuls = () => (window.M2.sh || []).filter(s => s.kind !== 'horaa');
  const rowOf = (id, k, day) => H.rows.find(r => r.shul_id === id && r.kind === k && r.day === day);
  const mine = () => { const id = get(MYK, ''), l = shuls(); return l.find(s => s.id === id) || null; };
  // שעה יכולה לבוא עם מקום: "6:20 בית המדרש"
  const hOf = t => t.split(' ')[0], pOf = t => t.split(' ').slice(1).join(' ');
  // השעות נשמרות כמו שהגבאי כתב. למיון בלבד: מנחה ומעריב הם תמיד אחרי הצהריים
  const toMin = (k, t) => { let [h, m] = hOf(t).split(':').map(Number); if (!/^(sh|fs)/.test(k) && h < 11) h += 12; return h * 60 + m; };
  const hr = t => `<span class="sb-hr ${pOf(t) ? 'pl' : ''}"><bdi dir="ltr">${esc(hOf(t))}</bdi>${pOf(t) ? `<small>${esc(pOf(t))}</small>` : ''}</span>`;
  const hList = a => a.map(x => `<bdi dir="ltr">${esc(hOf(x))}</bdi>${pOf(x) ? ` (${esc(pOf(x))})` : ''}`).join(', ');
  const hrs = a => `<span class="sb-hrs">${a.map(hr).join('')}</span>`;
  const txt = t => esc(t).replace(/\d{1,2}:\d{2}/g, x => `<bdi dir="ltr">${x}</bdi>`);
  const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);

  /* ---------- ציור הראש ---------- */
  const stick = (x, d) => `<g transform="translate(${x} 0)"><circle class="sb-glow" cy="34" r="54" fill="url(#sb-g)" style="animation-delay:${d}s"/><g class="sb-fl" style="animation-delay:${d}s"><path d="M0 8c9 11 12 18 12 25a12 12 0 0 1-24 0c0-7 3-14 12-25z" fill="#FFB347"/><path d="M0 22c5 6 6 10 6 13a6 6 0 0 1-12 0c0-3 1-7 6-13z" fill="#FFF3CF"/></g><path d="M0 45v6" stroke="#5b4630" stroke-width="2"/><path d="M-8 51H8v44H-8z" fill="#FFF7E6"/><path d="M-8 51h6v44h-6z" fill="#fff"/><path d="M-13 95h26l-3 8h-20zM-5 103H5l2 12-4 10 5 14H-8l5-14-4-10zM-20 147c0-6 9-8 20-8s20 2 20 8z" fill="#E0B04F"/><path d="M-5 103h3l-1 36h-5l5-14-4-10z" fill="#F5D287"/></g>`;
  const parasha = day => { const r = H.rows.find(x => x.kind === 'shabbat' && x.day === day && x.title); return r ? r.title : calParasha(day); };
  function head(m, day) {
    if (m === 'week') return `<div class="sb-top wk"><div class="sb-t"><h1>השבוע ברכסים</h1><p>זמני התפילות לימי החול הקרובים</p></div><svg class="sb-hills" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C70 12 140 26 200 16s130-8 190 10v46H0z" fill="#9CC9A4"/><path d="M0 54c90-22 180-10 250-18s100 0 140 6v30H0z" fill="#6FAE80"/></svg></div>`;
    const p = parasha(day);
    // הכניסה לרכסים בשקיעה. בטלפון הנרות מתחת לכיתוב שעל הקיר, ובמסך רחב משני צדדיו
    const one = d => `<svg class="sb-cand" viewBox="-54 -20 108 170" aria-hidden="true">${stick(0, d)}</svg>`;
    return `<div class="sb-top ph"><div class="sb-t"><h1>שבת שלום</h1><p>${p ? `פרשת ${esc(p)} · ` : ''}${esc(heb(day))}</p></div>
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="sb-g"><stop stop-color="#FFD27A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs></svg><div class="sb-cands">${one(0)}${one(.7)}</div></div>`;
  }

  /* ---------- לפי בית כנסת ---------- */
  function nextOf(s, m, day) { // התפילה הבאה של בית הכנסת, רק מזמנים שעודכנו
    const r = rowOf(s.id, m, day), t = today(), n = nowMin(); if (!r) return null; const L = [];
    if (m === 'shabbat') SLOTS.shabbat.forEach(([k, l]) => (r.times[k] || []).forEach(x => L.push({ d: k[0] === 'f' ? add(day, -1) : day, m: toMin(k, x), l, x })));
    else { const w = H.day || t; if (w === t) weekTimes(r, dow(t)).forEach(([k, l, a]) => a.forEach(x => L.push({ d: t, m: toMin(k, x), l, x }))); }
    return L.filter(x => x.d > t || (x.d === t && x.m >= n)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.m - b.m)[0] || null;
  }
  function weekTimes(r, d) {
    const t = r.times, sh = d === 5 && (t.shf || []).length ? t.shf : (d === 1 || d === 4) && (t.sh25 || []).length ? t.sh25 : t.sh || [];
    return d === 5 ? [['sh', 'שחרית', sh]] : [['sh', 'שחרית', sh], ['mi', 'מנחה', t.mi || []], ['ma', 'מעריב', t.ma || []]];
  }
  const block = (icon, title, body) => body ? `<div class="sb-day"><span class="sb-ico" aria-hidden="true">${ic(icon)}</span><section class="sb-box"><h3>${title}</h3>${body}</section></div>` : '';
  const ln = (l, a) => a && a.length ? `<div class="sb-ln"><span>${l}</span>${hrs(a)}</div>` : '';
  const spk = r => r.speaker ? `<div class="sb-spk">${ic('mic')}<div><small>דורש בין קבלת שבת למעריב</small><b>${esc(r.speaker)}</b>${r.topic ? `<em>הנושא: ${esc(r.topic)}</em>` : ''}</div></div>` : '';
  const news = r => `${lines(r.shiurim).length ? `<section class="sb-news blue"><h3>${ic('book')}שיעורים</h3><ul>${lines(r.shiurim).map(x => `<li>${txt(x)}</li>`).join('')}</ul></section>` : ''}${lines(r.notes).length ? `<section class="sb-news"><h3>${ic('bell')}הודעות הגבאי</h3><ul>${lines(r.notes).map(x => `<li>${txt(x)}</li>`).join('')}</ul></section>` : ''}`;
  function shulBody(s, m, day) {
    const r = rowOf(s.id, m, day), nx = nextOf(s, m, day);
    const fixed = m === 'shabbat' ? s.times_shabbat : s.times_week;
    if (!r) return `<div class="empty">${ic('clock')}<b>${m === 'shabbat' ? 'עוד לא עודכן לשבת הזו' : 'עוד לא עודכן לשבוע הזה'}</b><span class="muted">${m === 'shabbat' ? 'הזמנים יופיעו כאן אחרי שהגבאי ישלח אותם. לא מוצגים כאן זמנים של שבת קודמת.' : 'הזמנים יופיעו כאן אחרי שהגבאי ישלח אותם.'}</span></div>${fixed ? `<section class="sb-news blue"><h3>${ic('shul')}זמנים קבועים מכרטיס בית הכנסת</h3><ul>${lines(fixed).map(x => `<li>${txt(x)}</li>`).join('')}</ul><p class="small muted">כדאי לוודא מול הגבאי.</p></section>` : ''}`;
    const t = r.times, nb = nx ? `<div class="sb-next"><div><small>התפילה הבאה ב${esc(s.name)}</small><b>${nx.l}${pOf(nx.x) ? `<span class="sb-np">${esc(pOf(nx.x))}</span>` : ''}</b></div><bdi dir="ltr">${esc(hOf(nx.x))}</bdi></div>` : '';
    let main;
    if (m === 'shabbat') main = block('candle', 'ערב שבת', ln('שחרית', t.fs) + ln('מנחה', t.fm) + spk(r) + ln('מעריב', t.fe)) + block('sun', 'שבת בבוקר', ln('שחרית', t.sh)) + block('challah', 'שבת אחר הצהריים', ln('מנחה', t.sm)) + block('cup', 'מוצאי שבת', ln('מעריב', t.me));
    else {
      const w = H.day || (today() < day ? day : today()), d = dow(w), IC = { sh: 'sun', mi: 'book', ma: 'candle' };
      main = `<div class="sb-days" role="group" aria-label="יום בשבוע">${['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'].map((l, i) => `<button type="button" id="sb-d${i}" data-sbday="${add(day, i)}" aria-pressed="${d === i}" aria-label="יום ${l}">${'אבגדהו'[i]}׳<small>${esc(greg(add(day, i)))}</small></button>`).join('')}</div>` +
        weekTimes(r, d).map(([k, l, a]) => a.length ? `<div class="sb-day"><span class="sb-ico" aria-hidden="true">${ic(IC[k])}</span><section class="sb-box"><div class="sb-ln one"><h3>${l}</h3>${hrs(a)}</div></section></div>` : '').join('') +
        (d === 5 ? `<p class="small muted" style="margin-top:12px">מנחה ומעריב של ערב שבת נמצאים בזמני השבת.</p>` : '');
    }
    return `${nb}<div class="sb-line">${main}</div>${news(r)}
      <div class="sb-act"><button type="button" class="btn" data-sb="print">${ic('print')}דף להדפסה</button><button type="button" class="btn" data-sb="share">${ic('share')}שיתוף</button>${s.address ? `<a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address + (/רכסים/.test(s.address) ? '' : ', רכסים'))}" target="_blank" rel="noopener">${ic('nav')}ניווט</a>` : ''}</div>
      <p class="sb-ok">${ic('check')}עודכן ${esc(fmtDate(r.updated_at))}, לפי מה שמסר הגבאי</p>`;
  }

  /* ---------- לפי שעה ---------- */
  function hourBody(m, day) {
    const sl = m === 'shabbat' ? SLOTS.shabbat : [['sh', 'שחרית'], ['mi', 'מנחה'], ['ma', 'מעריב']];
    const w = m === 'week' ? (today() < day ? day : today()) : '', L = [];
    shuls().forEach(s => { const r = rowOf(s.id, m, day); if (!r) return; (m === 'shabbat' ? sl.map(([k, l]) => [k, l, r.times[k] || []]) : weekTimes(r, dow(w))).forEach(([k, l, a]) => a.forEach(x => L.push({ k, x, s, m: toMin(k, x), d: m === 'week' ? w : k[0] === 'f' ? add(day, -1) : day }))); });
    const t = today(), n = nowMin(), past = x => x.d < t || (x.d === t && x.m < n);
    const up = L.filter(x => !past(x)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.m - b.m)[0];
    const cur = sl.some(x => x[0] === H.slot) ? H.slot : up ? up.k : sl[0][0], list = L.filter(x => x.k === cur).sort((a, b) => a.m - b.m);
    const sp = m === 'shabbat' ? shuls().map(s => [s, rowOf(s.id, m, day)]).filter(x => x[1] && x[1].speaker) : [];
    const my = get(MYK, '');
    return `<div class="chips" role="group" aria-label="איזו תפילה">${sl.filter(([k]) => k !== 'fs' || L.some(x => x.k === 'fs')).map(([k, l]) => `<button type="button" class="chip" id="sb-s-${k}" data-sbslot="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>
      <div class="sb-list" aria-live="polite">${list.map(x => `<div class="sb-mn ${past(x) ? 'past' : ''}"><bdi class="h" dir="ltr">${esc(hOf(x.x))}</bdi><div><b>${esc(x.s.name)}</b>${pOf(x.x) || x.s.address || x.s.hood ? `<small>${esc([pOf(x.x), x.s.address || x.s.hood].filter(Boolean).join(' · '))}</small>` : ''}</div>${x.s.id === my ? `<span class="sb-my">${ic('star')}<span class="sr">בית הכנסת שלי</span></span>` : ''}</div>`).join('') || `<div class="empty">${ic('clock')}<b>עוד אין זמנים לתפילה הזו</b><span class="muted">הרשימה מתמלאת כשהגבאים שולחים את הזמנים.</span></div>`}</div>
      ${sp.length ? `<h2 class="sb-h2">מי דורש השבת</h2><div class="sb-list">${sp.map(([s, r]) => `<div class="sb-mn"><span class="sb-ico sm" aria-hidden="true">${ic('mic')}</span><div><b>${esc(r.speaker)}</b><small>${esc(s.name)}, בין קבלת שבת למעריב${r.topic ? ' · ' + esc(r.topic) : ''}</small></div></div>`).join('')}</div>` : ''}`;
  }

  function vShabbat() {
    if (!sbOn() && !(S.setLoaded && S.me.adminUser)) return !S.setLoaded ? `<div class="wrap page"><div class="list" role="status" aria-busy="true" aria-label="טוען">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div></div>` : `${pageBanner('שבת ברכסים', 'החלק הזה עוד בהכנה.', '')}<div class="wrap"><div class="empty">${ic('clock')}<b>בקרוב באלפון</b><a class="btn" href="#home">לעמוד הבית</a></div></div>`;
    const m = mode(), day = dayOf(m), L = shuls().slice().sort((a, b) => (!!rowOf(b.id, m, day) - !!rowOf(a.id, m, day)) || a.name.localeCompare(b.name, 'he')), my = mine(), s = my || L[0];
    const seg = (k, cur, items, lab) => `<div class="sb-seg" role="group" aria-label="${lab}">${items.map(([v, l]) => `<button type="button" id="sb-${k}-${v}" data-sb${k}="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
    const pick = L.length ? `<div class="sb-pick" role="group" aria-label="בחירת בית כנסת">${(my ? [my, ...L.filter(x => x !== my)] : L).map(x => `<button type="button" id="sb-p-${esc(x.id)}" data-sbshul="${esc(x.id)}" aria-pressed="${x === s}">${x === my ? ic('star') : ''}${esc(x.name)}${rowOf(x.id, m, day) ? '' : '<small>לא עודכן</small>'}</button>`).join('')}</div>${my ? '' : '<p class="small muted" style="margin:0 0 12px">בוחרים בית כנסת פעם אחת, והוא ייפתח ראשון גם בפעם הבאה. הבחירה נשמרת רק במכשיר הזה.</p>'}` : '';
    const body = !H.loaded || !window.M2.loaded ? `<div class="list" aria-busy="true">${'<div class="skel"><i></i><i></i></div>'.repeat(3)}</div>`
      : !L.length ? `<div class="empty">${ic('shul')}<b>עוד אין בתי כנסת באלפון</b><span class="muted">אפשר להוסיף בית כנסת, והוא יופיע אחרי אישור.</span><a class="btn primary" href="#add-shul" data-m-pre="shul">הוספת בית כנסת</a></div>`
        : H.view === 't' ? hourBody(m, day) : pick + shulBody(s, m, day);
    return `<div class="sb ${m === 'week' ? 'wk' : ''}">${head(m, day)}<div class="sb-bd"><div class="sb-in">
      ${seg('mode', m, [['shabbat', 'זמני השבת'], ['week', 'ימי החול']], 'שבת או ימי החול')}${L.length ? seg('view', H.view, [['s', 'לפי בית כנסת'], ['t', 'לפי שעה']], 'איך להציג') : ''}
      ${body}<p class="small muted sb-foot">הזמנים מוצגים כמו שמסרו הגבאים, ועלולים להשתנות. כדאי לוודא מול בית הכנסת.</p></div></div></div>`;
  }

  /* ---------- הדפסה ושיתוף ---------- */
  function current() { const m = mode(), day = dayOf(m), L = shuls().slice().sort((a, b) => (!!rowOf(b.id, m, day) - !!rowOf(a.id, m, day)) || a.name.localeCompare(b.name, 'he')), s = mine() || L[0]; return { m, day, s, r: s && rowOf(s.id, m, day) }; }
  const headTxt = c => c.m === 'shabbat' ? `זמני שבת${parasha(c.day) ? ' פרשת ' + parasha(c.day) : ''}, ${heb(c.day)}` : `זמני התפילות לשבוע של ${greg(c.day)}`;
  const slotLines = c => SLOTS[c.m].filter(([k]) => (c.r.times[k] || []).length).map(([k, l]) => [l, c.r.times[k]]), tList = a => a.map(x => hOf(x) + (pOf(x) ? ` (${pOf(x)})` : '')).join(', ');
  function printPage() {
    const c = current(); if (!c.r) return;
    const sec = (t, x) => lines(x).length ? `<h2>${t}</h2>${lines(x).map(l => `<p>${txt(l)}</p>`).join('')}` : '';
    document.getElementById('print-area').innerHTML = `<div class="sbp"><h1>${esc(c.s.name)}</h1><div class="pm">${esc(headTxt(c))}</div>${slotLines(c).map(([l, v]) => `<div class="pr"><span>${l}</span><span class="pv">${hList(v)}</span></div>`).join('')}${c.r.speaker ? `<h2>בין קבלת שבת למעריב</h2><p>ידרוש: ${esc(c.r.speaker)}${c.r.topic ? ', בנושא ' + esc(c.r.topic) : ''}</p>` : ''}${sec('שיעורים', c.r.shiurim)}${sec('הודעות', c.r.notes)}<div class="pw">מתוך אלפון רכסים. הזמנים לפי מה שמסר הגבאי.</div></div>`;
    document.body.classList.add('allow-print'); window.print(); document.body.classList.remove('allow-print');
  }
  async function share() {
    const c = current(); if (!c.r) return;
    const text = [c.s.name, headTxt(c), '', ...slotLines(c).map(([l, v]) => `${l}: ${tList(v)}`), c.r.speaker ? `ידרוש בין קבלת שבת למעריב: ${c.r.speaker}` : '', ...lines(c.r.shiurim), ...lines(c.r.notes), '', 'מתוך אלפון רכסים: ' + location.origin + location.pathname + '#shabbat'].filter((x, i, a) => x || a[i - 1]).join('\n');
    try { if (navigator.share) { await navigator.share({ title: headTxt(c), text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('הזמנים הועתקו. אפשר להדביק ולשלוח'); } catch (e) { toast('לא הצלחנו להעתיק. אפשר להשתמש בדף להדפסה'); }
  }

  /* ================= הודעות לתושבים ================= */
  const forMe = () => { const id = get(MYK, ''); return H.msgs.filter(x => !x.shul_id || x.shul_id === id); };
  const FRESH = 14 * 864e5;
  const unread = () => { const seen = get(SEENK, []); return forMe().filter(x => !seen.includes(x.id) && Date.now() - new Date(x.created_at) < FRESH); };
  function badge() {
    const n = unread().length;
    document.querySelectorAll('a[data-v="me"]').forEach(a => { let b = a.querySelector('.mbadge'); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'mbadge'; a.appendChild(b); } b.innerHTML = `${n > 9 ? '9+' : n}<span class="sr"> הודעות חדשות</span>`; });
  }
  const M_IC = { shabbat: 'candle', milestone: 'star', free: 'bell' };
  const LINKS = [['', 'בלי קישור'], ['shabbat', 'לעמוד השבת'], ['shuls', 'לבתי הכנסת'], ['families', 'לאלפון המשפחות'], ['businesses', 'לעסקים'], ['pros', 'לבעלי המקצוע'], ['gmachim', 'לגמ"חים'], ['numbers', 'למספרים החשובים'], ['register', 'להצטרפות לאלפון'], ['business', 'לרישום עסק'], ['add-pro', 'להצטרפות בעל מקצוע']];
  const msgRow = (x, fresh) => `<li class="sb-msg ${fresh ? 'new' : ''}"><span class="sb-ico sm" aria-hidden="true">${ic(M_IC[x.kind] || 'bell')}</span><div><b>${esc(x.title)}</b>${fresh ? '<span class="sb-new">חדש</span>' : ''}${x.body ? `<p>${esc(x.body).replace(/\n/g, '<br>')}</p>` : ''}<small>${esc(fmtDate(x.created_at))}${x.link ? ` · <a href="#${esc(x.link)}">${(LINKS.find(l => l[0] === x.link) || ['', 'לפרטים'])[1]}</a>` : ''}</small></div></li>`;
  function msgsCard() {
    if (!H.loaded) return ''; const L = forMe(); if (!L.length) return '';
    if (!H.fresh) { H.fresh = new Set(unread().map(x => x.id)); put(SEENK, [...new Set([...get(SEENK, []), ...L.map(x => x.id)])].slice(-200)); setTimeout(badge, 0); }
    const top = L.slice(0, 3), rest = L.slice(3, 12);
    return `<div class="wrap sb-msgs"><section class="card" aria-labelledby="sb-mh"><div class="sb-mhd"><h2 id="sb-mh">הודעות מהאלפון</h2>${H.fresh.size ? `<span class="sb-cnt">${H.fresh.size === 1 ? 'הודעה חדשה' : H.fresh.size + ' חדשות'}</span>` : ''}</div><ul>${top.map(x => msgRow(x, H.fresh.has(x.id))).join('')}</ul>${rest.length ? `<details><summary>הודעות קודמות (${rest.length})</summary><ul>${rest.map(x => msgRow(x, H.fresh.has(x.id))).join('')}</ul></details>` : ''}</section></div>`;
  }
  const me0 = VIEWS.me; VIEWS.me = () => msgsCard() + me0();
  window.addEventListener('hashchange', () => { if (location.hash !== '#me') H.fresh = null; if (location.hash !== '#shabbat') { H.day = ''; H.slot = ''; H.mode = ''; } });

  /* ================= קריאת המייל של הגבאי ================= */
  function readMail(raw, kind) {
    const s = String(raw || '').replace(/[\u0591-\u05C7\u200e\u200f\u202a-\u202e]/g, '').replace(/[״“”]/g, '"').replace(/[׳’‘]/g, "'").replace(/\r/g, '')
      .replace(/ער"?ש"ק|עש"ק|ער"ש/g, 'ערב שבת').replace(/מוצ(?:א"י|")? ?ש"?ק|מוצש"ק/g, 'מוצ"ש').replace(/שב"ק|שבת קודש|ש"ק/g, 'שבת')
      // כותרת כמו "אבות ובנים" והשעה שלה בשורה הבאה
      .replace(/^([^\n\d]{0,14}(?:אבות ובנים|שיעור|דף היומי|סעודה שלישית|תהילים)[^\n\d]{0,24})\n+\s*(\d{1,2}[:.]\d{2})\s*$/gm, '$1 $2');
    const o = { times: {}, speaker: '', topic: '', shiurim: '', notes: '', title: '', unclear: new Set() }, L = '(?<![א-ת])', R = '(?![א-ת])';
    // סוף משפט הוא נקודה שאחריה רווח, כדי לא לחתוך שעה שכתובה 4.19
    const sent = s.split(/\n|\.(?=\s|$)|;/).map(x => x.trim().replace(/^[-*•·]\s*/, '')).filter(Boolean);
    const isSh = x => /שיעור|דף היומי|חברותא/.test(x), isNt = x => /קידוש|אבות ובנים|שימו לב|מזל טוב|לרגל|מוזמנים|סעודה שלישית|תהילים|נא ל|מתבקש/.test(x) && !/ידרוש/.test(x);
    o.shiurim = sent.filter(isSh).join('\n').slice(0, 600); o.notes = sent.filter(x => isNt(x) && !isSh(x)).join('\n').slice(0, 600);
    // שעות שבתוך שיעור או הודעה הן לא זמני תפילה
    let t = s; sent.filter(x => isSh(x) || isNt(x)).forEach(x => { t = t.replace(x, '\n'); });
    t = t.replace(/\d{1,2}[./]\d{1,2}[./]\d{2,4}/g, ' ');
    const re = new RegExp([
      `(?<brk>בין קבלת שבת ל(?:מעריב|ערבית)|הדלקת(?: ה)?נרות|שקיעה|צאת(?: ה)?(?:שבת|כוכבים)|קבלת שבת|${L}(?:ידרוש|דרשה|דורש)${R})`,
      `(?<fsh>שחרית (?:של |ב|ל)?(?:ערב שבת|יום שישי|שישי))`, `(?<smin>מנחה (?:של |ב|ל)?שבת${R}|מנחה קטנה (?:של |ב)?שבת)`, `(?<fmin>מנחה (?:של |ב|ל)?ערב שבת)`,
      `(?<mot>מוצ"?ש|מוצש"?ק|מוצאי(?: ה)?שבת)`, `(?<lel>ליל שבת)`, `(?<fri>ערב שבת|יום שישי|ביום שישי)`, `(?<sat>שבת בבוקר|יום השבת|ביום השבת|שבת קודש|אחר הצהריים)`,
      `(?<d25>שני וחמישי|ב'? ?ו-?ה'|בה"ב)`, `(?<pr>שחרית|מנחה|מעריב|ערבית)`,
      `(?<tm>(?<![\\d:.])(?:[01]?\\d|2[0-3])[:.][0-5]\\d(?![\\d:.]\\d))`, `(?<num>(?<![\\d:./-])\\d{1,2}(?![\\d:./%"']))`, `(?<nl>\\n)`].join('|'), 'g');
    let sec = '', pr = '', fresh = false, skip = false, m, lost = 0;
    const key = () => {
      if (kind !== 'week' && pr === 'שחרית' && sec === 'fri') return 'fs';
      if (kind === 'week') return pr === 'שחרית' ? (sec === 'd25' ? 'sh25' : sec === 'fri' ? 'shf' : 'sh') : pr === 'מנחה' ? 'mi' : pr ? 'ma' : '';
      return pr === 'שחרית' ? 'sh' : pr === 'מנחה' ? (sec === 'sat' || sec === 'mot' ? 'sm' : 'fm') : pr ? (sec === 'mot' || sec === 'sat' ? 'me' : 'fe') : '';
    };
    const push = (v, sure) => { const k = key(); if (!k) { if (!skip) lost++; return; } const [h, mm] = v.split(':').map(Number); if (h > 23 || h < 1) return; const pl = /^\s*[()]\s*([^()\d\n,<>|]{2,24}?)\s*[()]/.exec(t.slice(re.lastIndex)), lb = pl ? pl[1].replace(/ביהמ"?ד/, 'בית המדרש').replace(/עזר?"נ/, 'עזרת נשים').replace(/אוצה"ס/, 'אוצר הספרים').replace(/ביהכנ?"ס/, 'בית הכנסת').trim() : ''; const x = `${h}:${String(mm).padStart(2, '0')}${lb ? ' ' + lb : ''}`; const a = o.times[k] = o.times[k] || []; if (!a.includes(x) && a.length < 12) a.push(x); if (!sure) o.unclear.add(k); fresh = false; };
    while ((m = re.exec(t))) {
      const g = m.groups;
      if (g.tm === undefined && g.num === undefined) skip = false;
      if (g.brk) { if (/קבלת שבת|נרות/.test(g.brk)) sec = 'fri'; skip = true; if (!(g.brk === 'קבלת שבת' && /מנחה\s*(?:ו|\/|\+|-)?\s*$/.test(t.slice(0, m.index)))) pr = ''; }
      else if (g.fsh) { sec = 'fri'; pr = 'שחרית'; fresh = true; }
      else if (g.lel) { sec = 'fri'; pr = 'מעריב'; fresh = true; }
      else if (g.smin) { sec = 'sat'; pr = 'מנחה'; fresh = true; } else if (g.fmin) { sec = 'fri'; pr = 'מנחה'; fresh = true; }
      else if (g.mot) { sec = 'mot'; pr = 'מעריב'; fresh = true; }
      else if (g.fri) { sec = 'fri'; if (kind !== 'week' && pr === 'שחרית') pr = ''; } else if (g.sat) { sec = 'sat'; if (kind !== 'week' && pr !== 'שחרית') pr = ''; } else if (g.d25) sec = 'd25';
      else if (g.pr) { pr = g.pr === 'ערבית' ? 'מעריב' : g.pr; if (kind !== 'week' && pr === 'שחרית') sec = 'sat'; if (kind === 'week' && pr !== 'שחרית') sec = ''; fresh = true; }
      else if (g.tm) push(g.tm.replace('.', ':'), g.tm.includes(':'));
      else if (g.num) { const n = +g.num, gap = t.slice(Math.max(0, m.index - 14), m.index); if (pr && fresh && n >= 1 && n <= 12 && /(?:שחרית|מנחה|מעריב|ערבית|שבת|גדולה|קטנה|מוצ"ש)[\s:,-]*(?:ב|בשעה)?[\s-]*$/.test(gap)) push(n + ':00', false); }
    }
    const pa = PARSHIYOT.slice().sort((a, b) => b.length - a.length).find(p => new RegExp(`(?:פרשת|פר'|פרשה|שבת|לשבת)[: ]+${p}${R}`).test(s)); if (pa) o.title = pa;
    const cut = v => v.replace(/\.(?=\s|$)[\s\S]*$/, '').split(/,| בין קבלת שבת| ידרוש| ימסור/)[0].replace(/^(?:בין קבלת שבת ל\S+|השבת|אי"ה)\s*/, '').replace(/\s*(?:^|\s)ב?שעה.*$/, '').replace(/\s*ב?-?\d{1,2}[:.]\d{2}.*$/, '').trim();
    let sp = /(?:ידרוש|ידרשו|דורש|הדורש|ימסור(?: דרשה| שיחה)?|דרשה מפי|ישא דברים)[: ]+([^\n]+)/.exec(s), sure = true;
    if (!sp || !cut(sp[1])) { const x = sent.find(y => /בין קבלת שבת ל|ידרוש|ימסור/.test(y)); sp = x && /((?:כבוד )?(?:הרב|הגאון|הרה"ג|ר'|רבי)[^\n]+)/.exec(x); sure = false; }
    if (sp) {
      let v = cut(sp[1]); const tp = /\s(?:בנושא|על הנושא|בענין|בעניין)[: ]+(.+)$/.exec(v);
      if (tp) { o.topic = tp[1].trim().slice(0, 120); v = v.slice(0, tp.index).trim(); }
      if (v) { o.speaker = v.slice(0, 80); if (!sure) o.unclear.add('speaker'); }
    }
    // שעות שלא בסדר עולה: כדאי שמישהו יסתכל
    Object.keys(o.times).forEach(k => { const a = o.times[k].map(x => toMin(k, x)); if (a.some((x, i) => i && x < a[i - 1])) o.unclear.add(k); });
    o.lost = lost; o.unclear = [...o.unclear]; o.found = Object.keys(o.times).length; return o;
  }
  window.readGabbaiMail = readMail; // לבדיקות

  /* ================= ניהול: זמני שבת ================= */
  const ST = d => d.shulTimes || [], pend = d => ST(d).filter(r => r.status === 'pending');
  const admShuls = d => (d.synagogues || []).filter(s => s.kind !== 'horaa' && s.status === 'approved').sort((a, b) => a.name.localeCompare(b.name, 'he'));
  const nameOf = (d, id) => ((d.synagogues || []).find(s => s.id === id) || {}).name || 'בית כנסת שנמחק';
  const whenTxt = r => r.kind === 'shabbat' ? `שבת${r.title ? ' ' + r.title : ''}, ${greg(r.day)}` : `השבוע של ${greg(r.day)}`;
  const uLabel = (k, x) => x === 'speaker' ? 'הדורש' : (SLOTS[k].find(s => s[0] === x) || ['', x])[1];
  function review(d, r) {
    return `<div class="req"><div class="hd"><b>${esc(nameOf(d, r.shul_id))}</b><span class="status wait">${ic('clock')}זמני תפילות · ממתין</span></div><div class="small muted">${esc(whenTxt(r))}${r.src === 'mail' ? ' · הגיע במייל' : ''}</div>
      <dl class="sb-rev">${SLOTS[r.kind].filter(([k]) => (r.times[k] || []).length || r.unclear.includes(k)).map(([k, l]) => `<div class="${r.unclear.includes(k) ? 'q' : ''}"><dt>${l}</dt><dd>${hList(r.times[k] || []) || '—'}</dd></div>`).join('')}${r.speaker ? `<div class="${r.unclear.includes('speaker') ? 'q' : ''}"><dt>ידרוש</dt><dd>${esc(r.speaker)}</dd></div>` : ''}</dl>
      ${r.unclear.length ? `<div class="small" style="color:var(--wait)">${ic('alert', 'style="width:15px;height:15px;vertical-align:-3px"')} כדאי לבדוק מה שמסומן בצהוב, לפני שמאשרים.</div>` : ''}
      ${r.shiurim ? `<div class="small"><b>שיעורים:</b> ${lines(r.shiurim).map(txt).join(' · ')}</div>` : ''}${r.notes ? `<div class="small"><b>הודעות:</b> ${lines(r.notes).map(txt).join(' · ')}</div>` : ''}
      ${r.raw ? `<details class="small"><summary>המייל המקורי</summary><p class="sb-raw">${esc(r.raw)}</p></details>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-sb="ok" data-id="${r.id}">אישור ופרסום</button><button type="button" class="btn sm" data-sb="edit" data-id="${r.id}">תיקון</button><button type="button" class="btn sm" data-sb="no" data-id="${r.id}">דחייה</button></div></div>`;
  }
  // לוח של כמה שבתות מאותו בית כנסת מוצג ככרטיס אחד
  const isGroup = (d, r) => r.kind === 'shabbat' && pend(d).filter(x => x.kind === 'shabbat' && x.shul_id === r.shul_id).length >= 3;
  const reviews = d => (H.groupHtml ? H.groupHtml(d, pend(d).filter(r => isGroup(d, r))) : '') + pend(d).filter(r => !H.groupHtml || !isGroup(d, r)).map(r => review(d, r)).join('');
  const blank = (o = {}) => Object.assign({ id: '', shul_id: '', kind: 'shabbat', day: satOf(today()), title: parasha(satOf(today())), t: {}, speaker: '', topic: '', shiurim: '', notes: '', raw: '', src: 'manual', unclear: [], er: {} }, o);
  const toForm = r => blank({ id: r.id, shul_id: r.shul_id, kind: r.kind, day: r.day, title: r.title, t: Object.fromEntries(Object.entries(r.times).map(([k, a]) => [k, a.join(', ')])), speaker: r.speaker, topic: r.topic, shiurim: r.shiurim, notes: r.notes, raw: r.raw, src: r.src, unclear: r.unclear.slice(), live: r.status === 'approved' });
  function dayOpts(f) {
    const a = [], b = f.kind === 'shabbat' ? satOf(today()) : sunOf(today()); for (let i = 0; i < 16; i++) a.push(add(b, i * 7)); if (!a.includes(f.day)) a.unshift(f.day);
    return a.map((x, i) => `<option value="${x}" ${x === f.day ? 'selected' : ''}>${f.kind === 'shabbat' ? `${esc(heb(x))} (${greg(x)})` : `${greg(x)} עד ${greg(add(x, 5))}`}${x === b ? (f.kind === 'shabbat' ? ' · השבת הקרובה' : ' · השבוע') : ''}</option>`).join('');
  }
  function formHtml(d) {
    const f = H.f, L = H.withCur ? H.withCur(d, f.shul_id) : admShuls(d), F = (k, l, v, o = {}) => { const er = f.er[k], q = f.unclear.includes(o.u || k); return `<div class="f ${q ? 'sb-q' : ''}"><label for="sbf-${k}">${l}${o.h ? ` <span class="hint">${o.h}</span>` : ''}</label>${o.area ? `<textarea id="sbf-${k}" data-sbf="${k}" rows="3" maxlength="600" placeholder="${esc(o.ph || '')}">${esc(v || '')}</textarea>` : `<input id="sbf-${k}" data-sbf="${k}" type="text" ${o.ltr && !/[א-ת]/.test(v || '') ? 'dir="ltr" inputmode="text" style="text-align:right"' : ''} maxlength="${o.max || 400}" placeholder="${esc(o.ph || '')}" value="${esc(v || '')}" ${er ? `aria-invalid="true" aria-describedby="sbf-${k}-e"` : ''}>`}${q ? '<span class="hint" style="color:var(--wait)">לא נקרא בבירור. כדאי לבדוק.</span>' : ''}${err(er, `sbf-${k}-e`)}</div>`; };
    return `<section class="card" aria-labelledby="sbf-h"><h2 id="sbf-h">${f.id ? 'תיקון הזמנים' : H.ib ? 'זמנים שהגיעו במייל' : 'הוספת זמנים'}</h2>
      ${H.picBox ? H.picBox() : ''}${f.auto && f.auto.length ? `<div class="note">${ic('info')}<div>חלק מהשעות כבר היו באתר לתאריך הזה, למשל מלוח שלם, ולכן מילאנו אותן כאן.</div></div>` : ''}
      ${f.id ? '' : `<div class="sb-paste"><div class="f"><label for="sbf-paste">הדבקת המייל של הגבאי</label><textarea id="sbf-paste" rows="5" maxlength="6000" placeholder="מדביקים כאן את הטקסט, והאתר ממלא את השעות לבד">${esc(H.paste)}</textarea></div><div><button type="button" class="btn" data-sb="read">${ic('pencil')}מילוי אוטומטי</button></div>${f.read ? `<div class="note ${f.read.found ? 'ok' : 'wait'}" role="status">${ic(f.read.found ? 'check' : 'alert')}<div>${f.read.found ? `<b>מילאנו את מה שזיהינו.</b> עברו על השעות לפני הפרסום.${f.read.lost ? ` ${f.read.lost === 1 ? 'שעה אחת' : f.read.lost + ' שעות'} במייל לא שויכו לאף תפילה.` : ''}` : '<b>לא זיהינו זמני תפילות בטקסט.</b> אפשר למלא ידנית.'}</div></div>` : ''}</div>`}
      <div class="two"><div class="f"><label for="sbf-shul_id">בית כנסת</label><select id="sbf-shul_id" data-sbf="shul_id" ${f.er.shul_id ? 'aria-invalid="true" aria-describedby="sbf-shul_id-e"' : ''}><option value="">בוחרים</option>${L.map(s => `<option value="${s.id}" ${s.id === f.shul_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>${err(f.er.shul_id, 'sbf-shul_id-e')}${H.waits ? H.waits(d, f.shul_id) : ''}</div>
        <div class="f"><label for="sbf-kind">לאילו ימים</label><select id="sbf-kind" data-sbf="kind" ${f.id ? 'disabled' : ''}><option value="shabbat" ${f.kind === 'shabbat' ? 'selected' : ''}>שבת</option><option value="week" ${f.kind === 'week' ? 'selected' : ''}>ימי החול</option></select></div>
        <div class="f"><label for="sbf-day">תאריך</label><select id="sbf-day" data-sbf="day">${dayOpts(f)}</select></div>${f.kind === 'shabbat' ? F('title', 'שם הפרשה', f.title, { max: 40, ph: 'למשל: שמות' }) : ''}</div>
      <p class="small muted" style="margin:0">כמה שעות לאותה תפילה? מפרידים בפסיק. למשל: <bdi dir="ltr">1:00, 4:19</bdi>. אפשר להוסיף מקום אחרי השעה: <bdi>6:20 בית המדרש, 8:00 עזרת נשים</bdi></p>
      <div class="two">${SLOTS[f.kind].map(([k, l]) => F('t.' + k, l, f.t[k], { ltr: true, u: k, h: k === 'fs' ? '(לא חובה)' : ['sh25', 'shf'].includes(k) ? '(רק אם שונה)' : '' })).join('')}</div>
      ${f.kind === 'shabbat' ? `<div class="two">${F('speaker', 'מי דורש בין קבלת שבת למעריב', f.speaker, { max: 80, ph: 'למשל: הרב…' })}${F('topic', 'נושא הדרשה', f.topic, { max: 120, h: '(לא חובה)' })}</div>` : ''}
      ${F('shiurim', 'שיעורים', f.shiurim, { area: 1, h: '(כל שיעור בשורה)' })}${F('notes', 'הודעות הגבאי', f.notes, { area: 1, h: '(כל הודעה בשורה)' })}
      ${f.raw && f.id ? `<details class="small"><summary>המייל המקורי</summary><p class="sb-raw">${esc(f.raw)}</p></details>` : ''}
      <div class="actions"><button type="button" class="btn" data-sb="cancel">ביטול</button>${f.live ? '' : '<button type="button" class="btn" data-sb="draft">שמירה בלי לפרסם</button>'}<button type="button" class="btn primary" data-sb="publish">${f.live ? 'שמירת התיקון' : 'אישור ופרסום'}</button></div></section>`;
  }
  // הצגה או הסתרה של לשונית שבת. קוראים את ההגדרות מחדש לפני השמירה, כדי לא לדרוס שינוי אחר
  const visHtml = () => { const on = modOn('shabbat'); return `<section class="card"><div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div><h2 style="margin:0">לשונית שבת באתר</h2><p class="muted" style="margin:4px 0 0">${on ? 'התושבים רואים אותה.' : 'מוסתרת מהתושבים. היא לא מופיעה בשום תפריט. מנהלים יכולים לצפות בה מכאן ולהמשיך להכין זמנים.'}</p></div><span class="status ${on ? 'ok' : 'wait'}">${ic(on ? 'check' : 'lock')}${on ? 'מוצגת' : 'מוסתרת'}</span></div><div><button type="button" class="btn ${on ? '' : 'primary'}" id="sb-vis" data-sbvis="${on ? 0 : 1}">${on ? 'הסתרה מהתושבים' : 'הצגה לתושבים'}</button> <a class="btn" href="#shabbat">צפייה בלשונית</a></div></section>`; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sbvis]'); if (!b || b.disabled) return; const on = b.dataset.sbvis === '1'; b.disabled = true;
    adminDo(async () => {
      const cur = await api.settings(); if (!cur || !Object.keys(cur).length) throw new Error('settings');
      const data = Object.assign({}, cur, { modules: Object.assign({}, cur.modules, { shabbat: on }) });
      await api.saveSettings(data); S.settings = Object.assign({}, S.settings, { modules: data.modules });
      if (A().setForm) A().setForm.modules = Object.assign({}, A().setForm.modules, { shabbat: on });
    }, on ? 'לשונית שבת מוצגת לתושבים' : 'לשונית שבת מוסתרת מהתושבים').then(() => render());
  });
  function admTimes(d) {
    if (H.bd && H.boardHtml) return H.boardHtml(d);
    if (H.f) return formHtml(d);
    const L = admShuls(d), day = satOf(today()), P = pend(d), wk = sunOf(today());
    const has = (s, k, x, st) => ST(d).find(r => r.shul_id === s.id && r.kind === k && r.day === x && r.status === st);
    const done = L.filter(s => has(s, 'shabbat', day, 'approved')).length, up = ST(d).filter(r => r.status === 'approved' && r.day >= wk && !(r.kind === 'shabbat' && r.day === day)).sort((a, b) => a.day < b.day ? -1 : 1);
    return `<div style="display:grid;gap:24px;grid-template-columns:minmax(0,1fr)">${H.ready ? `<div class="note ok" role="status">${ic('check')}<div><b>הזמנים פורסמו באתר.</b> רוצים לעדכן את התושבים? ההודעה כבר כתובה.<br><button type="button" class="btn sm" data-sb="ready" style="margin-top:8px">להודעה המוכנה</button></div></div>` : ''}
      ${visHtml()}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-sb="new">${ic('plus')}הוספת זמנים</button><button type="button" class="btn" data-lu="new">${ic('plus')}הכנסת לוח שלם</button></div>
      ${H.inboxHtml ? H.inboxHtml(d) : ''}${P.length ? `<section class="card"><h2>ממתינים לאישור (${P.length})</h2><div style="display:grid;gap:12px">${reviews(d)}</div></section>` : ''}
      <section class="card"><h2>השבת הקרובה, ${esc(heb(day))}</h2><p class="muted" style="margin:0">${L.length ? `${done} מתוך ${L.length} בתי כנסת עודכנו.` : 'עוד אין בתי כנסת מאושרים. מוסיפים אותם בלשונית "בתי כנסת".'}</p>
        <div class="tbl">${L.map(s => { const r = has(s, 'shabbat', day, 'approved'), p = has(s, 'shabbat', day, 'pending'); return `<div class="trow"><div><b>${esc(s.name)}</b>${r && r.speaker ? `<div class="small muted">ידרוש: ${esc(r.speaker)}</div>` : ''}</div>${r ? `<span class="status ok">${ic('check')}עודכן</span>` : p ? `<span class="status wait">${ic('clock')}ממתין לאישור</span>` : `<span class="status bad">${ic('alert')}חסר</span>`}<div class="tacts">${r ? `<button type="button" class="btn sm" data-sb="edit" data-id="${r.id}">תיקון</button><button type="button" class="btn sm" data-sb="copy" data-id="${r.id}">העתקה לשבת הבאה</button>${delBtn('shul_times:' + r.id)}` : p ? '' : `<button type="button" class="btn sm" data-sb="new" data-shul="${s.id}">הוספה</button>`}</div></div>`; }).join('')}</div></section>
      ${up.length ? `<section class="card"><h2>ימי החול והשבתות הבאות</h2><div class="tbl">${up.map(r => `<div class="trow"><div><b>${esc(nameOf(d, r.shul_id))}</b><div class="small muted">${esc(whenTxt(r))}</div></div><span></span><div class="tacts"><button type="button" class="btn sm" data-sb="edit" data-id="${r.id}">תיקון</button><button type="button" class="btn sm" data-sb="copy" data-id="${r.id}">העתקה ל${r.kind === 'week' ? 'שבוע הבא' : 'שבת הבאה'}</button>${delBtn('shul_times:' + r.id)}</div></div>`).join('')}</div></section>` : ''}</div>`;
  }
  const parseHrs = v => { const s = String(v || '').trim(), a = []; if (!s) return a;
    const left = s.replace(/(\d{1,2})[:.](\d{2})(?!\d)\s*([^,;\d<>|]*)/g, (m, h, i, p) => { a.push(+h < 24 && +i < 60 ? `${+h}:${i}${p.replace(/[()]/g, '').trim() ? ' ' + p.replace(/[()]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim() : ''}` : ''); return ''; }).replace(/[,;\s]/g, '');
    return left || !a.length || a.includes('') || a.length > 12 ? null : a; };
  // כשיש כבר זמנים לתאריך הזה, שדה ריק מתמלא מהם. כך מייל עם שם הדורש בלבד לא מוחק את השעות מהלוח
  function fill(f) {
    if (f.id) return; (f.auto || []).forEach(k => { if (k.startsWith('t.')) delete f.t[k.slice(2)]; else f[k] = ''; }); f.auto = [];
    const r = f.shul_id && ST(A().data).find(x => x.status === 'approved' && x.shul_id === f.shul_id && x.kind === f.kind && x.day === f.day); if (!r) return;
    SLOTS[f.kind].forEach(([k]) => { if (!(f.t[k] || '').trim() && (r.times[k] || []).length) { f.t[k] = r.times[k].join(', '); f.auto.push('t.' + k); } });
    ['speaker', 'topic', 'shiurim', 'notes'].forEach(k => { if (!f[k] && r[k]) { f[k] = r[k]; f.auto.push(k); } });
  }
  const shulIn = s => { const c = x => norm(x).replace(/^(בית כנסת|בית מדרש|בהכנס|ביהכנ|ביהמד)\s*/, ''), tx = norm(s), h = admShuls(A().data).filter(x => c(x.name).length > 2 && tx.includes(c(x.name))); return h.length === 1 ? h[0].id : ''; };
  function readInto(f) {
    const r = readMail(H.paste, f.kind); f.read = r; f.raw = H.paste.slice(0, 6000); f.unclear = r.unclear; f.er = {};
    if (r.found) f.t = Object.fromEntries(Object.entries(r.times).map(([k, a]) => [k, a.join(', ')]));
    ['title', 'speaker', 'topic', 'shiurim', 'notes'].forEach(k => { if (r[k]) f[k] = r[k]; });
    if (!f.shul_id) { const c = s => norm(s).replace(/^(בית כנסת|בית מדרש|בהכנס|ביהכנ|ביהמד)\s*/, ''), tx = norm(H.paste), h = admShuls(A().data).filter(s => c(s.name).length > 2 && tx.includes(c(s.name))); if (h.length === 1) f.shul_id = h[0].id; }
    if (r.title && f.kind === 'shabbat') { for (let i = -1; i < 30; i++) { const x = add(satOf(today()), i * 7); if ((' ' + calParasha(x) + ' ').includes(' ' + r.title + ' ')) { if (i >= 0) f.day = x; break; } } }
    fill(f);
  }
  function saveTimes(status) {
    const f = H.f; f.er = {}; const times = {};
    if (!f.shul_id) f.er.shul_id = 'צריך לבחור בית כנסת';
    SLOTS[f.kind].forEach(([k]) => { const a = parseHrs(f.t[k]); if (!a) f.er['t.' + k] = 'כותבים שעה כמו 4:19, ומפרידים בפסיק'; else if (a.length) times[k] = a; });
    if (!Object.keys(f.er).length && !Object.keys(times).length && !f.speaker.trim() && !f.notes.trim() && !f.shiurim.trim()) f.er['t.' + SLOTS[f.kind][0][0]] = 'צריך למלא לפחות שעה אחת';
    if (Object.keys(f.er).length) { render(); focusErr(); return; }
    const wk = f.kind === 'week', row = { shul_id: f.shul_id, kind: f.kind, day: f.day, title: wk ? '' : f.title.trim(), times, speaker: wk ? '' : f.speaker.trim(), topic: wk ? '' : f.topic.trim(), shiurim: f.shiurim.trim(), notes: f.notes.trim(), raw: f.raw, unclear: status === 'approved' ? [] : f.unclear, status };
    const wasLive = f.live;
    adminDo(async () => { if (f.id) await api.adminUpdate('shul_times', f.id, row); else await api.adminInsert('shul_times', Object.assign({ src: f.src || 'manual' }, row)); if (H.ibDone) await H.ibDone(f.shul_id); H.f = null; H.paste = ''; if (status === 'approved' && !wasLive) published(row); load(); }, status === 'approved' ? 'פורסם באתר' : 'נשמר, וממתין לאישור');
  }
  // הודעה מוכנה: פעם אחת לכל שבת
  function published(r) { if (r.kind !== 'shabbat' || r.day !== satOf(today())) return; const sent = (A().data.messages || []).some(m => m.kind === 'shabbat' && new Date(m.created_at) > D(add(r.day, -6))); if (!sent) H.ready = r.title || 'x'; }
  const shabMsg = () => { const p = H.ready && H.ready !== 'x' ? H.ready : parasha(satOf(today())); return { kind: 'shabbat', title: p ? `זמני שבת ${p} עלו` : 'זמני השבת עלו', body: 'זמני התפילות, הדורשים וההודעות מחכים לכם בעמוד השבת. שבת שלום!', link: 'shabbat', shul_id: '', n: null }; };

  /* ================= ניהול: הודעות ================= */
  const STONES = [100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000];
  const famN = d => d.families.filter(f => f.status === 'approved').length;
  const stoneMsg = n => ({ kind: 'milestone', title: `הגענו ל-${n} משפחות!`, body: 'תודה לכל מי שהצטרף לאלפון. מכירים שכנים שעוד לא כאן? ספרו להם.', link: 'families', shul_id: '', n });
  function admMsgs(d) {
    const L = (d.messages || []).slice().sort((a, b) => a.created_at < b.created_at ? 1 : -1), n = famN(d), hit = STONES.filter(x => x <= n).pop(), nx = STONES.find(x => x > n), told = hit && L.some(m => m.kind === 'milestone' && m.n >= hit);
    const f = H.mf = H.mf || { kind: 'free', title: '', body: '', link: '', shul_id: '', n: null }, wk = L.filter(m => Date.now() - new Date(m.created_at) < 7 * 864e5).length;
    const T = [['shabbat', 'זמני השבת עלו'], ['milestone', 'אבן דרך'], ['free', 'הודעה חופשית']];
    return `<div style="display:grid;gap:24px;grid-template-columns:minmax(0,1fr)">${hit && !told ? `<div class="note ok">${ic('star')}<div><b>הגעתם ל-${hit} משפחות!</b> אפשר לבשר לתושבים.<br><button type="button" class="btn sm" data-sbt="milestone" style="margin-top:8px">להודעה המוכנה</button></div></div>` : ''}
      <section class="card" aria-labelledby="sbm-h"><h2 id="sbm-h">הודעה חדשה לתושבים</h2><p class="muted" style="margin:0">ההודעה מופיעה ב"אזור שלי", ועל הכפתור נדלק סימון קטן. לא נשלח מייל.</p>
        <div class="chips" role="group" aria-label="סוג ההודעה" style="padding-top:0">${T.map(([k, l]) => `<button type="button" class="chip" id="sbm-${k}" data-sbt="${k}" aria-pressed="${f.kind === k}">${l}</button>`).join('')}</div>
        ${f.kind === 'milestone' && !hit ? `<div class="note wait">${ic('star')}<div>יש היום ${n} משפחות. אבן הדרך הראשונה היא ${nx}, ונשארו עוד ${nx - n}.</div></div>` : ''}
        <div class="f"><label for="sbm-title">כותרת</label><input id="sbm-title" data-sbm="title" type="text" maxlength="60" value="${esc(f.title)}" ${f.er ? 'aria-invalid="true" aria-describedby="sbm-e"' : ''}>${err(f.er, 'sbm-e')}</div>
        <div class="f"><label for="sbm-body">תוכן <span class="hint">(לא חובה)</span></label><textarea id="sbm-body" data-sbm="body" rows="3" maxlength="400">${esc(f.body)}</textarea></div>
        <div class="two"><div class="f"><label for="sbm-link">קישור לעמוד באתר</label><select id="sbm-link" data-sbm="link">${LINKS.map(([v, l]) => `<option value="${v}" ${v === f.link ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="f"><label for="sbm-shul">למי מיועד</label><select id="sbm-shul" data-sbm="shul_id"><option value="">לכולם</option>${admShuls(d).map(s => `<option value="${s.id}" ${s.id === f.shul_id ? 'selected' : ''}>רק למי שבחר: ${esc(s.name)}</option>`).join('')}</select></div></div>
        ${wk >= 2 ? `<div class="note wait">${ic('alert')}<div>כבר נשלחו ${wk} הודעות בשבוע האחרון. כדאי לא להרבות, כדי שאנשים ימשיכו לשים לב לסימון.</div></div>` : ''}
        <div class="actions"><button type="button" class="btn primary" data-sb="send">${H.askSend ? 'לחצו שוב לשליחה' : 'שליחה לתושבים'}</button></div></section>
      <section class="card"><h2>הודעות שנשלחו (${L.length})</h2><div class="tbl">${L.slice(0, 40).map(m => `<div class="trow"><div><b>${esc(m.title)}</b><div class="small muted">${esc(fmtTime(m.created_at))}${m.shul_id ? ' · רק ל' + esc(nameOf(d, m.shul_id)) : ''}</div>${m.body ? `<div class="small">${esc(m.body)}</div>` : ''}</div><span></span><div class="tacts">${delBtn('site_messages:' + m.id)}</div></div>`).join('') || '<p class="muted">עוד לא נשלחו הודעות.</p>'}</div><p class="small muted" style="margin:0">הודעה מוצגת לתושבים עד 60 יום. אי אפשר לדעת מי קרא אותה.</p></section></div>`;
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (t.id === 'sbf-paste') H.paste = t.value;
    if (d.sbf && H.f && t.tagName !== 'SELECT') { if (d.sbf.startsWith('t.')) H.f.t[d.sbf.slice(2)] = t.value; else H.f[d.sbf] = t.value; if (H.f.auto) H.f.auto = H.f.auto.filter(x => x !== d.sbf); }
    if (d.sbm && H.mf) { H.mf[d.sbm] = t.value; if (H.askSend) { H.askSend = false; const b = document.querySelector('[data-sb="send"]'); if (b) b.textContent = 'שליחה לתושבים'; } }
  });
  document.addEventListener('change', e => {
    const t = e.target, k = t.dataset.sbf; if (!k || t.tagName !== 'SELECT' || !H.f) return; H.f[k] = t.value;
    if (k === 'kind') { H.f.day = t.value === 'shabbat' ? satOf(today()) : sunOf(today()); H.f.t = {}; H.f.unclear = []; H.f.er = {}; H.f.read = null; H.f.auto = []; fill(H.f); render(); }
    if (k === 'shul_id') { fill(H.f); render(); }
    if (k === 'day' && H.f.kind === 'shabbat') { const r = ST(A().data).find(x => x.kind === 'shabbat' && x.day === t.value && x.title); H.f.title = r ? r.title : calParasha(t.value); fill(H.f); render(); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sbmode) { H.mode = d.sbmode; H.slot = ''; H.day = ''; render(); return; }
    if (d.sbview) { H.view = d.sbview; render(); return; }
    if (d.sbslot) { H.slot = d.sbslot; render(); return; }
    if (d.sbday) { H.day = d.sbday; render(); return; }
    if (d.sbshul) { put(MYK, d.sbshul); badge(); render(); const p = document.querySelector('.sb-pick'); if (p) p.scrollLeft = 0; return; }
    if (d.sbt) { const n = famN(A().data); H.askSend = false; H.mf = d.sbt === 'shabbat' ? shabMsg() : d.sbt === 'milestone' ? stoneMsg(STONES.filter(x => x <= n).pop() || STONES[0]) : { kind: 'free', title: '', body: '', link: '', shul_id: '', n: null }; render(); return; }
    if (d.atab) { H.f = null; H.askSend = false; H.bd = null; H.ib = null; }
    if (!d.sb) return; const data = A().data, row = d.id && ST(data).find(r => r.id === d.id);
    switch (d.sb) {
      case 'print': printPage(); return;
      case 'share': share(); return;
      case 'new': H.f = blank({ shul_id: d.shul || '' }); H.ib = null; H.paste = ''; H.ready = ''; render(); window.scrollTo({ top: 0 }); return;
      case 'edit': H.ib = null; H.f = toForm(row); A().tab = 'shtimes'; render(); window.scrollTo({ top: 0 }); return;
      case 'copy': { const day = add(row.day, 7), k = ST(data).find(x => x.kind === 'shabbat' && x.day === day && x.title); H.f = Object.assign(toForm(row), { id: '', live: false, day, title: k ? k.title : row.kind === 'shabbat' ? calParasha(day) : '', speaker: '', topic: '', notes: '', raw: '', unclear: [] }); H.paste = ''; render(); window.scrollTo({ top: 0 }); return; }
      case 'cancel': H.f = null; H.ib = null; render(); return;
      case 'read': {
        const f = H.f; if (!H.paste.trim()) { toast('קודם מדביקים את המייל'); return; }
        if (H.asBoard && H.asBoard(H.paste, f.shul_id)) { H.f = null; render(); toast('זה לוח של כמה שבתות'); return; }
        readInto(f); render(); return;
      }
      case 'draft': saveTimes('pending'); return;
      case 'publish': saveTimes('approved'); return;
      case 'ok': adminDo(async () => { await api.adminUpdate('shul_times', row.id, { status: 'approved', unclear: [] }); published(row); load(); }, 'פורסם באתר'); return;
      case 'no': adminDo(() => api.adminUpdate('shul_times', row.id, { status: 'rejected' }), 'נדחה, ולא יופיע באתר'); return;
      case 'ready': H.mf = shabMsg(); H.ready = ''; A().tab = 'msgs'; render(); window.scrollTo({ top: 0 }); return;
      case 'send': {
        const f = H.mf; f.er = ''; if (!f.title.trim()) { f.er = 'צריך לכתוב כותרת'; H.askSend = false; render(); focusErr(); return; }
        if (f.kind === 'milestone' && famN(data) < f.n) { toast(`עוד לא הגעתם ל-${f.n} משפחות`); return; }
        if (!H.askSend) { H.askSend = true; render(); const x = document.querySelector('[data-sb="send"]'); if (x) x.focus(); return; }
        H.askSend = false;
        adminDo(async () => { await api.adminInsert('site_messages', { kind: f.kind, title: f.title.trim(), body: f.body.trim(), link: f.link, shul_id: f.shul_id || null, n: f.n }); H.mf = null; if (f.kind === 'shabbat') H.ready = ''; load(); }, 'ההודעה נשלחה');
      }
    }
  });
  // מחיקה בניהול עוברת דרך app.js. אחריה מרעננים גם את מה שהציבור רואה
  document.addEventListener('click', e => { const b = e.target.closest('[data-del^="shul_times:"],[data-del^="site_messages:"]'); if (b) setTimeout(load, 1500); });

  /* ---------- רישום ---------- */
  VIEWS.shabbat = vShabbat; NAVKEY.shabbat = 'shabbat';
  if (window.ADM_X) {
    const X = window.ADM_X, t0 = X.tabs, p0 = X.pending, r0 = X.requests;
    X.tabs = d => { const t = t0(d), i = t.findIndex(x => x[0] === 'shuls'), n = pend(d).length + (H.inboxN ? H.inboxN(d) : 0); t.splice(i + 1, 0, ['shtimes', 'זמני שבת וחול' + (n ? ` (${n})` : '')], ['msgs', 'הודעות לתושבים']); return t; };
    X.pending = d => p0(d) + pend(d).length + (H.inboxN ? H.inboxN(d) : 0); X.requests = d => r0(d) + reviews(d);
    X.bodies.shtimes = admTimes; X.bodies.msgs = admMsgs;
  }
  Object.assign(H, { SLOTS, PARSHIYOT, today, add, satOf, heb, greg, toMin, hOf, pOf, hList, calParasha, admShuls, nameOf, parseHrs, blank, readInto, shulIn, published, load, rowsOf: ST, pend });
  load();
  if (location.hash === '#shabbat') render();
})();
