/* אלפון רכסים: נגישות. דילוג לתוכן, מקלדת בחלונות קופצים, והצהרת נגישות (ת"י 5568, רמה AA) */
(() => {
  /* ---------- דילוג לתוכן ---------- */
  // הקישור עצמו נמצא בראש index.html. לא משנים את הכתובת, כדי לא להחליף עמוד.
  document.addEventListener('click', e => {
    const s = e.target.closest('a.skip'); if (!s) return;
    e.preventDefault(); e.stopPropagation();
    const m = document.getElementById('app'); if (m) { m.focus(); m.scrollIntoView(); }
  }, true);

  /* ---------- חלונות קופצים: המקלדת נשארת בתוך החלון, ובסגירה חוזרת לכפתור שפתח ---------- */
  const root = document.getElementById('sheet-root');
  if (root) {
    let lastOut = null, opener = null, openHash = '';
    document.addEventListener('focusin', e => { if (!root.contains(e.target)) lastOut = e.target; });
    document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button,a[href],input,select,[tabindex]'); if (b && !root.contains(b)) lastOut = b; }, true);
    // הכפתור שנלחץ אחרון קובע לאן חוזרים, גם אם הרשימה נבנתה מחדש לפני שהחלון נפתח
    let lastClick = null, lastClickAt = 0;
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button,a[href]'); if (b && !root.contains(b)) { lastClick = b; lastClickAt = Date.now(); } }, true);
    new MutationObserver(() => {
      const dlg = root.querySelector('[role="dialog"]');
      if (dlg) { if (!opener) { opener = (lastClick && Date.now() - lastClickAt < 3000) ? lastClick : lastOut; openHash = location.hash; } if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1'); return; }
      if (opener) {
        const o = opener; opener = null;
        // אם הרשימה נבנתה מחדש בזמן שהחלון היה פתוח, מחפשים את אותו כפתור לפי השם שלו
        const lab = o.getAttribute && o.getAttribute('aria-label');
        const back = () => {
          if (root.querySelector('[role="dialog"]') || location.hash !== openHash) return;
          const a = document.activeElement; if (a && a !== document.body && a.isConnected && a !== document.getElementById('app') && !a.matches('.menu-btn,.filter-btn')) return;
          let t = o.isConnected ? o : (o.id && document.getElementById(o.id)) || (lab && document.querySelector(`[aria-label="${CSS.escape(lab)}"]`));
          if (t && t.isConnected && t.getClientRects().length) t.focus();
        };
        [60, 300, 800].forEach(ms => setTimeout(back, ms));
      }
    }).observe(root, { childList: true });
    const FOC = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,[tabindex]:not([tabindex="-1"])';
    document.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const dlg = root.querySelector('[role="dialog"]'); if (!dlg) return;
      const f = [...dlg.querySelectorAll(FOC)].filter(el => el.getClientRects().length);
      if (!f.length) { e.preventDefault(); dlg.focus(); return; }
      const first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (!dlg.contains(cur)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && (cur === first || cur === dlg)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- הצהרת נגישות ---------- */
  const A = () => (S.settings && S.settings.a11y) || {};
  function contact() {
    const a = A(), mail = a.email || (S.settings && S.settings.contactEmail) || '';
    const rows = [
      a.name ? `<li>רכז הנגישות: ${esc(a.name)}</li>` : '',
      a.phone ? `<li>טלפון: <a href="tel:${esc(String(a.phone).replace(/[^\d+]/g, ''))}"><bdi>${esc(a.phone)}</bdi></a></li>` : '',
      mail ? `<li>מייל: <a href="mailto:${esc(mail)}"><bdi>${esc(mail)}</bdi></a></li>` : ''
    ].join('');
    return rows ? `<ul>${rows}</ul>` : '<p>פרטי הפנייה לרכז הנגישות יפורסמו כאן בקרוב.</p>';
  }
  function vAccessibility() {
    const a = A(), date = a.date || '20 בדצמבר 2026';
    return `<div class="wrap page" style="max-width:760px"><div class="page-head"><h1>הצהרת נגישות</h1></div><div class="card policy">
      <p>אנחנו רוצים שכל תושבי רכסים יוכלו להשתמש באלפון בקלות, כולל אנשים עם מוגבלות. האתר הונגש לפי תקן ישראלי 5568, המבוסס על הנחיות WCAG 2.0, ברמה AA.</p>
      <b>מה הונגש באתר</b><ul>
        <li>האתר בנוי מימין לשמאל, עם כותרות מסודרות ואזורים מסומנים, כך שקורא מסך מבין את מבנה העמוד.</li>
        <li>אפשר לעבור על כל האתר עם המקלדת בלבד. החלק שעליו עומדים מסומן במסגרת בולטת.</li>
        <li>קישור "דילוג לתוכן" בראש כל עמוד.</li>
        <li>בחלונות קופצים, כמו התפריט, הסינון והטפסים, המקלדת נשארת בתוך החלון. מקש Escape סוגר אותו, והמיקום חוזר לכפתור שפתח אותו.</li>
        <li>לכל שדה בטפסים יש תווית, והודעות שגיאה מוקראות ומקושרות לשדה.</li>
        <li>לתמונות ולאייקונים יש תיאור חלופי, או שהם מסומנים כקישוט.</li>
        <li>ניגודיות הצבעים בטקסט עומדת ביחס 4.5:1 לפחות.</li>
        <li>אפשר להגדיל את התצוגה עד 200% בלי לאבד תוכן, והאתר מותאם לטלפון ולמסך צר בלי גלילה לצדדים.</li>
        <li>לכל עמוד יש כותרת משלו, שמופיעה גם בלשונית הדפדפן.</li>
        <li>פרסומות מסומנות כפרסומת, עם שם המפרסם.</li>
        <li>אפשר לעצור את החלפת התמונות בראש העמוד, ומי שהגדיר במכשיר "הפחתת תנועה" יקבל אתר בלי אנימציות.</li>
      </ul>
      <b>מגבלות ידועות</b><ul>
        <li>בדיקת "אני לא רובוט" מגיעה משירות חיצוני (Cloudflare). הנגישות שלה באחריות השירות.</li>
        <li>תמונות ומודעות שמעלים עסקים ומנהלי האלפון לא תמיד כוללות תיאור מלא.</li>
        <li>האלפון המודפס אינו חלק מהאתר, ואינו מונגש לקורא מסך.</li>
      </ul>
      <b>איך נבדק האתר</b>
      <p>האתר נבדק בכלי בדיקה אוטומטי לנגישות ובמעבר עם מקלדת בלבד, בדפדפן כרום, במחשב וברוחב של טלפון. ההצהרה מתייחסת לאתר בלבד.</p>
      <b>נתקלתם בבעיה?</b>
      <p>אם משהו באתר לא נגיש לכם, נשמח לשמוע ולתקן. כדאי לציין באיזה עמוד הייתם, מה ניסיתם לעשות, ובאיזה דפדפן או תוכנה השתמשתם.</p>
      ${contact()}
      <p class="small muted" style="margin:8px 0 0">ההצהרה עודכנה ב-${esc(date)}.</p>
    </div></div>`;
  }
  VIEWS.accessibility = vAccessibility; NAVKEY.accessibility = '';

  // קישור להצהרה ולמדיניות הפרטיות נמצא בתחתית כל עמוד (ב-render שב-app.js)

  // פרטי רכז הנגישות בהגדרות הניהול
  function a11yCard(sf) {
    const a = (sf && sf.a11y) || {};
    return `<section class="card" style="display:grid;gap:14px"><h2 style="margin:0">הצהרת נגישות</h2>
      <p class="muted" style="margin:0">הפרטים יופיעו בהצהרת הנגישות, כדי שמי שנתקל בבעיה יוכל לפנות.</p>
      <div class="two"><div class="f"><label for="sf-an">שם רכז הנגישות</label><input id="sf-an" data-sf="a11y.name" value="${esc(a.name || '')}"></div>
      <div class="f"><label for="sf-ap">טלפון</label><input id="sf-ap" data-sf="a11y.phone" type="tel" dir="ltr" value="${esc(a.phone || '')}"></div></div>
      <div class="two"><div class="f"><label for="sf-ae">מייל</label><input id="sf-ae" data-sf="a11y.email" type="email" dir="ltr" value="${esc(a.email || '')}"></div>
      <div class="f"><label for="sf-ad">תאריך עדכון ההצהרה</label><input id="sf-ad" data-sf="a11y.date" value="${esc(a.date || '')}" placeholder="20 בדצמבר 2026"></div></div>
      <div><button type="button" class="btn primary" data-act="save-settings">שמירה</button></div></section>`;
  }
  if (window.ADM_X) { const old = window.ADM_X.settingsCard; window.ADM_X.settingsCard = sf => old(sf) + a11yCard(sf); }

  if (location.hash === '#accessibility') render(true);
})();
