
/* My Magic World — Deterministic Math & Adaptive Mastery Engine (v1.0)
 * Strictly separates deterministic math, validation, mastery, spaced repetition,
 * and idempotent rewards from any AI free-text explanation layer.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.IceMathEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA_VERSION = 2;
  const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30];

  const DEFAULT_SETTINGS = {
    masteryMinIndependent: 8,
    masteryMinAccuracy: 0.9,
    masteryMinTypes: 3,
    masteryMinSessions: 2,
    requireReducedFractionsDefault: false,
    examLength: 20,
    reduceMotion: false,
    soundMuted: false,
    taughtInClass: {}, // skillId -> boolean (parent override)
  };

  // ---------- Exact integer & rational helpers ----------
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const gcd = (a, b) => {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
  const reduceFrac = (n, d) => {
    if (d === 0) throw new Error('DIVISION_BY_ZERO');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  };
  const fmtFrac = (n, d) => {
    const r = reduceFrac(n, d);
    return r.d === 1 ? String(r.n) : `${r.n}/${r.d}`;
  };
  const fmtDec = (intVal, scale) => {
    const neg = intVal < 0;
    const abs = Math.abs(intVal);
    const whole = Math.floor(abs / scale);
    const rem = abs % scale;
    const digits = String(scale).length - 1;
    const fracStr = String(rem).padStart(digits, '0').replace(/0+$/, '');
    const out = fracStr ? `${whole}.${fracStr}` : String(whole);
    return neg ? `-${out}` : out;
  };
  const parseExactDecimal = (s) => {
    const m = String(s).trim().replace(',', '.').match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!m) return null;
    const sign = m[1] === '-' ? -1 : 1;
    const whole = BigInt(m[2]);
    const frac = m[3] || '';
    const scale = 10n ** BigInt(frac.length);
    const num = sign * Number(whole * scale + BigInt(frac || '0'));
    return reduceFrac(num, Number(scale));
  };
  const parseFractionInput = (raw) => {
    const s = String(raw || '').trim().replace(/,/g, '.');
    if (!s) return null;
    // Mixed number: e.g. "1 1/2"
    let m = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const w = Number(m[1]), n = Number(m[2]), d = Number(m[3]);
      if (d <= 0) return null;
      const sign = w < 0 ? -1 : 1;
      return { rawNum: w * d + sign * n, rawDen: d, ...reduceFrac(w * d + sign * n, d), isMixed: true };
    }
    // Simple fraction: e.g. "6/8"
    m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const n = Number(m[1]), d = Number(m[2]);
      if (d <= 0) return null;
      return { rawNum: n, rawDen: d, ...reduceFrac(n, d), isMixed: false };
    }
    // Decimal or integer
    const dec = parseExactDecimal(s);
    if (dec) return { rawNum: dec.n, rawDen: dec.d, ...dec, isMixed: false };
    return null;
  };

  // ---------- 11 Curriculum Domains (Sections 7.1–7.11) ----------
  const DOMAINS = [
    { id: 'natural', title: 'מספרים טבעיים ופעולות', section: '7.1' },
    { id: 'number_theory', title: 'תורת המספרים', section: '7.2' },
    { id: 'fractions', title: 'שברים פשוטים', section: '7.3' },
    { id: 'mixed', title: 'מספרים מעורבים ושברים מדומים', section: '7.4' },
    { id: 'decimals', title: 'מספרים עשרוניים', section: '7.5' },
    { id: 'percents', title: 'אחוזים', section: '7.6' },
    { id: 'geometry', title: 'גיאומטריה', section: '7.7' },
    { id: 'measures', title: 'מידות', section: '7.8' },
    { id: 'word', title: 'בעיות מילוליות וריכוז', section: '7.9' },
    { id: 'gifted', title: 'הרחבת מחוננים', section: '7.10' },
    { id: 'grade6', title: 'מעבר לכיתה ו׳', section: '7.11' },
  ];

  // ---------- Skill Graph (28 skills across all 11 domains) ----------
  const SKILLS = [
    // 7.1 Natural numbers
    { id: 'nat_place_value', domain: 'natural', title: 'ערך המקום ומספרים גדולים', tier: 'core', prereqs: [], intro: 'כל ספרה מקבלת את הערך שלה לפי המיקום שלה: יחידות, עשרות, מאות, אלפים.' },
    { id: 'nat_mul', domain: 'natural', title: 'כפל חד־ודו־ספרתי', tier: 'core', prereqs: ['nat_place_value'], intro: 'אפשר לפרק מספר לעשרות ויחידות, להכפיל כל חלק בנפרד ולחבר.' },
    { id: 'nat_long_div', domain: 'natural', title: 'חילוק ארוך ושארית', tier: 'core', prereqs: ['nat_mul'], intro: 'בחילוק מחלקים לקבוצות שוות. השארית היא מה שנשאר והיא תמיד קטנה מהמחלק.' },
    { id: 'nat_order', domain: 'natural', title: 'סדר פעולות וסוגריים', tier: 'core', prereqs: ['nat_mul'], intro: 'קודם סוגריים, אחר כך כפל וחילוק (משמאל לימין), ורק בסוף חיבור וחיסור.' },
    { id: 'nat_missing', domain: 'natural', title: 'מספר חסר ופעולות הפוכות', tier: 'core', prereqs: ['nat_order'], intro: 'כדי למצוא מספר חסר משתמשים בפעולה ההפוכה.' },
    // 7.2 Number theory
    { id: 'nt_primes', domain: 'number_theory', title: 'ראשוני, פריק וסימני התחלקות', tier: 'core', prereqs: ['nat_mul'], intro: 'מספר ראשוני מתחלק רק ב־1 ובעצמו (מעל 1). סימני התחלקות עוזרים לבדוק מהר.' },
    { id: 'nt_factors', domain: 'number_theory', title: 'כפולות, מחלקים, GCD ו־LCM', tier: 'core', prereqs: ['nt_primes'], intro: 'GCD הוא המחלק המשותף הגדול ביותר; LCM הוא הכפולה המשותפת הקטנה ביותר.' },
    { id: 'nt_patterns', domain: 'number_theory', title: 'סדרות וחוקיות', tier: 'gifted', prereqs: ['nat_mul'], intro: 'מחפשים מה משתנה בין שני איברים סמוכים ובודקים אם הכלל עובד על כל הסדרה.' },
    // 7.3 Fractions
    { id: 'frac_meaning', domain: 'fractions', title: 'משמעות שבר וחלק משלם', tier: 'core', prereqs: ['nat_long_div'], intro: 'המכנה אומר לכמה חלקים שווים חילקנו את השלם; המונה אומר כמה חלקים לקחנו.' },
    { id: 'frac_equiv', domain: 'fractions', title: 'שברים שקולים, הרחבה וצמצום', tier: 'core', prereqs: ['frac_meaning'], intro: 'כפל או חילוק של המונה והמכנה באותו מספר נותן שבר שווה באותו גודל.' },
    { id: 'frac_compare', domain: 'fractions', title: 'השוואת שברים וציר מספרים', tier: 'core', prereqs: ['frac_equiv'], intro: 'כדי להשוות שברים במכנים שונים, מביאים אותם למכנה משותף או נעזרים בחצי.' },
    { id: 'frac_add_sub', domain: 'fractions', title: 'חיבור וחיסור שברים', tier: 'core', prereqs: ['frac_equiv'], intro: 'מחברים ומחסרים רק חלקים מאותו גודל — כלומר עם אותו מכנה.' },
    { id: 'frac_of_qty', domain: 'fractions', title: 'שבר מכמות', tier: 'core', prereqs: ['frac_meaning', 'nat_long_div'], intro: 'קודם מחלקים את הכמות במכנה (גודל חלק אחד), ואז מכפילים במונה.' },
    // 7.4 Mixed numbers
    { id: 'mixed_convert', domain: 'mixed', title: 'שבר מדומה ↔ מספר מעורב', tier: 'core', prereqs: ['frac_meaning'], intro: 'בכל שלם יש מכנה חלקים. מחלקים מונה במכנה כדי למצוא כמה שלמים וכמה נשאר.' },
    { id: 'mixed_add_sub', domain: 'mixed', title: 'חיבור וחיסור מספרים מעורבים', tier: 'core', prereqs: ['mixed_convert', 'frac_add_sub'], intro: 'מחברים שלמים לחוד ושברים לחוד; אם יש יותר משלם אחד בשברים, מעבירים לשלמים.' },
    // 7.5 Decimals (explicitly teaches tenths -> hundredths / 0.15!)
    { id: 'dec_tenths', domain: 'decimals', title: 'עשיריות וערך המקום (0.1)', tier: 'core', prereqs: ['frac_meaning'], intro: '0.1 היא עשירית אחת — כלומר 1 חלקי 10. הנקודה מפרידה בין השלמים לחלקים.' },
    { id: 'dec_hundredths', domain: 'decimals', title: 'מאיות ברשת 100 (0.01 ו־0.15)', tier: 'core', prereqs: ['dec_tenths'], intro: '0.01 היא מאית אחת (משבצת אחת מתוך 100). לכן 0.15 הן 15 מאיות — עשירית אחת ועוד 5 מאיות.' },
    { id: 'dec_add_sub', domain: 'decimals', title: 'חיבור וחיסור עשרוניים (יישור נקודות)', tier: 'core', prereqs: ['dec_hundredths'], intro: 'מיישרים את הנקודות זו מתחת לזו: עשיריות מתחת לעשיריות, מאיות מתחת למאיות.' },
    // 7.6 Percents (NO decimals required first!)
    { id: 'pct_grid', domain: 'percents', title: 'אחוז ברשת 100 (25%, 50%, 75%)', tier: 'core', prereqs: ['frac_meaning'], intro: 'אחוז פירושו "מתוך מאה" — בלי עשרוניים! 50% הם חצי, 25% הם רבע, 75% הם שלושה רבעים.' },
    { id: 'pct_decompose', domain: 'percents', title: 'פירוק אחוזים מכמות (10%, 5%, 15%)', tier: 'core', prereqs: ['pct_grid', 'nat_long_div'], intro: 'כדי למצוא 15% מ־200: מוצאים 10% (חלקי 10 = 20), 5% הם חצי מזה (10), ומחברים ל־30.' },
    { id: 'pct_decimal', domain: 'percents', title: 'קשר אחוז ↔ שבר ↔ עשרוני', tier: 'core', prereqs: ['pct_grid', 'dec_hundredths'], intro: 'רק אחרי שמכירים מאיות: 15% = 15/100 = 0.15.' },
    // 7.7 Geometry
    { id: 'geo_angles', domain: 'geometry', title: 'זוויות, מצולעים ומרובעים', tier: 'core', prereqs: [], intro: 'זווית ישרה היא 90°, חדה קטנה מ־90°, קהה בין 90° ל־180°, ושטוחה היא 180°.' },
    { id: 'geo_area_perim', domain: 'geometry', title: 'שטח והיקף (משבצות וגבול)', tier: 'core', prereqs: ['nat_mul'], intro: 'שטח מודד כמה משבצות מכסות את הצורה (סמ״ר); היקף מודד את אורך המסגרת (ס״מ).' },
    // 7.8 Measures
    { id: 'meas_convert', domain: 'measures', title: 'המרות אורך, משקל, זמן וכסף', tier: 'core', prereqs: ['nat_mul'], intro: 'במטר יש 100 ס״מ, בק״מ יש 1,000 מטר, בק״ג יש 1,000 גרם, ובשעה יש 60 דקות.' },
    // 7.9 Word problems
    { id: 'word_multi', domain: 'word', title: 'בעיות מילוליות רב־שלביות', tier: 'core', prereqs: ['nat_order', 'frac_of_qty'], intro: 'קוראים לאט ומסמנים: (1) מה נתון? (2) מה מחפשים? (3) איזו פעולה עושים קודם?' },
    // 7.10 Gifted extensions
    { id: 'gift_reverse', domain: 'gifted', title: 'חשיבה הפוכה וזיהוי שגיאה', tier: 'gifted', prereqs: ['nat_missing'], intro: 'כשנותנים תוצאה סופית ומבקשים התחלה — הולכים מהסוף להתחלה בפעולות הפוכות.' },
    // 7.11 Grade 6 bridge
    { id: 'g6_frac_mul', domain: 'grade6', title: 'כפל וחילוק שברים (כיתה ו׳)', tier: 'grade6', prereqs: ['frac_add_sub', 'frac_equiv'], intro: 'בכפל שברים מכפילים מונה במונה ומכנה במכנה — ואפשר לצמצם לפני.' },
    { id: 'g6_ratio', domain: 'grade6', title: 'יחס, פרופורציה ונפח (כיתה ו׳)', tier: 'grade6', prereqs: ['frac_equiv', 'geo_area_perim'], intro: 'יחס מתאר השוואה בין שתי כמויות; נפח של תיבה הוא אורך × רוחב × גובה.' },
  ];

  const SKILL_MAP = Object.fromEntries(SKILLS.map(s => [s.id, s]));

  // ---------- Deterministic Question Generators ----------
  let qCounter = 0;
  function mkQ(fields) {
    qCounter++;
    return {
      id: `${fields.skillId}_${Date.now().toString(36)}_${qCounter}`,
      generatorVersion: '1.0',
      requireReduced: false,
      units: '',
      type: 'numeric',
      ...fields,
    };
  }

  function generateQuestion(skillId, difficulty = 1, opts = {}) {
    const skill = SKILL_MAP[skillId] || SKILLS[0];
    const d = Math.max(0, Math.min(2, difficulty));
    const requireReduced = !!opts.requireReduced;

    switch (skill.id) {
      case 'nat_place_value': {
        const thousands = rnd(1, 9);
        const hundreds = rnd(0, 9);
        const tens = rnd(0, 9);
        const ones = rnd(0, 9);
        const num = thousands * 1000 + hundreds * 100 + tens * 10 + ones;
        const places = [
          { name: 'האלפים', val: thousands * 1000 },
          { name: 'המאות', val: hundreds * 100 },
          { name: 'העשרות', val: tens * 10 },
          { name: 'היחידות', val: ones },
        ];
        const pick = places[rnd(0, d === 0 ? 2 : 3)];
        const digit = Math.floor(pick.val / (pick.name === 'האלפים' ? 1000 : pick.name === 'המאות' ? 100 : pick.name === 'העשרות' ? 10 : 1));
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `מה הערך של הספרה ${digit} במקום ${pick.name} במספר ${num}?`,
          mathExpr: String(num),
          exactAnswer: String(pick.val),
          hints: ['מצאי איפה עומדת הספרה במספר.', `הספרה נמצאת במקום ${pick.name}.`, `הכפילי את ${digit} בערך המקום.`],
          workedSolution: [`המספר הוא ${num}.`, `הספרה ${digit} נמצאת במקום ${pick.name}.`, `לכן הערך שלה הוא ${pick.val}.`],
          visualModel: { type: 'place_value', num },
        });
      }
      case 'nat_mul': {
        const a = d === 0 ? rnd(11, 19) : d === 1 ? rnd(12, 34) : rnd(14, 48);
        const b = d === 0 ? rnd(3, 8) : d === 1 ? rnd(4, 9) : rnd(11, 19);
        const tens = Math.floor(a / 10) * 10, ones = a % 10;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: 'פתרי את תרגיל הכפל:',
          mathExpr: `${a} × ${b} = ?`,
          exactAnswer: String(a * b),
          hints: [`פרקי את ${a} ל־${tens} + ${ones}.`, `כמה זה ${tens} × ${b} וכמה זה ${ones} × ${b}?`, `חברי את ${tens * b} + ${ones * b}.`],
          workedSolution: [`${a} = ${tens} + ${ones}`, `${tens} × ${b} = ${tens * b}`, `${ones} × ${b} = ${ones * b}`, `${tens * b} + ${ones * b} = ${a * b}`],
          visualModel: { type: 'vertical_mul', a, b },
        });
      }
      case 'nat_long_div': {
        const b = d === 0 ? rnd(2, 6) : d === 1 ? rnd(4, 9) : rnd(11, 16);
        const qVal = rnd(3, d === 2 ? 12 : 9);
        const r = rnd(0, b - 1);
        const a = b * qVal + r;
        const ans = r === 0 ? String(qVal) : `${qVal} R ${r}`;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'remainder',
          prompt: r === 0 ? 'חלקי:' : 'חלקי (כתבי מנה ושארית, למשל 4 R 2):',
          mathExpr: `${a} ÷ ${b} = ?`,
          exactAnswer: ans,
          hints: [`מצאי את הכפולה הגדולה ביותר של ${b} שאינה עוברת את ${a}.`, `${b} × ${qVal} = ${b * qVal}. כמה נשאר עד ${a}?`, r ? `המנה היא ${qVal} והשארית היא ${r}.` : `אין שארית, המנה היא ${qVal}.`],
          workedSolution: [`${b} × ${qVal} = ${b * qVal}`, `${a} - ${b * qVal} = ${r}`, r ? `לכן התשובה היא ${qVal} שארית ${r}.` : `לכן התשובה היא ${qVal}.`],
          visualModel: { type: 'groups', total: a, groupSize: b, quotient: qVal, remainder: r },
        });
      }
      case 'nat_order': {
        const a = rnd(2, 9), b = rnd(2, 8), c = rnd(2, 6);
        const withParens = d >= 1 && rnd(0, 1) === 1;
        const expr = withParens ? `(${a} + ${b}) × ${c}` : `${a} + ${b} × ${c}`;
        const ans = withParens ? (a + b) * c : a + b * c;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: 'פתרי לפי סדר פעולות חשבון:',
          mathExpr: `${expr} = ?`,
          exactAnswer: String(ans),
          hints: [withParens ? 'קודם פותרים את מה שבתוך הסוגריים.' : 'אין סוגריים — איזו פעולה קודמת: חיבור או כפל?', withParens ? `${a} + ${b} = ${a + b}` : `${b} × ${c} = ${b * c}`],
          workedSolution: withParens ? [`קודם סוגריים: ${a} + ${b} = ${a + b}`, `אחר כך כפל: ${a + b} × ${c} = ${ans}`] : [`קודם כפל: ${b} × ${c} = ${b * c}`, `אחר כך חיבור: ${a} + ${b * c} = ${ans}`],
          visualModel: { type: 'steps', steps: withParens ? [`(${a} + ${b}) × ${c}`, `${a + b} × ${c}`, String(ans)] : [`${a} + (${b} × ${c})`, `${a} + ${b * c}`, String(ans)] },
        });
      }
      case 'nat_missing': {
        const x = rnd(4, 15), m = rnd(2, 7), add = rnd(2, 12);
        const res = d === 0 ? x + add : x * m + (d === 2 ? add : 0);
        const expr = d === 0 ? `□ + ${add} = ${res}` : d === 1 ? `□ × ${m} = ${res}` : `□ × ${m} + ${add} = ${res}`;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'missing',
          prompt: 'איזה מספר מסתתר במקום הריבוע?',
          mathExpr: expr,
          exactAnswer: String(x),
          hints: ['השתמשי בפעולה ההפוכה.', d === 0 ? `חסרי ${add} מ־${res}.` : d === 1 ? `חלקי את ${res} ב־${m}.` : `קודם חסרי ${add} מ־${res}, ואז חלקי ב־${m}.`],
          workedSolution: d === 0 ? [`${res} - ${add} = ${x}`] : d === 1 ? [`${res} ÷ ${m} = ${x}`] : [`${res} - ${add} = ${res - add}`, `${res - add} ÷ ${m} = ${x}`],
          visualModel: { type: 'steps', steps: [expr, `□ = ${x}`] },
        });
      }
      case 'nt_primes': {
        const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
        const comps = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27];
        const isPrime = rnd(0, 1) === 1;
        const n = isPrime ? primes[rnd(0, primes.length - 1)] : comps[rnd(0, comps.length - 1)];
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'choice_text',
          prompt: `האם המספר ${n} הוא ראשוני או פריק? (כתבי: ראשוני / פריק)`,
          mathExpr: String(n),
          exactAnswer: isPrime ? 'ראשוני' : 'פריק',
          hints: ['בדקי אם יש מספר בין 2 לחצי מהמספר שמחלק אותו ללא שארית.', isPrime ? `נסי לחלק ב־2, 3, 5 — האם יש שארית?` : `${n} מתחלק בעוד מספר מלבד 1 ו־${n}.`],
          workedSolution: [isPrime ? `ל־${n} יש רק שני מחלקים: 1 ו־${n}, לכן הוא ראשוני.` : `ל־${n} יש יותר משני מחלקים, לכן הוא פריק.`],
        });
      }
      case 'nt_factors': {
        const a = [6, 8, 10, 12, 15, 18, 20, 24][rnd(0, 7)];
        const b = [4, 6, 8, 9, 12, 16, 18][rnd(0, 6)];
        const useLcm = d >= 1 && rnd(0, 1) === 1;
        const ans = useLcm ? lcm(a, b) : gcd(a, b);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: useLcm ? `מהי הכפולה המשותפת הקטנה ביותר (LCM) של ${a} ו־${b}?` : `מהו המחלק המשותף הגדול ביותר (GCD) של ${a} ו־${b}?`,
          mathExpr: `${useLcm ? 'LCM' : 'GCD'}(${a}, ${b})`,
          exactAnswer: String(ans),
          hints: [useLcm ? `רשמי את הכפולות הראשונות של ${a} ושל ${b}.` : `רשמי את המחלקים של ${a} ושל ${b}.`, useLcm ? 'מצאי את המספר הקטן ביותר שמופיע בשתי הרשימות.' : 'מצאי את המספר הגדול ביותר שמופיע בשתי הרשימות.'],
          workedSolution: [`${useLcm ? 'LCM' : 'GCD'}(${a}, ${b}) = ${ans}.`],
        });
      }
      case 'nt_patterns': {
        const start = rnd(2, 12), step = rnd(2, 9);
        const seq = d === 2 ? [start, start + step, start + step * 3, start + step * 6] : [start, start + step, start + 2 * step, start + 3 * step];
        const ans = d === 2 ? start + step * 10 : start + 4 * step;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: 'מצאי את המספר הבא בסדרה:',
          mathExpr: `${seq.join(', ')}, ?`,
          exactAnswer: String(ans),
          hints: ['בדקי את ההפרש בין כל שני איברים סמוכים.', d === 2 ? 'ההפרש גדל בכל צעד!' : `בכל צעד מוסיפים ${step}.`],
          workedSolution: [d === 2 ? `ההפרשים עולים בקצב קבוע, והאיבר הבא הוא ${ans}.` : `בכל צעד מוסיפים ${step}, ולכן ${seq[3]} + ${step} = ${ans}.`],
        });
      }
      case 'frac_meaning': {
        const den = [2, 3, 4, 5, 6, 8][rnd(0, 5)];
        const num = rnd(1, den - 1);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: `איזה שבר צבוע בפס? (כתבי למשל ${num}/${den})`,
          mathExpr: `? / ${den}`,
          exactAnswer: `${num}/${den}`,
          hints: [`ספרי לכמה חלקים שווים הפס מחולק — זה המכנה.`, `ספרי כמה חלקים צבועים — זה המונה.`],
          workedSolution: [`יש ${den} חלקים שווים ומתוכם ${num} צבועים.`, `לכן השבר הוא ${num}/${den}.`],
          visualModel: { type: 'fraction_bar', bars: [{ num, den, label: 'שלם' }] },
        });
      }
      case 'frac_equiv': {
        const baseD = [2, 3, 4, 5][rnd(0, 3)];
        const baseN = rnd(1, baseD - 1);
        const factor = rnd(2, d === 0 ? 3 : 4);
        const targetD = baseD * factor;
        const targetN = baseN * factor;
        if (d === 2 && requireReduced) {
          return mkQ({
            skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
            requireReduced: true,
            prompt: `צמצמי את השבר ${targetN}/${targetD} לצורה המצומצמת ביותר:`,
            mathExpr: `${targetN}/${targetD} = ?`,
            exactAnswer: fmtFrac(targetN, targetD),
            hints: [`באיזה מספר מתחלקים גם ${targetN} וגם ${targetD}?`, `חלקי מונה ומכנה ב־${gcd(targetN, targetD)}.`],
            workedSolution: [`מחלקים מונה ומכנה ב־${gcd(targetN, targetD)} ומקבלים ${fmtFrac(targetN, targetD)}.`],
            visualModel: { type: 'fraction_bar', bars: [{ num: targetN, den: targetD, label: 'לפני' }, { num: baseN, den: baseD, label: 'אחרי' }] },
          });
        }
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: `השלימי שבר שקול ל־${baseN}/${baseD} עם מכנה ${targetD}:`,
          mathExpr: `${baseN}/${baseD} = ?/${targetD}`,
          exactAnswer: String(targetN),
          hints: [`פי כמה גדל המכנה מ־${baseD} ל־${targetD}?`, `הכפילי גם את המונה ב־${factor}.`],
          workedSolution: [`${baseD} × ${factor} = ${targetD}`, `${baseN} × ${factor} = ${targetN}`],
          visualModel: { type: 'fraction_bar', bars: [{ num: baseN, den: baseD, label: `${baseN}/${baseD}` }, { num: targetN, den: targetD, label: `?/${targetD}` }] },
        });
      }
      case 'frac_compare': {
        const pairs = [[1, 2, 1, 3], [2, 3, 3, 4], [1, 2, 3, 8], [3, 5, 1, 2], [2, 5, 1, 2]];
        const [n1, d1, n2, d2] = pairs[rnd(0, pairs.length - 1)];
        const left = n1 * d2, right = n2 * d1;
        const sym = left > right ? '>' : left < right ? '<' : '=';
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'compare',
          prompt: `השלימי את הסימן (<, >, =) בין השברים:`,
          mathExpr: `${n1}/${d1}  ?  ${n2}/${d2}`,
          exactAnswer: sym,
          hints: ['הביאי את שני השברים למכנה משותף או השווי את שניהם לחצי.', `במכנה משותף ${lcm(d1, d2)} משווים בין המונים.`],
          workedSolution: [`מכנה משותף: ${lcm(d1, d2)}.`, `${n1}/${d1} = ${n1 * (lcm(d1, d2) / d1)}/${lcm(d1, d2)}`, `${n2}/${d2} = ${n2 * (lcm(d1, d2) / d2)}/${lcm(d1, d2)}`, `לכן הסימן הוא ${sym}.`],
          visualModel: { type: 'fraction_bar', bars: [{ num: n1, den: d1, label: `${n1}/${d1}` }, { num: n2, den: d2, label: `${n2}/${d2}` }] },
        });
      }
      case 'frac_add_sub': {
        // Explicit lesson example from Section 4.2 when difficulty===0 and first try
        const presets = d === 0
          ? [[1, 4, 2, 4], [1, 2, 1, 4], [1, 2, 1, 8], [1, 3, 1, 6]]
          : [[1, 2, 1, 3], [2, 3, 1, 6], [3, 4, 1, 8], [1, 3, 1, 4]];
        const [n1, d1, n2, d2] = presets[rnd(0, presets.length - 1)];
        const cd = lcm(d1, d2);
        const m1 = cd / d1, m2 = cd / d2;
        const sumN = n1 * m1 + n2 * m2;
        const ans = reduceFrac(sumN, cd);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          requireReduced,
          prompt: `חברי את השברים:`,
          mathExpr: `${n1}/${d1} + ${n2}/${d2} = ?`,
          exactAnswer: fmtFrac(ans.n, ans.d),
          hints: [d1 === d2 ? 'המכנים זהים — מחברים רק את המונים.' : `הפכי את שני השברים למכנה משותף ${cd}.`, `${n1}/${d1} = ${n1 * m1}/${cd}, וגם ${n2}/${d2} = ${n2 * m2}/${cd}.`, `חברי: ${n1 * m1} + ${n2 * m2} חלקים מתוך ${cd}.`],
          workedSolution: [`מכנה משותף: ${cd}.`, `${n1}/${d1} = ${n1 * m1}/${cd}`, `${n2}/${d2} = ${n2 * m2}/${cd}`, `${n1 * m1}/${cd} + ${n2 * m2}/${cd} = ${sumN}/${cd}${fmtFrac(ans.n, ans.d) !== `${sumN}/${cd}` ? ' = ' + fmtFrac(ans.n, ans.d) : ''}`],
          visualModel: { type: 'fraction_bar', bars: [{ num: n1, den: d1, label: `${n1}/${d1}` }, { num: n2, den: d2, label: `${n2}/${d2}` }] },
        });
      }
      case 'frac_of_qty': {
        const d1 = [2, 3, 4, 5, 8][rnd(0, 4)];
        const n1 = rnd(1, d1 - 1);
        const total = d1 * rnd(2, 8);
        const ans = (total / d1) * n1;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `כמה הם ${n1}/${d1} מתוך ${total}?`,
          mathExpr: `${n1}/${d1} × ${total} = ?`,
          exactAnswer: String(ans),
          hints: [`קודם מצאי 1/${d1} מתוך ${total} (חלקי ב־${d1}).`, `${total} ÷ ${d1} = ${total / d1}. עכשיו הכפילי ב־${n1}.`],
          workedSolution: [`${total} ÷ ${d1} = ${total / d1}`, `${total / d1} × ${n1} = ${ans}`],
          visualModel: { type: 'groups', total, groupSize: total / d1, quotient: d1, remainder: 0, highlightGroups: n1 },
        });
      }
      case 'mixed_convert': {
        const den = [2, 3, 4, 5, 6][rnd(0, 4)];
        const whole = rnd(1, 3 + d);
        const rem = rnd(1, den - 1);
        const imp = whole * den + rem;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: `המירי את המספר המעורב לשבר מדומה:`,
          mathExpr: `${whole} ${rem}/${den} = ?/${den}`,
          exactAnswer: `${imp}/${den}`,
          acceptedForms: [String(imp)],
          hints: [`בכל שלם יש ${den} חלקים.`, `${whole} שלמים = ${whole * den} חלקים. הוסיפי עוד ${rem}.`],
          workedSolution: [`${whole} × ${den} = ${whole * den}`, `${whole * den} + ${rem} = ${imp}`, `לכן התשובה היא ${imp}/${den}.`],
          visualModel: { type: 'fraction_bar', bars: [{ num: den, den, label: 'שלם' }, { num: rem, den, label: `${rem}/${den}` }] },
        });
      }
      case 'mixed_add_sub': {
        const den = [2, 4, 3, 6][rnd(0, 3)];
        const w1 = rnd(1, 3), n1 = rnd(1, den - 1);
        const w2 = rnd(1, 2), n2 = rnd(1, den - 1);
        const sumN = (w1 + w2) * den + n1 + n2;
        const ans = reduceFrac(sumN, den);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: `חברי את המספרים המעורבים:`,
          mathExpr: `${w1} ${n1}/${den} + ${w2} ${n2}/${den} = ?`,
          exactAnswer: fmtFrac(ans.n, ans.d),
          hints: [`חברי את השלמים: ${w1} + ${w2}.`, `חברי את השברים: ${n1}/${den} + ${n2}/${den}.`],
          workedSolution: [`שלמים: ${w1} + ${w2} = ${w1 + w2}`, `שברים: ${n1 + n2}/${den}`, `יחד: ${fmtFrac(ans.n, ans.d)}`],
          visualModel: { type: 'steps', steps: [`${w1} + ${w2} = ${w1 + w2}`, `${n1}/${den} + ${n2}/${den} = ${n1 + n2}/${den}`, fmtFrac(ans.n, ans.d)] },
        });
      }
      case 'dec_tenths': {
        const a = rnd(1, 9);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `כמה הן ${a} עשיריות בכתיבה עשרונית?`,
          mathExpr: `${a}/10 = ?`,
          exactAnswer: fmtDec(a, 10),
          hints: ['עשירית אחת נכתבת 0.1.', `לכן ${a} עשיריות הן 0.${a}.`],
          workedSolution: [`1/10 = 0.1`, `${a}/10 = 0.${a}`],
          visualModel: { type: 'fraction_bar', bars: [{ num: a, den: 10, label: `${a}/10` }] },
        });
      }
      case 'dec_hundredths': {
        const presets = d === 0 ? [15, 25, 10, 5] : [15, 34, 7, 42, 8];
        const a = presets[rnd(0, presets.length - 1)];
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `כמה הן ${a} מאיות בכתיבה עשרונית? (רשת 100 משבצות)`,
          mathExpr: `${a}/100 = ?`,
          exactAnswer: fmtDec(a, 100),
          hints: ['מאית אחת (משבצת אחת מתוך 100) נכתבת 0.01.', a === 15 ? '0.15 הן 15 מאיות: שורה שלמה (10) ועוד 5 משבצות.' : `כתבי שתי ספרות אחרי הנקודה.`],
          workedSolution: [`1/100 = 0.01`, `${a}/100 = ${fmtDec(a, 100)}`],
          visualModel: { type: 'grid100', shaded: a, label: `${a} מתוך 100 = ${fmtDec(a, 100)}` },
        });
      }
      case 'dec_add_sub': {
        const a = rnd(11, 89), b = rnd(5, 45);
        const ans = a + b;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: 'חברי (יישרי את הנקודות זו מתחת לזו):',
          mathExpr: `${fmtDec(a, 100)} + ${fmtDec(b, 100)} = ?`,
          exactAnswer: fmtDec(ans, 100),
          hints: ['עשיריות מתחת לעשיריות, מאיות מתחת למאיות.', `חשבי ${a} + ${b} מאיות.`],
          workedSolution: [`${a} מאיות + ${b} מאיות = ${ans} מאיות`, `= ${fmtDec(ans, 100)}`],
          visualModel: { type: 'grid100', shaded: Math.min(100, ans), label: `${fmtDec(a, 100)} + ${fmtDec(b, 100)}` },
        });
      }
      case 'pct_grid': {
        const p = [25, 50, 75, 100][rnd(0, 3)];
        const fracMap = { 25: '1/4', 50: '1/2', 75: '3/4', 100: '1' };
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: `איזה שבר מתוך השלם שווה ל־${p}%? (בלי עשרוניים!)`,
          mathExpr: `${p}% = ?`,
          exactAnswer: fracMap[p],
          hints: [`${p}% פירושו ${p} משבצות מתוך 100.`, 'חשבי איזה חלק מהרשת צבוע (חצי / רבע / שלושה רבעים).'],
          workedSolution: [`${p}% = ${p}/100`, `בצמצום: ${fracMap[p]}`],
          visualModel: { type: 'grid100', shaded: p, label: `${p}% מתוך 100` },
        });
      }
      case 'pct_decompose': {
        const p = d === 0 ? [10, 50, 25][rnd(0, 2)] : [15, 20, 30, 15][rnd(0, 3)];
        const base = rnd(1, 5) * 200 / (d === 0 ? 1 : 1);
        const ans = (base * p) / 100;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `כמה הם ${p}% מתוך ${base}? (פרקי לחלקים מוכרים, בלי עשרוניים!)`,
          mathExpr: `${p}% × ${base} = ?`,
          exactAnswer: String(ans),
          hints: [p === 15 ? `10% מתוך ${base} הם ${base / 10}. כמה הם 5%?` : `מצאי קודם 10% (חלקי ב־10) או חצי/רבע.`, p === 15 ? `חברי ${base / 10} + ${base / 20}.` : `10% = ${base / 10}.`],
          workedSolution: p === 15 ? [`10% מתוך ${base} = ${base / 10}`, `5% הם חצי מזה = ${base / 20}`, `15% = ${base / 10} + ${base / 20} = ${ans}`] : [`${p}% מתוך ${base} = ${ans}`],
          visualModel: { type: 'grid100', shaded: p, label: `${p}% מתוך ${base}` },
        });
      }
      case 'pct_decimal': {
        const p = [15, 25, 50, 75, 8, 40][rnd(0, 5)];
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `כתבי את ${p}% כמספר עשרוני (במאיות):`,
          mathExpr: `${p}% = ?`,
          exactAnswer: fmtDec(p, 100),
          hints: [`${p}% = ${p}/100 (${p} מאיות).`, 'כתבי שתי ספרות אחרי הנקודה.'],
          workedSolution: [`${p}% = ${p}/100 = ${fmtDec(p, 100)}`],
          visualModel: { type: 'grid100', shaded: p, label: `${p}% = ${p}/100 = ${fmtDec(p, 100)}` },
        });
      }
      case 'geo_angles': {
        const types = [
          { name: 'חדה', deg: rnd(25, 80) },
          { name: 'ישרה', deg: 90 },
          { name: 'קהה', deg: rnd(100, 165) },
          { name: 'שטוחה', deg: 180 },
        ];
        const pick = types[rnd(0, 3)];
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'choice_text',
          prompt: `איזו זווית זו זווית של ${pick.deg}°? (כתבי: חדה / ישרה / קהה / שטוחה)`,
          mathExpr: `${pick.deg}°`,
          exactAnswer: pick.name,
          hints: ['השווי ל־90° (זווית ישרה).', 'קטנה מ־90° = חדה, גדולה מ־90° = קהה, 180° = שטוחה.'],
          workedSolution: [`${pick.deg}° היא זווית ${pick.name}.`],
          visualModel: { type: 'angle', degrees: pick.deg },
        });
      }
      case 'geo_area_perim': {
        const w = rnd(2, 9), h = rnd(2, 7);
        const isPerim = rnd(0, 1) === 1;
        const ans = isPerim ? 2 * (w + h) : w * h;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          units: isPerim ? 'ס״מ' : 'סמ״ר',
          prompt: `מהו ה${isPerim ? 'היקף (אורך המסגרת בס״מ)' : 'שטח (מספר המשבצות בסמ״ר)'} של מלבן שצלעותיו ${w} ס״מ ו־${h} ס״מ?`,
          mathExpr: `${w} × ${h}`,
          exactAnswer: String(ans),
          hints: [isPerim ? 'חברי את ארבע הצלעות (אורך + רוחב + אורך + רוחב).' : 'כמה משבצות יש בכל שורה וכמה שורות?'],
          workedSolution: [isPerim ? `2 × (${w} + ${h}) = ${ans} ס״מ` : `${w} × ${h} = ${ans} סמ״ר`],
          visualModel: { type: 'rect_grid', w, h, mode: isPerim ? 'perimeter' : 'area' },
        });
      }
      case 'meas_convert': {
        const cases = [
          { q: () => { const m = rnd(2, 9); return [`${m} מטר = ? ס״מ`, m * 100, 'במטר יש 100 ס״מ.']; } },
          { q: () => { const h = rnd(2, 5); return [`${h} שעות = ? דקות`, h * 60, 'בשעה יש 60 דקות.']; } },
          { q: () => { const kg = rnd(2, 6); return [`${kg} ק״ג = ? גרם`, kg * 1000, 'בק״ג יש 1,000 גרם.']; } },
        ];
        const [expr, ans, hint] = cases[rnd(0, cases.length - 1)].q();
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: 'המירי את יחידות המידה:',
          mathExpr: expr,
          exactAnswer: String(ans),
          hints: [hint],
          workedSolution: [hint, `לכן התשובה היא ${ans}.`],
        });
      }
      case 'word_multi': {
        const boxes = rnd(3, 7), perBox = rnd(4, 9), given = rnd(2, 8);
        const total = boxes * perBox;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `בארגז בארץ הקרח יש ${boxes} קופסאות. בכל קופסה ${perBox} גבישים. אילה חילקה ${given} גבישים לחברים. כמה גבישים נשארו?`,
          mathExpr: `${boxes} × ${perBox} - ${given}`,
          exactAnswer: String(total - given),
          hints: ['קודם מצאי מה נתון: כמה קופסאות וכמה בכל קופסה?', `שלב 1: ${boxes} × ${perBox} = ${total}.`, `שלב 2: חסרי ${given}.`],
          workedSolution: [`סה״כ גבישים: ${boxes} × ${perBox} = ${total}`, `נשארו: ${total} - ${given} = ${total - given}`],
        });
      }
      case 'gift_reverse': {
        const x = rnd(3, 12);
        const end = x * 2 + 5;
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          prompt: `חשבתי על מספר. הכפלתי אותו ב־2, הוספתי 5 וקיבלתי ${end}. על איזה מספר חשבתי?`,
          mathExpr: `(□ × 2) + 5 = ${end}`,
          exactAnswer: String(x),
          hints: ['לכי מהסוף להתחלה בפעולות הפוכות.', `במקום להוסיף 5, חסרי 5 מ־${end}.`, `במקום להכפיל ב־2, חלקי ב־2.`],
          workedSolution: [`${end} - 5 = ${end - 5}`, `${end - 5} ÷ 2 = ${x}`],
        });
      }
      case 'g6_frac_mul': {
        const n1 = rnd(1, 3), d1 = rnd(2, 5), n2 = rnd(1, 3), d2 = rnd(2, 5);
        const ans = reduceFrac(n1 * n2, d1 * d2);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'fraction',
          prompt: 'הכפילי את השברים:',
          mathExpr: `${n1}/${d1} × ${n2}/${d2} = ?`,
          exactAnswer: fmtFrac(ans.n, ans.d),
          hints: ['הכפילי מונה במונה.', 'הכפילי מכנה במכנה.'],
          workedSolution: [`${n1}×${n2} / ${d1}×${d2} = ${n1 * n2}/${d1 * d2} = ${fmtFrac(ans.n, ans.d)}`],
        });
      }
      case 'g6_ratio': {
        const a = rnd(2, 5), b = rnd(2, 5), c = rnd(2, 4);
        return mkQ({
          skillId: skill.id, prerequisiteIds: skill.prereqs, difficulty: d, type: 'numeric',
          units: 'סמ״ק',
          prompt: `מצאי את הנפח של תיבה שאורכה ${a} ס״מ, רוחבה ${b} ס״מ וגובהה ${c} ס״מ:`,
          mathExpr: `${a} × ${b} × ${c}`,
          exactAnswer: String(a * b * c),
          hints: ['נפח תיבה = אורך × רוחב × גובה.'],
          workedSolution: [`${a} × ${b} = ${a * b}`, `${a * b} × ${c} = ${a * b * c} סמ״ק`],
        });
      }
      default:
        return generateQuestion('frac_add_sub', d, opts);
    }
  }

  // ---------- Exact Answer Validator ----------
  function validateAnswer(q, rawInput) {
    const raw = String(rawInput ?? '').trim();
    if (!raw) return { ok: false, reason: 'EMPTY' };

    if (q.acceptedForms && q.acceptedForms.some(f => f.trim().toLowerCase() === raw.toLowerCase())) {
      return { ok: true, form: 'accepted_alt' };
    }

    if (q.type === 'choice_text' || q.type === 'compare') {
      const ok = raw.replace(/\s+/g, '') === String(q.exactAnswer).replace(/\s+/g, '');
      return { ok, reason: ok ? 'EXACT' : 'WRONG_CHOICE' };
    }

    if (q.type === 'remainder') {
      const norm = s => s.toUpperCase().replace(/שארית/g, 'R').replace(/[^0-9R]/g, '');
      const ok = norm(raw) === norm(q.exactAnswer);
      return { ok, reason: ok ? 'EXACT' : 'WRONG_REMAINDER' };
    }

    if (q.type === 'fraction') {
      const expected = parseFractionInput(q.exactAnswer);
      const actual = parseFractionInput(raw);
      if (!expected || !actual) return { ok: false, reason: 'INVALID_FORMAT' };
      const sameVal = expected.n === actual.n && expected.d === actual.d;
      if (!sameVal) return { ok: false, reason: 'WRONG_VALUE' };
      if (q.requireReduced && gcd(actual.rawNum, actual.rawDen) !== 1) {
        return { ok: false, reason: 'NOT_REDUCED', hint: 'הערך נכון! עכשיו צמצמי את השבר לצורה המצומצמת ביותר.' };
      }
      return { ok: true, reason: gcd(actual.rawNum, actual.rawDen) === 1 ? 'EXACT_REDUCED' : 'EQUIVALENT_OK' };
    }

    // Numeric / missing (exact decimal comparison, no float drift!)
    const expected = parseExactDecimal(q.exactAnswer);
    const actual = parseExactDecimal(raw);
    if (!expected || !actual) return { ok: false, reason: 'INVALID_FORMAT' };
    const ok = expected.n === actual.n && expected.d === actual.d;
    return { ok, reason: ok ? 'EXACT' : 'WRONG_VALUE' };
  }

  // ---------- Error Hypothesis Classifier (always uncertain hypothesis!) ----------
  function classifyErrorHypothesis(q, rawInput, helpLevel, validation) {
    if (validation.reason === 'NOT_REDUCED') return 'method';
    if (helpLevel >= 3) return 'help_dependency';
    if (q.type === 'word_multi' || (q.prompt && q.prompt.length > 75)) return 'reading';
    if (q.prerequisiteIds && q.prerequisiteIds.length > 0 && q.difficulty === 0) return 'prerequisite';
    const raw = String(rawInput || '').trim();
    if (/^-/.test(raw) !== /^-/.test(String(q.exactAnswer))) return 'sign';
    if (q.type === 'fraction' && raw.includes('/')) return 'concept';
    return 'calculation';
  }

  // ---------- Learner Model, Mastery & Spaced Repetition ----------
  function createEmptySkillState(skillId) {
    return {
      id: skillId,
      status: 'unassessed', // unassessed | unlearned | learning | practicing | independent | mastered
      masteryScore: null, // null when insufficient evidence
      evidenceCount: 0,
      independentAttempts: 0,
      independentCorrect: 0,
      helpedCorrect: 0,
      streakIndependent: 0,
      level: 0, // 0..2
      attempts: 0,
      firstTryCorrect: 0,
      hintsUsed: 0,
      solutionViewed: 0,
      errorCounts: {},
      typesSeen: [],
      sessionIds: [],
      lastDate: null,
      reviewStep: 0,
      nextReviewDue: 0,
      trend: 'unknown',
    };
  }

  function createEmptyState(profileId = 'default') {
    const today = new Date().toISOString().slice(0, 10);
    return {
      schemaVersion: SCHEMA_VERSION,
      profileId,
      day: today,
      dailySteps: 0,
      dailyGoalSteps: 10,
      teacherName: 'לילי',
      skills: {},
      attempts: [],
      rewardIds: {},
      effectiveMethods: {},
      sessions: [],
      exams: [],
      resume: null,
      settings: { ...DEFAULT_SETTINGS },
    };
  }

  function migrateState(raw, profileId = 'default') {
    if (!raw || typeof raw !== 'object') return createEmptyState(profileId);
    if (raw.schemaVersion === SCHEMA_VERSION) {
      raw.settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
      raw.skills = raw.skills || {};
      raw.attempts = Array.isArray(raw.attempts) ? raw.attempts : [];
      raw.rewardIds = raw.rewardIds || {};
      raw.effectiveMethods = raw.effectiveMethods || {};
      raw.exams = Array.isArray(raw.exams) ? raw.exams : [];
      return raw;
    }
    // Migrate from v1 (islandquest_math_iceland_v1_*) without losing data!
    const next = createEmptyState(profileId);
    if (raw.skills && typeof raw.skills === 'object') {
      for (const [oldId, oldSt] of Object.entries(raw.skills)) {
        const s = createEmptySkillState(oldId);
        s.attempts = Number(oldSt.attempts || 0);
        s.independentCorrect = Number(oldSt.alone || 0);
        s.helpedCorrect = Number(oldSt.helped || 0);
        s.independentAttempts = Number(oldSt.alone || 0);
        s.streakIndependent = Number(oldSt.streak || 0);
        s.level = Math.min(2, Number(oldSt.level || 0));
        s.nextReviewDue = Number(oldSt.due || 0);
        s.status = oldSt.seen ? 'practicing' : 'unassessed';
        next.skills[oldId] = s;
      }
    }
    if (Array.isArray(raw.history)) {
      next.attempts = raw.history.map((h, i) => ({
        id: `mig_${i}`,
        timestamp: h.date || next.day,
        skillId: h.skill || 'unknown',
        correct: !!h.ok,
        hintLevel: Number(h.help || 0),
        independent: !h.help,
        method: h.method || 'numeric',
        migratedFromV1: true,
      }));
    }
    return next;
  }

  function evaluateMastery(sk, settings = DEFAULT_SETTINGS) {
    const minInd = settings.masteryMinIndependent;
    const minAcc = settings.masteryMinAccuracy;
    const minTypes = settings.masteryMinTypes;
    const minSess = settings.masteryMinSessions;

    if (sk.attempts === 0) return { status: 'unassessed', score: null, label: 'טרם הוערך מספיק' };
    if (sk.independentAttempts < 3) {
      return { status: sk.helpedCorrect > 0 ? 'learning' : 'practicing', score: null, label: 'טרם הוערך מספיק' };
    }
    const acc = sk.independentCorrect / sk.independentAttempts;
    const score = Math.round(acc * 100);
    const hasVariety = (sk.typesSeen?.length || 0) >= Math.min(minTypes, 1) && (sk.sessionIds?.length || 0) >= minSess;
    if (sk.independentAttempts >= minInd && acc >= minAcc && hasVariety && (sk.typesSeen?.length || 0) >= minTypes) {
      return { status: 'mastered', score, label: 'שליטה מבוססת' };
    }
    if (acc >= 0.8 && sk.independentAttempts >= 5) {
      return { status: 'independent', score, label: 'עצמאית (בדרך לביסוס)' };
    }
    return { status: 'practicing', score, label: score >= 60 ? 'עצמאות חלקית' : 'בתרגול מודרך' };
  }

  // ---------- Reward Engine (Strict Idempotency) ----------
  function grantRewardOnce(state, txKey, amount, reason) {
    if (!txKey || amount <= 0) return 0;
    if (state.rewardIds[txKey]) return 0;
    state.rewardIds[txKey] = { amount, reason, at: Date.now() };
    return amount;
  }

  function recordAttempt(state, q, rawInput, opts = {}) {
    const helpLevel = Number(opts.helpLevel || 0);
    const solutionViewed = !!opts.solutionViewed;
    const fixedAfterError = !!opts.fixedAfterError;
    const isChallenge = !!opts.isChallenge;
    const sessionId = opts.sessionId || state.day;
    const now = opts.now || Date.now();
    const methodUsed = opts.methodUsed || 'numeric';

    const validation = validateAnswer(q, rawInput);
    const sk = state.skills[q.skillId] || (state.skills[q.skillId] = createEmptySkillState(q.skillId));
    const isIndependent = !solutionViewed && helpLevel === 0;
    const attemptId = `att_${q.id}_${sk.attempts + 1}`;

    sk.attempts++;
    sk.lastDate = state.day;
    if (!sk.typesSeen.includes(q.type)) sk.typesSeen.push(q.type);
    if (!sk.sessionIds.includes(sessionId)) sk.sessionIds.push(sessionId);
    if (helpLevel > 0) sk.hintsUsed += helpLevel;
    if (solutionViewed) sk.solutionViewed++;

    let errorHypothesis = null;
    let rewardCoins = 0;
    const rewards = [];

    if (validation.ok) {
      if (isIndependent) {
        sk.independentAttempts++;
        sk.independentCorrect++;
        if (sk.attempts === 1 || opts.firstTry) sk.firstTryCorrect++;
        sk.streakIndependent++;
        // Advance difficulty only after 3 consecutive independent successes!
        if (sk.streakIndependent >= 3 && sk.level < 2) {
          sk.level++;
        }
        // Spaced repetition grows on independent success
        sk.reviewStep = Math.min(REVIEW_INTERVALS_DAYS.length - 1, (sk.reviewStep || 0) + 1);
      } else {
        sk.helpedCorrect++;
        sk.streakIndependent = 0;
        sk.reviewStep = 0; // Review tomorrow
        // Track which explanation method helped!
        state.effectiveMethods[methodUsed] = (state.effectiveMethods[methodUsed] || 0) + 1;
      }
      sk.nextReviewDue = now + REVIEW_INTERVALS_DAYS[sk.reviewStep] * 86400_000;

      // Coin rewards (ONLY into math wallet, idempotent by txKey!)
      if (!solutionViewed) {
        const baseAmt = isChallenge ? 8 : 4;
        const baseReason = isChallenge ? 'challenge' : fixedAfterError ? 'fixed_mistake' : isIndependent ? 'independent' : 'with_hint';
        const gained = grantRewardOnce(state, `q_${q.id}`, baseAmt, baseReason);
        if (gained) { rewardCoins += gained; rewards.push({ amount: gained, reason: baseReason }); }

        if (isIndependent && sk.streakIndependent > 0 && sk.streakIndependent % 3 === 0) {
          const bonus = grantRewardOnce(state, `streak3_${q.skillId}_${sk.independentCorrect}`, 5, 'streak_3');
          if (bonus) { rewardCoins += bonus; rewards.push({ amount: bonus, reason: 'streak_3' }); }
        }
      }

      const prevStatus = sk.status;
      const m = evaluateMastery(sk, state.settings);
      sk.status = m.status;
      sk.masteryScore = m.score;
      if (prevStatus !== 'mastered' && m.status === 'mastered') {
        const masterBonus = grantRewardOnce(state, `master_${q.skillId}`, 15, 'skill_mastered');
        if (masterBonus) { rewardCoins += masterBonus; rewards.push({ amount: masterBonus, reason: 'skill_mastered' }); }
      }

      state.dailySteps = (state.dailySteps || 0) + 1;
      if (state.dailySteps === state.dailyGoalSteps) {
        const dailyBonus = grantRewardOnce(state, `daily_${state.day}`, 10, 'daily_complete');
        if (dailyBonus) { rewardCoins += dailyBonus; rewards.push({ amount: dailyBonus, reason: 'daily_complete' }); }
      }
    } else {
      if (isIndependent) sk.independentAttempts++;
      sk.streakIndependent = 0; // Never drop level automatically on 1 mistake!
      sk.reviewStep = 0;
      sk.nextReviewDue = now + 86400_000;
      errorHypothesis = classifyErrorHypothesis(q, rawInput, helpLevel, validation);
      sk.errorCounts[errorHypothesis] = (sk.errorCounts[errorHypothesis] || 0) + 1;
      const m = evaluateMastery(sk, state.settings);
      sk.status = m.status;
      sk.masteryScore = m.score;
    }

    const attempt = {
      id: attemptId,
      questionId: q.id,
      skillId: q.skillId,
      timestamp: now,
      date: state.day,
      response: String(rawInput ?? ''),
      correct: validation.ok,
      hintLevel: helpLevel,
      independent: isIndependent,
      solutionViewed,
      errorHypothesis,
      mode: opts.mode || 'practice',
      methodUsed,
    };
    state.attempts.push(attempt);
    if (state.attempts.length > 500) state.attempts = state.attempts.slice(-500);

    return { validation, attempt, rewardCoins, rewards, skillState: sk };
  }

  // ---------- Prerequisite Recommendation Guard ----------
  function findMissingPrerequisite(state, skillId) {
    const sk = SKILL_MAP[skillId];
    if (!sk || !sk.prereqs) return null;
    for (const preId of sk.prereqs) {
      if (state.settings?.taughtInClass?.[preId]) continue;
      const preSt = state.skills[preId];
      if (!preSt || (preSt.status !== 'independent' && preSt.status !== 'mastered')) {
        return SKILL_MAP[preId] || null;
      }
    }
    return null;
  }

  return {
    SCHEMA_VERSION,
    DEFAULT_SETTINGS,
    DOMAINS,
    SKILLS,
    SKILL_MAP,
    REVIEW_INTERVALS_DAYS,
    gcd,
    lcm,
    reduceFrac,
    fmtFrac,
    fmtDec,
    parseFractionInput,
    generateQuestion,
    validateAnswer,
    createEmptySkillState,
    createEmptyState,
    migrateState,
    evaluateMastery,
    grantRewardOnce,
    recordAttempt,
    findMissingPrerequisite,
  };
});

