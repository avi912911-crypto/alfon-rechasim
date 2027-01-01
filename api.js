/* אלפון רכסים: שכבת הנתונים.
   מצב אמיתי: Supabase (כשממולאים הפרטים ב-config.js).
   מצב דמו: נתונים לדוגמה בזיכרון, כדי שאפשר יהיה לראות ולבדוק הכל לפני החיבור. */
(function () {
  const C = window.ALFON_CONFIG || {};
  const LIVE = !!(C.supabaseUrl && C.supabaseKey);

  /* ---------- עזרים משותפים ---------- */
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const normKey = s => (s || '').replace(/[֑-ׇ]/g, '').replace(/["'״׳.\s\-]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/[וי]/g, '');

  // מה מבקר רואה מתוך רשומת משפחה מלאה. as: human | member | paid
  function shortView(r, as) {
    const member = as === 'member' || as === 'paid';
    const cs = k => { const v = (r.vis || {})[k] || 'h'; return v === 'p' || (v === 'm' && member); };
    const o = { id: r.id, last: r.last_name, first: r.first_name };
    if (r.street && cs('addr')) { o.street = r.street; o.num = r.house_num; }
    ['home', 'm1', 'm2', 'fax', 'email'].forEach(k => { if (r[k] && cs(k)) o[k] = r[k]; });
    if (o.m1) o.m1n = r.m1_name;
    if (o.m2) o.m2n = r.m2_name;
    o.locked = ['home', 'm1', 'm2'].some(k => r[k] && !cs(k));
    return o;
  }

  function friendly(e) {
    if (e === 'cancel') return '';
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
    if (/rate_limited/.test(m)) return 'יותר מדי חיפושים בזמן קצר. נסו שוב בעוד כמה דקות.';
    if (/too_many_orders/.test(m)) return 'כבר נשלחו כמה בקשות היום. אפשר לנסות שוב מחר.';
    if (/delete_needs_approval/.test(m)) return 'המחיקה עוברת לאישור מנהל. רעננו את הדף ונסו שוב.';
    if (/residents_only/.test(m)) return 'האפשרות הזו סגורה.';
    if (/finance_auto/.test(m)) return 'הרישום הזה נוצר מרכישה. משנים אותו דרך הרכישה עצמה.';
    if (/finance_refund_big/.test(m)) return 'ההחזר לא יכול להיות גדול ממה ששולם.';
    if (/payload too large receipt/.test(m)) return 'הקובץ גדול מדי. עד 5 מגה.';
    if (/mail_text_bad/.test(m)) return 'צריך למלא נושא ותוכן, ולא ארוך מדי.';
    if (/shop_closed/.test(m)) return 'המכירה סגורה כרגע. אפשר לנסות שוב מאוחר יותר.';
    if (/coupon_bad/.test(m)) return 'הקופון כבר לא זמין.';
    if (/pay_not_ready/.test(m)) return 'התשלום באתר עוד לא פעיל. מנהל האלפון ייצור איתכם קשר.';
    if (/pay_down/.test(m)) return 'חברת הסליקה לא עונה כרגע. לא חויבתם. נסו שוב בעוד כמה דקות.';
    if (/pay_refused/.test(m)) return 'לא הצלחנו לפתוח את דף התשלום. לא חויבתם. כתבו לנו ונעזור.';
    if (/order_closed/.test(m)) return 'אי אפשר לשנות את הרכישה הזו. רעננו את הנתונים.';
    if (/user_not_found/.test(m)) return 'לא מצאנו משתמש עם המייל הזה. הוא צריך להיכנס לאתר פעם אחת קודם.';
    if (/request_handled/.test(m)) return 'הבקשה הזו כבר טופלה. רעננו את הנתונים.';
    if (/request_incomplete/.test(m)) return 'חסרים פרטים בבקשה. פותחים אותה ומשלימים.';
    if (/family_missing/.test(m)) return 'המשפחה הזו כבר לא באלפון. רעננו את הנתונים.';
    if (/not_admin/.test(m)) return 'הפעולה הזו מיועדת למנהלים שעברו אימות דו-שלבי.';
    if (/duplicate key|unique/i.test(m)) return 'כבר קיימת רשומה כזו.';
    if (/captcha/i.test(m)) return 'בדיקת "אני לא רובוט" נכשלה. נסו שוב.';
    if (/expired|invalid.*(otp|token|code)|(otp|token|code).*invalid/i.test(m)) return 'הקוד לא נכון או שפג תוקפו. אפשר לבקש קוד חדש.';
    if (/Invalid TOTP|mfa|factor/i.test(m)) return 'הקוד מאפליקציית האימות לא נכון. נסו את הקוד העדכני.';
    if (/rate limit|security purposes|too many/i.test(m)) return 'נשלחו יותר מדי בקשות. נסו שוב בעוד כמה דקות.';
    if (/error sending .*(mail|email)/i.test(m)) return 'לא הצלחנו לשלוח את המייל. זו תקלה אצלנו, והכתובת שלכם לא הבעיה. נסו שוב מאוחר יותר.';
    if (/payload too large|exceeded the maximum|mime type/i.test(m)) return 'הקובץ גדול מדי או מסוג לא נתמך. JPG, PNG או WebP, עד 500KB.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.';
    if (/check constraint|violates/i.test(m)) return 'אחד הפרטים לא תקין. בדקו את השדות ונסו שוב.';
    if (/row-level security|permission denied/i.test(m)) return 'אין הרשאה לפעולה הזו.';
    return 'משהו השתבש. נסו שוב.';
  }

  /* ================= מצב אמיתי: Supabase ================= */
  function liveApi() {
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
    });
    const ok = async p => { const { data, error } = await p; if (error) throw error; return data; };
    const rpc = (fn, args) => ok(sb.rpc(fn, args || {}));
    const session = async () => (await sb.auth.getSession()).data.session;
    const mediaUrl = p => p ? `${C.supabaseUrl}/storage/v1/object/public/media/${p.split('/').map(encodeURIComponent).join('/')}` : '';
    async function fetchAll(build) { // Supabase מחזיר עד 1000 שורות בכל פעם
      let out = [], from = 0;
      for (;;) {
        const part = await ok(build().range(from, from + 999));
        out = out.concat(part);
        if (part.length < 1000) return out;
        from += 1000;
      }
    }
    const api = {
      live: true, mediaUrl, shortView,
      async init() { await sb.auth.getSession(); },
      async whoami() {
        const s = await session();
        if (!s) return { kind: 'guest', real: false, adminUser: false, email: '', subUntil: null };
        const st = await rpc('me_status');
        return { kind: st.kind, real: st.real, adminUser: st.admin_user, email: s.user.email || '', userId: s.user.id };
      },
      async verifyHuman(token) { const { error } = await sb.auth.signInAnonymously({ options: { captchaToken: token } }); if (error) throw error; },
      async sendEmailCode(email, token) {
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, captchaToken: token } });
        if (error) throw error;
      },
      async verifyEmailCode(email, code) { const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' }); if (error) throw error; },
      async google() {
        sessionStorage.setItem('alfon-after-login', location.hash || '#home');
        const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
        if (error) throw error;
      },
      async logout() { await sb.auth.signOut(); },

      searchFamilies: o => rpc('alfon_search', { p_q: o.q || '', p_letter: o.letter || '', p_street: o.street || '', p_limit: o.limit || 20, p_offset: o.offset || 0 }),
      letters: () => rpc('alfon_letters'),
      businesses: async () => (await rpc('public_businesses')).map(b => ({ ...b, logo_url: mediaUrl(b.logo_path) })),
      async settings() { const d = await ok(sb.from('settings').select('data').eq('id', 1).maybeSingle()); return d ? d.data : {}; },
      async ads() {
        const today = new Date().toISOString().slice(0, 10);
        const d = await ok(sb.from('ads').select('*').eq('active', true));
        return d.filter(a => (!a.starts || a.starts <= today) && (!a.ends || a.ends >= today)).map(a => ({ ...a, image_url: mediaUrl(a.image_path) }));
      },
      async hero() { const d = await ok(sb.from('hero_images').select('*').order('sort')); return d.map(h => ({ ...h, url: mediaUrl(h.path) })); },

      async myFamily() { const s = await session(); if (!s) return null; return ok(sb.from('families').select('*').eq('owner_id', s.user.id).maybeSingle()); },
      async saveFamily(row) {
        if (row.id) { const { id, ...p } = row; return ok(sb.from('families').update(p).eq('id', id).select().single()); }
        return ok(sb.from('families').insert(row).select().single());
      },
      async uid() { const s = await session(); return s ? s.user.id : ''; },
      async upload(file, folder) {
        const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[file.type] || 'jpg';
        const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        return path;
      },
      async submitBusiness(row, logo) {
        if (logo) { const s = await session(); row.logo_path = await api.upload(logo, `logos/${s.user.id}`); }
        return ok(sb.from('businesses').insert(row).select().single());
      },
      submitPrintOrder: row => ok(sb.from('print_orders').insert(row)),
      // שלב 11: רכישות וביטולים
      shopOrder: row => ok(sb.from('shop_orders').insert(row).select('id').single()),
      // שלב 19: דף התשלום של חברת הסליקה
      payStart: id => rpc('pay_start', { p_order: id }),
      payVerify: q => rpc('pay_verify', { p_query: q }),
      payCheck: () => rpc('pay_check'),
      myBusinesses: () => api.myRows('businesses'),
      async myOrders() { const s = await session(); if (!s || s.user.is_anonymous) return []; return ok(sb.from('shop_orders').select('id,kind,name,amount,status,created_at,ref').eq('user_id', s.user.id).order('created_at', { ascending: false }).limit(20)); },
      couponCheck: (code, kind) => rpc('coupon_check', { p_code: code, p_kind: kind }),
      cancelRequest: row => ok(sb.from('cancel_requests').insert(row)),

      /* שלב 2: גמ"חים, בתי כנסת, מספרים חשובים */
      gmachim: () => rpc('public_gmachim'),
      synagogues: async () => (await rpc('public_synagogues')).map(s => ({ ...s, image_url: mediaUrl(s.image_path) })),
      numbers: () => ok(sb.from('important_numbers').select('*').order('cat').order('sort').order('name')),
      async submitRow(t, row) { return ok(sb.from(t).insert(row).select().single()); },
      async myRows(t) { const s = await session(); if (!s || s.user.is_anonymous) return []; return ok(sb.from(t).select('*').eq('owner_id', s.user.id).order('created_at')); },
      async adminList(t, order) { const d = await fetchAll(() => sb.from(t).select('*').order(order || 'created_at', { ascending: order === 'name' || order === 'sort' })); return d.map(r => r.image_path !== undefined ? { ...r, image_url: mediaUrl(r.image_path) } : r); },
      // שלב 3: מועדפים בחשבון, משפחות שמורות לפי כללי הפרטיות, ודיווח על טעות
      async favList() { const s = await session(); if (!s || s.user.is_anonymous) return []; return (await ok(sb.from('favorites').select('kind,item_id').eq('user_id', s.user.id))).map(r => r.kind + ':' + r.item_id); },
      async favAdd(k) { const [kind, item_id] = k.split(':'); const { error } = await sb.from('favorites').insert({ kind, item_id }); if (error && error.code !== '23505') throw error; },
      async favDel(k) { const [kind, item_id] = k.split(':'); await ok(sb.from('favorites').delete().eq('kind', kind).eq('item_id', item_id)); },
      familiesByIds: ids => rpc('alfon_by_ids', { p_ids: ids }),
      report: row => ok(sb.from('reports').insert(row)),

      /* ניהול */
      async adminState() {
        const s = await session();
        if (!s || s.user.is_anonymous) return { stage: 'login' };
        const st = await rpc('me_status');
        if (!st.admin_user) return { stage: 'denied', email: s.user.email };
        const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal && aal.currentLevel === 'aal2') return { stage: 'ready', email: s.user.email };
        const { data: f } = await sb.auth.mfa.listFactors();
        const totp = ((f && f.totp) || []).find(x => x.status === 'verified');
        return totp ? { stage: 'verify', factorId: totp.id, email: s.user.email } : { stage: 'enroll', email: s.user.email };
      },
      async mfaEnroll() {
        const { data: f } = await sb.auth.mfa.listFactors();
        for (const x of ((f && f.all) || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
        const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'אלפון רכסים ' + Date.now() });
        if (error) throw error;
        return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
      },
      async mfaVerify(factorId, code) { const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code }); if (error) throw error; },
      async adminLoad() {
        const [families, businesses, orders, ads, hero, log, admins] = await Promise.all([
          fetchAll(() => sb.from('families').select('*').order('last_name').order('first_name')),
          fetchAll(() => sb.from('businesses').select('*').order('created_at', { ascending: false })),
          ok(sb.from('print_orders').select('*').order('created_at', { ascending: false }).limit(1000)),
          ok(sb.from('ads').select('*').order('created_at', { ascending: false })),
          ok(sb.from('hero_images').select('*').order('sort')),
          ok(sb.from('audit_log').select('*').order('at', { ascending: false }).limit(200)),
          ok(sb.from('admins').select('*'))
        ]);
        return {
          families, orders, log, admins,
          businesses: businesses.map(b => ({ ...b, logo_url: mediaUrl(b.logo_path) })),
          ads: ads.map(a => ({ ...a, image_url: mediaUrl(a.image_path) })),
          hero: hero.map(h => ({ ...h, url: mediaUrl(h.path) }))
        };
      },
      adminInsert: (t, row) => ok(sb.from(t).insert(row).select().single()),
      adminUpdate: (t, id, patch) => ok(sb.from(t).update(patch).eq('id', id).select().single()),
      adminDelete: (t, id, key) => ok(sb.from(t).delete().eq(key || 'id', id)),
      saveSettings: data => ok(sb.from('settings').update({ data }).eq('id', 1)),
      addAdmin: email => rpc('admin_add_admin', { p_email: email }),
      // שלב 6: מייל הכניסה של כל משפחה, למנהלים בלבד
      familyEmails: () => rpc('admin_family_emails'),
      // שלב 28: מייל השולח של עסקים, בעלי מקצוע, גמ"חים ובתי כנסת
      ownerEmails: () => rpc('admin_owner_emails'),
      // שלב 4: בקשות מנדרים פלוס. הרשמה שכבר נקלטה לא נוספת שוב
      async famReqAdd(rows) { let n = 0; for (let i = 0; i < rows.length; i += 200) n += (await ok(sb.from('family_requests').upsert(rows.slice(i, i + 200), { onConflict: 'source,ext_id', ignoreDuplicates: true }).select('id'))).length; return n; },
      famReqApprove: (id, fam, groups) => rpc('family_request_approve', { p_id: id, p_family: fam, p_groups: groups }),
      // שלב 15: מונה ומיילים
      // שלב 24: זמני שבת וחול, והודעות לתושבים
      shulTimes: () => rpc('public_shul_times'),
      // שלב 26: לוח שלם, ומה שהגיע מתיבת המייל. התמונה נטענת רק כשפותחים
      adminInsertMany: (t, rows) => ok(sb.from(t).insert(rows).select('id')),
      timesInbox: () => ok(sb.from('times_inbox').select('id,sender,subject,got_at,txt,pic_type,status,shul_id,part').eq('status', 'new').order('got_at', { ascending: false }).limit(60)),
      timesPic: id => ok(sb.from('times_inbox').select('pic,pic_type').eq('id', id).single()),
      timesInboxSet: (id, patch) => ok(sb.from('times_inbox').update(patch).eq('id', id).select('id').single()),
      timesMail: () => rpc('admin_times_mail'),
      messages: () => rpc('public_messages'),
      siteHit: k => rpc('site_hit', { p_kind: k }),
      siteStats: () => rpc('admin_site_stats'),
      mailGet: () => rpc('admin_mail_get'),
      mailSave: x => rpc('admin_mail_save', { p: x }),
      mailTest: k => rpc('admin_mail_test', { p_kind: k }),
      // שלב 16: הכנסות והוצאות
      finLoad: () => rpc('admin_finance'),
      finSave: (id, row) => id ? ok(sb.from('finance').update(row).eq('id', id).select().single()) : ok(sb.from('finance').insert(row).select().single()),
      finDelete: id => ok(sb.from('finance').delete().eq('id', id)),
      finFixedSave: (id, row) => id ? ok(sb.from('finance_fixed').update(row).eq('id', id).select().single()) : ok(sb.from('finance_fixed').insert(row).select().single()),
      finFixedDelete: id => ok(sb.from('finance_fixed').delete().eq('id', id)),
      async finUpload(file) { const ext = ({ 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' })[file.type] || 'jpg', path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`; await ok(sb.storage.from('receipts').upload(path, file, { contentType: file.type, upsert: false })); return path; },
      finFileUrl: async path => (await ok(sb.storage.from('receipts').createSignedUrl(path, 120))).signedUrl,
      finRemoveFile: path => ok(sb.storage.from('receipts').remove([path])),
      // שלב 13: אישור בקשת מחיקה
      familyDeleteApprove: (id, all, fields) => rpc('family_delete_approve', { p_id: id, p_all: all, p_fields: fields }),
      logAction: (a, t) => rpc('log_action', { p_action: a, p_target: t || '' }),
      async removeMedia(path) { if (path) await sb.storage.from('media').remove([path]); }
    };
    return api;
  }

  /* ================= מצב דמו ================= */
  function demoApi() {
    const D = demoSeed();
    const me = { kind: 'guest', real: false };
    const wait = (v, ms = 250) => new Promise(r => setTimeout(() => r(typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v))), ms));
    const uid = () => 'd' + Math.random().toString(36).slice(2, 10);
    const now = () => new Date().toISOString();
    const log = (action, target) => D.log.unshift({ id: uid(), at: now(), actor_email: 'admin@demo', action, target: target || '', details: {} });
    const kindNow = () => {
      if (me.kind === 'paid') return 'paid';
      if (!me.real) return me.kind;
      const f = D.families.find(x => x.owner_id === 'me');
      return f && f.status === 'approved' ? 'member' : 'human';
    };
    const seen = new Set(); // הדגמת המכסה היומית
    const fileUrl = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    const api = {
      live: false, shortView, mediaUrl: p => p,
      async init() {},
      setDemoViewer(k) { me.kind = k; me.real = k !== 'guest' && k !== 'human'; },
      async whoami() { return wait({ kind: kindNow(), real: me.real, adminUser: true, email: me.real ? 'demo@example.com' : '' }, 50); },
      async verifyHuman() { if (me.kind === 'guest') me.kind = 'human'; return wait(true, 400); },
      async sendEmailCode() { return wait(true, 400); },
      async verifyEmailCode(email, code) { if (!/^\d{6,8}$/.test(code)) throw new Error('invalid otp'); me.real = true; me.kind = 'member'; return wait(true, 300); },
      async google() { me.real = true; me.kind = 'member'; return wait(true, 300); },
      async logout() { me.real = false; me.kind = 'guest'; return wait(true, 100); },

      async searchFamilies(o) {
        const k = kindNow(), paid = k === 'paid', nq = normKey(o.q);
        let m = D.families.filter(f => f.status === 'approved')
          .filter(f => !nq || [f.last_name, f.first_name, f.last_name + f.first_name, f.first_name + f.last_name].concat(paid && (f.vis || {}).addr !== 'h' ? [f.street] : []).some(h => normKey(h).includes(nq)))
          .filter(f => !o.letter || f.last_name.startsWith(o.letter))
          .filter(f => !paid || !o.street || (f.street === o.street && (f.vis || {}).addr !== 'h'))
          .sort((a, b) => a.last_name.localeCompare(b.last_name, 'he') || a.first_name.localeCompare(b.first_name, 'he'));
        const total = m.length, off = o.offset || 0, lim = Math.min(o.limit || 20, 20);
        const short = (o.q || '').replace(/\s/g, '').length === 1, max = { human: 60, member: 150, paid: 300 }[k] || 0;
        const rows = m.slice(off, off + lim).map(f => {
          if (k === 'guest') return { id: f.id, last: f.last_name, first: f.first_name, locked: false };
          const v = shortView(f, k);
          if (!['street', 'home', 'm1', 'm2', 'fax', 'email'].some(x => v[x])) return v;
          if (!short && !seen.has(f.id) && seen.size < max) seen.add(f.id);
          return !short && seen.has(f.id) ? v : { id: v.id, last: v.last, first: v.first, locked: v.locked, held: short ? 'short' : 'quota' };
        });
        return wait({ total: Math.min(total, off + rows.length + 1), rows, viewer: k });
      },
      async letters() {
        const a = D.families.filter(f => f.status === 'approved');
        return wait({ letters: [...new Set(a.map(f => f.last_name[0]))] }, 50);
      },
      async businesses() { return wait(D.businesses.filter(b => b.status === 'approved').map(b => ({ ...b, over: !!b.paid_until && b.paid_until < new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) })).filter(b => b.cat === 'pro' || !b.over).map(b => ({ ...b, sponsored: b.sponsored && !b.over })).sort((a, b) => (b.sponsored - a.sponsored) || a.name.localeCompare(b.name, 'he')).map(b => ({ ...b, logo_url: b.logo_path })), 100); },
      async settings() { return wait(D.settings, 50); },
      async ads() { return wait(D.ads.filter(a => a.active).map(a => ({ ...a, image_url: a.image_path })), 50); },
      async hero() { return wait(D.hero.map(h => ({ ...h, url: h.path })), 50); },

      async myFamily() { return wait(me.real ? (D.families.find(f => f.owner_id === 'me') || null) : null, 150); },
      async saveFamily(row) {
        if (row.id) {
          const f = D.families.find(x => x.id === row.id);
          const moved = ['last_name', 'first_name', 'street', 'house_num'].some(k => k in row && row[k] !== f[k]);
          const old = JSON.parse(JSON.stringify(f)), P = ['home', 'm1', 'm2', 'fax'], had = old.del_fields || [];
          Object.assign(f, row, { updated_at: now() }); f.vis = Object.assign({}, f.vis);
          if (row.del_at && !old.del_at) { f.del_prev = old.status; f.status = 'pending'; }
          if (old.del_at && row.del_at === null) f.status = f.del_prev;
          let del = (f.del_fields || []).slice();
          P.forEach(k => { if (!f[k] && old[k]) { f[k] = old[k]; if (k + '_name' in old) f[k + '_name'] = old[k + '_name']; del.push(k); } });
          del = [...new Set(del)].filter(k => old[k] && f[k] === old[k]); del.forEach(k => { if (!had.includes(k)) f.vis[k] = 'h'; });
          f.del_fields = del.filter(k => f.vis[k] === 'h');
          if (moved) { f.status = 'pending'; if (f.del_at) f.del_prev = 'pending'; }
          return wait(f);
        }
        const f = Object.assign({ id: uid(), owner_id: 'me', status: 'pending', created_at: now(), consent_at: now() }, row);
        D.families.push(f);
        return wait(f, 400);
      },
      async siteHit(k) { D.hits = D.hits || { visit: 41, visitor: 28, search: 63 }; D.hits[k]++; return wait(true, 20); },
      async siteStats() { D.hits = D.hits || { visit: 41, visitor: 28, search: 63 }; return wait([D.hits, { visit: 57, visitor: 39, search: 88 }, { visit: 33, visitor: 25, search: 40 }].map((x, i) => Object.assign({ day: new Date(Date.now() - i * 864e5).toISOString().slice(0, 10) }, x))); },
      async mailGet() { D.mail = D.mail || { enabled: true, digest_on: true, digest_empty: false, digest_hour: 23, texts: {}, recent: [], defaults: Object.fromEntries(['approved', 'again', 'del_num', 'del_fam', 'digest'].map(k => [k, { subj: k === 'digest' ? '{בקשות}' : 'משפחת {משפחה}, הודעה לדוגמה', body: k === 'digest' ? 'באלפון רכסים {בקשות}. {המתנה}\n\n{כפתור}' : 'שלום למשפחת {משפחה},\n\nזה נוסח לדוגמה.\n\n{כפתור}\n\nתודה,\nאלפון רכסים' }])) }; return wait(D.mail); },
      async mailSave(x) { const m = D.mail; Object.assign(m, JSON.parse(JSON.stringify(x))); Object.keys(m.texts).forEach(k => { if (JSON.stringify(m.texts[k]) === JSON.stringify(m.defaults[k])) delete m.texts[k]; }); return wait(true); },
      async mailTest(k) { D.mail.recent.unshift({ kind: 'test_' + k, to: 'admin@demo', at: now(), sent: now(), tries: 1 }); return wait('admin@demo'); },
      async finLoad() {
        const F = D.fin = D.fin || { rows: [], fixed: [] }, today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
        F.fixed.forEach(x => { if (!x.made && x.starts <= today) { x.made = true; F.rows.push({ id: uid(), kind: 'out', day: x.starts, amount: x.amount, name: x.name, who: x.who, cat: x.cat, note: x.note, receipt: '', source: 'fixed' }); } });
        D.shopOrders.forEach(o => { const has = k => F.rows.some(r => r.ref === o.id && r.kind === k), add = (kind, name) => F.rows.push({ id: uid(), kind, day: today, amount: o.amount, name, who: o.name, cat: 'biz', note: '', receipt: '', source: 'shop', ref: o.id }); if (o.status === 'paid' && o.amount > 0 && !has('in')) add('in', 'רישום עסק, כרטיס רגיל'); if (o.status === 'cancelled' && has('in') && !has('refund')) add('refund', 'החזר: רישום עסק, כרטיס רגיל'); });
        return wait({ today, rows: F.rows.slice().sort((a, b) => b.day.localeCompare(a.day)), fixed: F.fixed });
      },
      async finSave(id, row) { if (id) Object.assign(D.fin.rows.find(x => x.id === id), row); else D.fin.rows.push(Object.assign({ id: uid(), source: 'manual', receipt: '' }, row)); return wait(true); },
      async finDelete(id) { D.fin.rows = D.fin.rows.filter(x => x.id !== id); return wait(true); },
      async finFixedSave(id, row) { if (id) Object.assign(D.fin.fixed.find(x => x.id === id), row); else D.fin.fixed.push(Object.assign({ id: uid() }, row)); return wait(true); },
      async finFixedDelete(id) { D.fin.fixed = D.fin.fixed.filter(x => x.id !== id); return wait(true); },
      async finUpload(file) { return fileUrl(file); }, async finFileUrl(x) { return x; }, async finRemoveFile() {},
      async familyDeleteApprove(id, all) { const f = D.families.find(x => x.id === id); if (all) D.families = D.families.filter(x => x !== f); else { f.del_fields.forEach(k => { f[k] = ''; if (k + '_name' in f) f[k + '_name'] = ''; }); f.del_fields = []; } log(all ? 'families:delete' : 'families:update', f.last_name + ', ' + f.first_name); return wait(true); },
      async upload(file) { return fileUrl(file); },
      async uid() { return 'demo'; },
      async submitBusiness(row, logo) {
        const b = Object.assign({ id: uid(), owner_id: 'me', status: 'pending', sponsored: false, created_at: now(), logo_path: logo ? await fileUrl(logo) : '' }, row);
        D.businesses.unshift(b);
        return wait(b, 400);
      },
      async submitPrintOrder(row) { D.orders.unshift(Object.assign({ id: uid(), status: 'new', created_at: now() }, row)); return wait(true, 400); },

      async shopOrder(row) { const s = D.settings, pr = row.kind === 'sub' ? s.subPrice : row.kind === 'biz' ? s.bizPrice : (s.shop || {}).promoPrice; D.shopOrders.unshift(Object.assign({ id: uid(), status: 'new', email: 'demo@example.com', amount: parseFloat(pr) || 0, full_amount: parseFloat(pr) || 0, until: null, created_at: now() }, row, D.cpOk && row.coupon === D.cpOk.code ? { amount: D.cpOk.amount } : {})); return wait({ id: D.shopOrders[0].id }, 300); },
      async payStart(id) { const o = D.shopOrders.find(x => x.id === id); return wait(location.origin + location.pathname + '?Id=1&CCode=0&Amount=' + o.amount + '&ACode=1&Order=1&Sign=demo', 300); },
      async payVerify(q) { return wait(/Sign=demo/.test(q) ? { state: 'ok', amount: +(/Amount=([\d.]+)/.exec(q) || [0, 0])[1], until: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) } : { state: (/Sign=(\w+)/.exec(q) || [0, 'bad'])[1] }, 300); },
      async payCheck() { return wait(D.payCheck || { ok: false, why: 'missing', missing: ['hyp_masof', 'hyp_key', 'hyp_passp'] }, 200); },
      async myOrders() { return wait(me.real ? D.shopOrders : [], 80); },
      async myBusinesses() { return wait(me.real ? D.businesses.filter(b => b.owner_id === 'me') : [], 80); },
      async couponCheck(code, kind) {
        const k = code.replace(/[\s-]/g, '').toUpperCase(), c = D.coupons.find(x => x.code === k), s = D.settings, full = parseFloat(kind === 'biz' ? s.bizPrice : (s.shop || {}).promoPrice) || 0, used = D.shopOrders.filter(o => o.coupon === k && o.status !== 'cancelled').length;
        const why = !c || !c.active ? 'bad' : c.until && c.until < now().slice(0, 10) ? 'ended' : c.applies !== 'all' && c.applies !== kind ? 'kind' : c.max_uses && used >= c.max_uses ? 'used' : '';
        if (why) return wait({ ok: false, why }, 200);
        D.cpOk = { ok: true, code: k, kind, full, amount: Math.max(0, Math.round((c.off_kind === 'pct' ? full * (100 - c.off_value) / 100 : full - c.off_value) * 100) / 100), link: c['link_' + kind] || '' }; return wait(D.cpOk, 200);
      },
      async cancelRequest(row) { D.cancels.unshift(Object.assign({ id: uid(), status: 'new', created_at: now() }, row)); return wait(true, 300); },

      async gmachim() { return wait(D.gmachim.filter(g => g.status === 'approved').map(g => ({ ...g, phone: g.show_phone ? g.phone : '' })), 80); },
      async synagogues() { return wait(D.synagogues.filter(s => s.status === 'approved').map(s => ({ ...s, image_url: s.image_path, gabbai_name: s.show_gabbai ? s.gabbai_name : '', gabbai_phone: s.show_gabbai ? s.gabbai_phone : '' })), 80); },
      async numbers() { return wait(D.numbers, 50); },
      async adminInsertMany(t, rows) { for (const r of rows) await this.adminInsert(t, r); return wait(rows); },
      async timesInbox() { return wait(D.timesInbox.filter(x => x.status === 'new'), 60); },
      async timesPic(id) { return wait(D.timesInbox.find(x => x.id === id), 200); },
      async timesInboxSet(id, patch) { return wait(Object.assign(D.timesInbox.find(x => x.id === id), patch)); },
      async timesMail() { return wait({ on: true, seen: now() }); },
      demoInbox: x => D.timesInbox.push(x),
      async shulTimes() { return wait(D.shulTimes.filter(r => r.status === 'approved').map(({ raw, unclear, ...r }) => r), 80); },
      async messages() { return wait(D.messages.slice().sort((a, b) => a.created_at < b.created_at ? 1 : -1), 80); },
      async submitRow(t, row) { const r = Object.assign({ id: uid(), owner_id: 'me', status: 'pending', created_at: now(), updated_at: now() }, row); D[TBL[t]].unshift(r); return wait(r, 300); },
      async myRows(t) { return wait(me.real ? D[TBL[t]].filter(r => r.owner_id === 'me') : [], 80); },
      async adminList(t) { return wait(D[TBL[t]].map(r => r.image_path !== undefined ? { ...r, image_url: r.image_path } : r), 80); },
      async favList() { return wait(me.real ? D.favs.slice() : [], 50); },
      async favAdd(k) { if (!D.favs.includes(k)) D.favs.push(k); return wait(true, 50); },
      async favDel(k) { D.favs = D.favs.filter(x => x !== k); return wait(true, 50); },
      async familiesByIds(ids) { const as = kindNow(); return wait(D.families.filter(f => f.status === 'approved' && ids.includes(f.id)).map(f => shortView(f, as)), 80); },
      async report(row) { D.reports.unshift(Object.assign({ id: uid(), status: 'new', created_at: now() }, row)); return wait(true, 300); },

      async adminState() { return wait({ stage: 'ready', email: 'admin@demo' }, 100); },
      async mfaEnroll() { return wait({ factorId: 'demo', qr: '', secret: 'DEMO' }); },
      async mfaVerify() { return wait(true); },
      async adminLoad() {
        return wait({
          families: D.families.slice().sort((a, b) => a.last_name.localeCompare(b.last_name, 'he')),
          businesses: D.businesses.map(b => ({ ...b, logo_url: b.logo_path })),
          orders: D.orders, log: D.log, admins: D.admins,
          ads: D.ads.map(a => ({ ...a, image_url: a.image_path })),
          hero: D.hero.map(h => ({ ...h, url: h.path }))
        }, 200);
      },
      async adminInsert(t, row) { const r = Object.assign({ id: uid(), created_at: now() }, row); if (t === 'shul_times') { r.updated_at = now(); oneTime(r); } D[TBL[t]].unshift(r); log(t + ':insert', r.name || r.last_name || ''); return wait(r); },
      async adminUpdate(t, id, patch) { const r = D[TBL[t]].find(x => x.id === id); Object.assign(r, patch); if (t === 'shul_times') { r.updated_at = now(); oneTime(r); } if (t === 'cancel_requests') r.id_number = ''; log(t + ':update', r.name || (r.last_name ? r.last_name + ', ' + r.first_name : '')); return wait(r); },
      async adminDelete(t, id, key) { D[TBL[t]] = D[TBL[t]].filter(x => x[key || 'id'] !== id); log(t + ':delete', id); return wait(true); },
      async saveSettings(data) { D.settings = data; log('settings:update', ''); return wait(true); },
      async addAdmin(email) { D.admins.push({ user_id: uid(), email: email.toLowerCase() }); log('admins:insert', email); return wait(true); },
      async famReqAdd(rows) { const add = rows.filter(r => !D.famreqs.some(x => x.ext_id === r.ext_id)); add.forEach(r => D.famreqs.unshift(Object.assign({ id: uid(), status: 'pending', created_at: now() }, JSON.parse(JSON.stringify(r))))); return wait(add.length, 300); },
      async famReqApprove(id, fam, groups) {
        const r = D.famreqs.find(x => x.id === id); if (!r || r.status !== 'pending') throw new Error('request_handled'); const d = r.data;
        if (!fam) D.families.push(Object.assign({ id: uid(), owner_id: null, status: 'approved', created_at: now() }, d, { vis: Object.assign({ addr: 'h', home: 'h', m1: 'h', m2: 'h', fax: 'h', email: 'h' }, d.vis) }));
        else { const f = D.families.find(x => x.id === fam), K = { name: ['last_name', 'first_name'], addr: ['street', 'house_num'], home: ['home'], m1: ['m1', 'm1_name'], m2: ['m2', 'm2_name'], fax: ['fax'], email: ['email'], print: ['in_print', 'print_phones'] }; groups.forEach(g => { K[g].forEach(k => { f[k] = d[k]; }); if (d.vis[g]) f.vis[g] = d.vis[g]; }); }
        Object.assign(r, { status: 'approved', data: {} }); log('family_requests:update', ''); return wait(true);
      },
      async ownerEmails() { return wait(Object.fromEntries(['businesses', 'gmachim', 'synagogues'].flatMap(t => D[t] || []).filter(r => r.owner_id).map(r => [r.id, 'demo@example.com'])), 80); },
      async familyEmails() { return wait(Object.fromEntries(D.families.filter(f => f.owner_id).map(f => [f.id, f.owner_id === 'me' ? 'demo@example.com' : f.owner_id + '@example.com'])), 80); },
      async logAction(a, t) { log(a, t); return wait(true, 50); },
      async removeMedia() {}
    };
    const oneTime = r => { if (r.status === 'approved') D.shulTimes.forEach(x => { if (x !== r && x.id !== r.id && x.status === 'approved' && x.shul_id === r.shul_id && x.kind === r.kind && x.day === r.day) x.status = 'replaced'; }); };
    const TBL = { shul_times: 'shulTimes', site_messages: 'messages', families: 'families', businesses: 'businesses', print_orders: 'orders', ads: 'ads', hero_images: 'hero', subscriptions: 'subs', admins: 'admins', gmachim: 'gmachim', synagogues: 'synagogues', important_numbers: 'numbers', reports: 'reports', family_requests: 'famreqs', shop_orders: 'shopOrders', cancel_requests: 'cancels', coupons: 'coupons' };
    return api;
  }

  /* נתונים לדוגמה בלבד */
  function demoSeed() {
    const pad = (n, l) => String(n).padStart(l, '0');
    const RAW = [
      ['כהן', 'יעקב', 'הזית', 12, '052-7612340', 'p', 'cohen.y@example.com', 'm'], ['לוי', 'משה', 'הארז', 4, '053-3189022', 'm', '', 'h'],
      ['פרידמן', 'אברהם', 'הגפן', 7, '054-8456701', 'p', 'a.fried@example.com', 'm'], ['רוזנברג', 'שמואל', 'השקד', 21, '052-7148833', 'm', '', 'h'],
      ['גולדשטיין', 'חיים', 'הדקל', 3, '04-9531277', 'm', 'g.chaim@example.com', 'm'], ['אדלר', 'יוסף', 'האלה', 15, '055-6720914', 'h', '', 'h'],
      ['ברגר', 'דוד', 'החרוב', 9, '052-7663015', 'm', 'd.berger@example.com', 'm'], ['וייס', 'אהרן', 'התאנה', 2, '053-4127790', 'm', '', 'h'],
      ['שטרן', 'מנחם', 'הברוש', 18, '058-3201146', 'p', '', 'h'], ['קליין', 'ישראל', 'הרימון', 6, '052-7690412', 'm', 'klein.i@example.com', 'm'],
      ['הורוביץ', 'נחום', 'הזית', 30, '054-8433219', 'm', '', 'h'], ['אזולאי', 'מרדכי', 'הארז', 11, '050-4128876', 'm', '', 'h'],
      ['ביטון', 'אליהו', 'הגפן', 14, '052-7124409', 'p', 'biton.e@example.com', 'p'], ['מזרחי', 'שלמה', 'השקד', 5, '053-3170528', 'm', '', 'h'],
      ['אוחיון', 'יצחק', 'הדקל', 8, '052-7615534', 'm', '', 'h'], ['פרלמן', 'בנימין', 'האלה', 22, '055-6788120', 'm', 'perlman.b@example.com', 'm'],
      ['טייטלבוים', 'זאב', 'החרוב', 1, '04-9530864', 'm', '', 'h'], ['שפירא', 'ברוך', 'התאנה', 16, '052-7149926', 'm', '', 'h'],
      ['ליבוביץ', 'גדליה', 'הברוש', 10, '053-4188631', 'h', '', 'h'], ['נוסבוים', 'צבי', 'הרימון', 13, '058-3277405', 'm', 'tzvi.n@example.com', 'm'],
      ['דהן', 'רפאל', 'הזית', 19, '050-4176623', 'm', '', 'h'], ['גרוס', 'אליעזר', 'הארז', 24, '052-7633870', 'm', '', 'h'],
      ['זילברמן', 'עזריאל', 'הגפן', 3, '054-8411092', 'm', '', 'h'], ['חדד', 'שמעון', 'השקד', 27, '052-7186654', 'p', '', 'h'],
      ['כץ', 'מאיר', 'הדקל', 17, '052-7128840', 'm', '', 'h'], ['לנדאו', 'פנחס', 'הרימון', 2, '053-4176602', 'm', '', 'h'],
      ['סגל', 'עמרם', '', null, '055-6711930', 'p', '', 'h'], ['ריינר', 'אלעזר', 'הברוש', 3, '058-3244017', 'm', '', 'h'],
      ['אברמוביץ', 'יהודה', 'הגפן', 11, '052-7101188', 'm', '', 'h'], ['בלום', 'נפתלי', 'התאנה', 8, '053-4100921', 'p', '', 'h'],
      ['גינזבורג', 'אשר', 'הרימון', 19, '052-7177342', 'm', '', 'h'], ['כהנא', 'דוב', 'האלה', 3, '054-8400712', 'm', '', 'h'],
      ['כהן', 'אפרים', 'השקד', 9, '052-7633018', 'm', '', 'h'], ['לוינסון', 'חנוך', 'הארז', 20, '058-3266014', 'm', '', 'h']
    ];
    const t0 = Date.now();
    const families = RAW.map((r, i) => {
      const isHome = r[4].startsWith('04');
      const m2 = i % 4 === 1 ? `05${[2, 3, 4, 8][i % 4]}-41${pad(10000 + i * 577 % 90000, 5)}` : '';
      const pv = r[5];
      return {
        id: 'f' + i, owner_id: i === 0 ? 'me' : null, last_name: r[0], first_name: r[1], street: r[2], house_num: r[3] == null ? '' : String(r[3]),
        home: isHome ? r[4] : (i % 3 === 0 ? '' : `04-95${pad(30 + i * 7 % 60, 2)}${pad(100 + i * 37 % 900, 3)}`),
        m1: isHome ? `052-76${pad(10000 + i * 313 % 90000, 5)}` : r[4], m1_name: r[1],
        m2, m2_name: m2 ? ['ישי', 'אלחנן', 'מנחם', 'נחמן'][i % 4] : '',
        fax: i % 9 === 2 ? `04-95${pad(40 + i, 2)}${pad(200 + i * 11, 3)}` : '', email: r[6],
        vis: { addr: pv === 'h' ? 'm' : 'p', home: pv, m1: pv, m2: pv, fax: pv, email: r[7] },
        in_print: pv !== 'h', print_phones: true, status: 'approved', created_at: new Date(t0 - i * 864e5).toISOString()
      };
    });
    [['ויסברג', 'אלחנן', 'הגפן', '17'], ['אלמליח', 'דניאל', 'השקד', '3'], ['קרמר', 'הלל', 'הרימון', '8']].forEach((p, i) => families.push({
      id: 'fp' + i, owner_id: null, last_name: p[0], first_name: p[1], street: p[2], house_num: p[3], home: '', m1: '052-71' + pad(23456 + i * 1111, 5), m1_name: p[1],
      m2: '', m2_name: '', fax: '', email: '', vis: { addr: 'p', home: 'm', m1: 'm', m2: 'm', fax: 'm', email: 'm' }, in_print: true, print_phones: true,
      status: 'pending', created_at: new Date(t0 - i * 36e5).toISOString()
    }));
    const B = [
      ['מכולת השכונה', 'food', 'מכולת · מזון', 'מוצרי מזון ומשלוחים עד הבית', 'התאנה 4', '04-9535540', 'https://example.com', true],
      ['חשמל הכרמל', 'pro', 'חשמלאי מוסמך · חשמל', 'תיקונים והתקנות, זמינות בערבים', 'הדקל 2', '052-7600112', 'https://example.com'],
      ['אינסטלציה ש. רוזן', 'pro', 'אינסטלטור', 'פתיחת סתימות, דודים, איתור נזילות', '', '053-3150098'],
      ['סת"ם מהודר', 'books', 'סופר סת"ם', 'כתיבה ובדיקת תפילין ומזוזות', 'הגפן 9', '052-7655430'],
      ['בית הספר', 'books', 'חנות ספרים', 'ספרי קודש, ספרי ילדים וכריכה', 'הזית 1', '04-9532210', 'https://example.com'],
      ['מחשבים ל. גרין', 'pc', 'טכנאי מחשבים', 'תיקון מחשבים, סינון והתקנות', '', '054-8470031'],
      ['הובלות הצפון', 'move', 'הובלות', 'דירות ומשרדים, אריזה ופירוק', '', '050-4199980'],
      ['שיעורי עזר ב. ניסים', 'edu', 'מורה פרטי', 'חשבון ואנגלית לכיתות ג-ח', 'השקד 14', '052-7188841', '', false, 'pending'],
      ['מוסך אחים יוסף', 'car', 'מוסך', 'טיפולים, חשמל רכב וטסטים', '', '052-7697712']
    ];
    const businesses = B.map((b, i) => ({
      id: 'b' + i, name: b[0], cat: b[1], role: b[2], descr: b[3], address: b[4], phone: b[5], web: b[6] || '', sponsored: !!b[7],
      plan: b[7] ? 'promoted' : 'basic', status: b[8] || 'approved', owner_id: 'o' + i, street_search: false, logo_path: '', paid_until: null, created_at: new Date(t0 - i * 864e5).toISOString()
    }));
    const AD = [['חשמל הכרמל', 'קריאת שירות ב-24 שעות, בכל רחבי רכסים', '052-7600112'], ['סת"ם מהודר', 'בדיקת תפילין ומזוזות, תור תוך יומיים', '052-7655430'],
      ['הובלות הצפון', 'דירות ומשרדים, הצעת מחיר בטלפון', '050-4199980'], ['מכולת השכונה', 'משלוחים עד הבית בכל רכסים', '04-9535540']];
    return {
      families, businesses,
      ads: AD.map((a, i) => ({ id: 'a' + i, name: a[0], line: a[1], phone: a[2], link: '', image_path: '', slots: ['A', 'B', 'C', 'D', 'side'], active: true, starts: null, ends: null })),
      hero: [],
      orders: [
        { id: 'o1', name: 'משפחת ברגר, דוד', phone: '052-7663015', address: 'החרוב 9', copies: 2, status: 'paid', created_at: new Date(t0 - 864e5).toISOString() },
        { id: 'o2', name: 'משפחת קליין, ישראל', phone: '052-7690412', address: 'הרימון 6', copies: 1, status: 'new', created_at: new Date(t0 - 3 * 864e5).toISOString() }
      ],
      subs: [], admins: [{ user_id: 'adm1', email: 'admin@demo' }],
      // מצב דמו בלבד: רשימות ריקות. לא ממציאים גמ"חים, בתי כנסת או מספרי טלפון
      gmachim: [], synagogues: [], numbers: [], reports: [], famreqs: [], favs: [], shopOrders: [], cancels: [], coupons: [], shulTimes: [], messages: [], timesInbox: [],
      log: [{ id: 'l1', at: new Date(t0 - 36e5).toISOString(), actor_email: 'admin@demo', action: 'families:update', target: 'ברגר, דוד', details: { status: 'approved' } }],
      settings: {
        adSeconds: 8, heroSeconds: 6,
        printReq: { enabled: true, price: '', payLink: '', shipMsg: 'האלפון המודפס יישלח בדואר בחודש שבט.' },
        bizPrice: '', bizPayLink: '', subPrice: '', subLink: '', contactEmail: ''
      }
    };
  }

  let impl;
  if (LIVE && window.supabase && window.supabase.createClient) impl = liveApi();
  else impl = demoApi();
  impl.friendly = friendly;
  impl.normKey = normKey;
  impl.broken = LIVE && !(window.supabase && window.supabase.createClient);
  window.AlfonAPI = impl;
})();
