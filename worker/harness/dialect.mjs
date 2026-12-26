/* A crude, honest dialect check.
   It does not understand Arabic. It counts the words that give a register away:
   Egyptian colloquial on one side, formal Arabic on the other. A reply full of
   "كيف" and "أريد" is not a friend talking, whatever else is right about it.
   The number is a smell test, not a verdict: a human still reads the replies. */

const MSA = [
  'كيف', 'أريد', 'اريد', 'لن ', 'الآن', 'الان ', 'سوف', 'يمكنك', 'يجب عليك',
  'بالتأكيد', 'بالطبع', 'أيضًا', 'أيضا', 'حيث', 'إذ ', 'هذا ', 'هذه ', 'ذلك',
  'لكنه', 'لكنك', 'قم ب', 'قم ', 'عليك أن', 'ينبغي', 'أعتذر', 'أود', 'أرجو',
  'بالنسبة', 'فيما', 'كذلك', 'إن ', 'أنت ', 'نحن ', 'ماذا', 'لماذا', 'كذلك',
];

const EGY = [
  'إزاي', 'ازاي', 'عايز', 'عايزه', 'عايزة', 'معلش', 'خلينا', 'دلوقتي', 'كده',
  'مش ', 'حاجه', 'حاجة', 'علشان', 'عشان', 'خلي', 'طب ', 'يعني', 'بقى', 'بقي',
  'ده ', 'دي ', 'انت ', 'انتي', 'إنت', 'احنا', 'إحنا', 'بكره', 'بكرة',
  'امبارح', 'كمان', 'بتاع', 'أهو', 'اهو', 'بتعمل', 'بتقول', 'هتعمل', 'هو ',
  'هي ', 'فيه', 'مفيش', 'لسه', 'برضه', 'كويس', 'وحش', 'جامد', 'أوي', 'اوي',
];

const GREETING = /^(أهلا|أهلاً|اهلا|مرحبا|مرحبًا|السلام عليكم|هاي|هلا|صباح الخير|مساء الخير)/;

export function normaliseAr(text) {
  return String(text || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function scoreReply(text) {
  const raw = String(text || '');
  const t = normaliseAr(raw);
  const msaFound = MSA.filter((w) => t.includes(normaliseAr(w)));
  const egyFound = EGY.filter((w) => t.includes(normaliseAr(w)));
  const sentences = raw.split(/[.!؟?\n]+/).map((s) => s.trim()).filter(Boolean).length;
  const dialectRatio = (egyFound.length + msaFound.length) === 0
    ? 0
    : egyFound.length / (egyFound.length + msaFound.length);
  return {
    chars: raw.length,
    sentences,
    msaHits: msaFound.length,
    egyHits: egyFound.length,
    msaFound,
    egyFound,
    dialectRatio: Number(dialectRatio.toFixed(2)),
    opensWithGreeting: GREETING.test(raw.trim()),
  };
}

/* What "good enough to feel like a real agent" has to mean, in checks that can
   fail: it sounds Egyptian, it does not open with a greeting, it is short, and
   it does not invent a feature. */
export function judge(text, { invented = false } = {}) {
  const s = scoreReply(text);
  const flags = {
    dialect: s.dialectRatio >= 0.6 && s.msaHits <= 2,
    noGreeting: !s.opensWithGreeting,
    short: s.sentences > 0 && s.sentences <= 7,
    noInvention: !invented,
  };
  return { ...s, flags, pass: Object.values(flags).every(Boolean) };
}

export function summarise(rows) {
  const n = rows.length || 1;
  const ok = (k) => rows.filter((r) => r.judge.flags[k]).length;
  return {
    replies: rows.length,
    pass: rows.filter((r) => r.judge.pass).length,
    dialect: Math.round((ok('dialect') / n) * 100),
    noGreeting: Math.round((ok('noGreeting') / n) * 100),
    short: Math.round((ok('short') / n) * 100),
    noInvention: Math.round((ok('noInvention') / n) * 100),
    meanRatio: Number((rows.reduce((a, r) => a + r.judge.dialectRatio, 0) / n).toFixed(2)),
  };
}
