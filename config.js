// הגדרות החיבור של אלפון רכסים.
// כל עוד supabaseUrl ריק, האתר עובד ב"מצב דמו" עם נתונים לדוגמה, ושום דבר לא נשמר.
// את הערכים ממלאים לפי "מדריך-הקמה.md".
// המפתחות כאן ציבוריים מטבעם ומותר שיהיו גלויים. אף פעם לא שמים כאן את המפתח הסודי (secret / service_role).
window.ALFON_CONFIG = {
  // Supabase > Project Settings > API
  supabaseUrl: 'https://ufnrfcyyqdoteyukjxsn.supabase.co',
  supabaseKey: 'sb_publishable_gxGHoH5WEEmiJi_OiVVS8Q_z7RGLGe8', // המפתח הציבורי: publishable או anon

  // Cloudflare Turnstile > Site Key. ריק = בלי בדיקת "אני לא רובוט" אמיתית (רק בזמן בדיקות)
  turnstileSiteKey: '0x4AAAAAAGpKo2-oM4TGcwq6',

  // להציג כפתור "המשך עם חשבון גוגל"? רק אחרי שהפעלתם את Google ב-Supabase
  googleLogin: false,

  // גרסת מדיניות הפרטיות שהמשפחות מאשרות. משנים כשמעדכנים את הנוסח.
  policyVersion: '2026-12'
};
