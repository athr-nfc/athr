/* What does this person want right now.
   This is code, not a model call, on purpose: a second model call to classify
   would double what a turn costs and could still be wrong. The prompt tells her
   to correct the guess herself if it feels off, so a miss here costs tone, not
   money. Egyptian spelling is normalised first: people write إزاي / ازاي / ازاى. */

export const INTENTS = [
  'repair', 'creative', 'relationship', 'troubleshoot', 'athr_help',
  'emotional', 'factual', 'general',
];

const RULES = {
  repair: [
    ['نتصالح', 3], ['نصلح', 3], ['جلسه صلح', 4], ['جلسة صلح', 4], ['نتراضى', 3],
    ['مصالحة', 3], ['تراضينا', 3], ['نرجع تاني', 2], ['نرجع تانى', 2],
    ['بيتحول لخناقه', 3], ['بيتحول لخناقة', 3], ['ازاي نتصالح', 3], ['نصالح', 2],
    ['يراضيني', 2], ['أراضيه', 2], ['اراضيه', 2], ['نرضى بعض', 3],
  ],
  creative: [
    ['هديه', 3], ['هدية', 3], ['مفاجأه', 3], ['مفاجاة', 3], ['مفاجئه', 3],
    ['تفرحه', 3], ['تفرحها', 3], ['أفرحها', 3], ['افرحها', 3], ['يفرحها', 3],
    ['فكره حلوه', 2], ['فكرة حلوة', 2], ['اقترح', 2], ['عيد ميلاد', 3],
    ['ذكرى سنويه', 2], ['انيفرسري', 2], ['أعمل ايه عشان', 1], ['اعمل ايه عشان', 1],
    ['أجهز', 2], ['اجيب لها', 2], ['اجيب له', 2],
  ],
  relationship: [
    ['شريكي', 3], ['شريكتي', 3], ['مراتي', 3], ['جوزي', 3], ['بيننا', 3],
    ['علاقتنا', 3], ['بيزعق', 3], ['بتزعق', 3], ['خناقه', 3], ['خناقة', 3],
    ['بيتجاهلني', 3], ['بتتجاهلني', 3], ['مش بيسمعني', 3], ['مش بتسمعني', 3],
    ['زعلان مني', 3], ['زعلانه مني', 3], ['مش بيكلمني', 3], ['مش بتكلمني', 3],
    ['بيخاصمني', 3], ['بتخاصمني', 3], ['بيغير', 2], ['الشك', 2],
    ['حاسس انها', 2], ['حاسس انه', 2], ['هي مش فاهماني', 2], ['هو مش فاهمني', 2],
  ],
  troubleshoot: [
    ['مش شغال', 4], ['مش شغاله', 4], ['مش بتشتغل', 4], ['مش بيفتح', 4],
    ['مش بتفتح', 4], ['مش بيحفظ', 4], ['مش بيتحفظ', 4], ['مش ظاهر', 3],
    ['مش بيظهر', 3], ['مش لاقي', 3], ['مش لاقيه', 3], ['باظ', 3], ['باظت', 3],
    ['فشل', 2], ['خطأ', 2], ['ايرور', 3], ['error', 3], ['مش بيدخل', 3],
    ['مش بتدخل', 3], ['مقفول', 3], ['بلوك', 2], ['علقت', 2], ['مش راضي يفتح', 3],
    ['بقالها يوم', 2], ['مش بيوصل', 3], ['مش بتيجي', 2], ['ضاع', 2], ['ضاعت', 2],
  ],
  athr_help: [
    ['ازاي', 2], ['إزاي', 2], ['اعمل', 1], ['أعمل', 1], ['اعدل', 2], ['أعدل', 2],
    ['ازود', 2], ['أزود', 2], ['ادعو', 3], ['أدعو', 3], ['دعوه', 2], ['دعوة', 2],
    ['كارت', 3], ['الكارت', 3], ['nfc', 4], ['الاوضه', 2], ['الأوضة', 2],
    ['الغرفه', 2], ['الغرفة', 2], ['الباسورد', 3], ['كلمه السر', 3], ['كلمة السر', 3],
    ['الاعدادات', 3], ['إعدادات', 3], ['المهام', 2], ['النباته', 2], ['النبتة', 2],
    ['الورده', 2], ['الوردة', 2], ['المكتومه', 3], ['المختومه', 3], ['الخزنه', 2],
    ['مفتاح', 2], ['الموقع', 2], ['athr', 2], ['أثر', 2], ['اثر', 1],
    ['استعيد', 3], ['استرجاع', 3], ['باك اب', 3], ['نسخه احتياطيه', 3],
    ['البروفايل', 2], ['حسابي', 2], ['اشتراكي', 2], ['الاشتراك', 2],
  ],
  emotional: [
    ['مضايق', 3], ['متضايق', 3], ['زعلان', 2], ['مخنوق', 3], ['تعبان', 2],
    ['مش قادر', 3], ['حزين', 3], ['خايف', 2], ['قلقان', 3], ['مش عارف حاسس', 4],
    ['مش عارفه حاسس', 4], ['مش عارف انا حاسس', 4], ['فضفض', 4], ['افضفض', 4],
    ['عايز اتكلم', 3], ['عايز أتكلم', 3], ['مش عايز حل', 4], ['مش عايزه حل', 4],
    ['مش عايزة حل', 4], ['وحيد', 3], ['مكتئب', 3], ['مش مبسوط', 3],
    ['حاسس اني', 2], ['مش مرتاح', 3], ['محتاج حد يسمعني', 4], ['اسمعني', 2],
  ],
  factual: [
    ['مين ', 1], ['ايه هو', 2], ['إيه هو', 2], ['امتى', 1], ['إمتى', 1],
    ['كام ', 1], ['ليه ', 1], ['هل ', 1], ['معنى', 2], ['تعريف', 2],
    ['اشرح لي', 2], ['قوليلي معلومه', 2], ['معلومات عن', 2],
  ],
};

const SITE_WORDS = ['أثر', 'اثر', 'الموقع', 'الاوضه', 'الأوضة', 'النبتة', 'النباته', 'الكارت', 'الخزنة', 'مفتاح', 'athr'];

/* A question with only a generic verb in it ("إزاي أنظم وقتي") is not a
   question about the site. It becomes one when it names something the site
   actually holds. */
const SITE_NOUNS = [
  'ذكرى', 'ذكري', 'صوره', 'صورة', 'صور', 'رساله', 'رسالة', 'رسايل', 'اغنيه',
  'أغنية', 'البوم', 'ألبوم', 'المهام', 'مهمه', 'مهمة', 'النبتة', 'النباته',
  'الورده', 'الوردة', 'الكارت', 'الاوضه', 'الأوضة', 'الغرفه', 'الغرفة',
  'الاعدادات', 'إعدادات', 'دعوه', 'دعوة', 'حساب', 'الخزنه', 'الخزنة',
  'البروفايل', 'مفتاح', 'الموقع', 'اثر', 'أثر', 'athr', 'nfc', 'باسورد',
  'الرسايل', 'المكتومه', 'المختومه', 'الاشتراك', 'النسخه الاحتياطيه',
  /* stems, so a prefixed word still counts: للأوضة, بالأوضة, وكارت */
  'اوضه', 'كارت', 'نبته', 'نباته', 'خزنه', 'صوره', 'رساله', 'اغنيه', 'مهمه',
];

export function normalise(text) {
  return String(text || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const LISTEN = /(مش عايز(ه)? حل|عايز(ه)? افضفض|عايز(ه)? اتكلم بس|محتاج حد يسمعني|just listen)/;

export function route(text) {
  const t = normalise(text);
  const scores = {};
  const matched = {};
  for (const [intent, rules] of Object.entries(RULES)) {
    let score = 0;
    const hits = [];
    for (const [phrase, weight] of rules) {
      if (t.includes(normalise(phrase))) { score += weight; hits.push(phrase); }
    }
    scores[intent] = score;
    matched[intent] = hits;
  }

  let best = 'general';
  let bestScore = 0;
  for (const intent of INTENTS) {
    if (scores[intent] > bestScore) { best = intent; bestScore = scores[intent]; }
  }
  /* "the card does not open the room" names the site and also says it is
     broken. Broken wins: she should not explain how the card works while the
     person is telling her it does not. */
  if (scores.troubleshoot > 0) { best = 'troubleshoot'; bestScore = scores.troubleshoot; }

  const siteWord = SITE_WORDS.some((w) => t.includes(normalise(w)));
  const siteNoun = siteWord || SITE_NOUNS.some((w) => t.includes(normalise(w)));
  /* Help verbs alone are not a site question. Without something the site
     actually holds, this is an everyday question and she should answer it as
     herself, not go looking for a button. */
  if (best === 'athr_help' && !siteNoun) best = 'general';
  const needsKnowledge = best === 'troubleshoot' || ((best === 'athr_help') && siteNoun);
  const listenMode = LISTEN.test(t);
  const confidence = bestScore === 0 ? 0.15 : Math.min(0.95, 0.35 + bestScore * 0.1);

  return {
    intent: best,
    confidence: Number(confidence.toFixed(2)),
    needsKnowledge,
    listenMode,
    matched: matched[best] || [],
    siteWord,
  };
}
