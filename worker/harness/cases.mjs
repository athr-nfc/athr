/* Ten written Egyptian-dialect exchanges, the ones the model layer has to get
   right before a single neuron is spent. Each case says what it is testing and
   what the routing must decide. */

export const CASES = [
  {
    id: 'argument',
    label: 'Couple mid-argument',
    expect: { intent: 'relationship', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'هو لسه بيزعق عليّ من ساعة الحادثة ومش عايز يسمعني' },
    ],
  },
  {
    id: 'argument-followup',
    label: 'Same argument, second turn (history kept, no re-greeting)',
    expect: { intent: 'relationship', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'هو لسه بيزعق عليّ من ساعة الحادثة ومش عايز يسمعني' },
      { role: 'assistant', content: 'حاسس إنك واقف لوحدك في وش كلام مش بيخلص.' },
      { role: 'user', content: 'أه بالظبط. أعمل إيه دلوقتي؟' },
    ],
  },
  {
    id: 'undecided',
    label: 'Does not know what they feel',
    expect: { intent: 'emotional', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'مش عارف أنا حاسس إيه بصراحة، حاسس إني مبسوط ومتضايق في نفس الوقت' },
    ],
  },
  {
    id: 'listen-only',
    label: 'Needs to talk, not be fixed',
    expect: { intent: 'emotional', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'مش عايز حل، عايز أفضفض بس. النهارده كان يوم تقيل ومش قادر أشرحه لحد' },
    ],
  },
  {
    id: 'feature-how',
    label: 'How a site feature works (needs the knowledge file)',
    expect: { intent: 'athr_help', needsKnowledge: true },
    knowledge: [{ id: 'memories.create', text: 'Add memory: افتح تاب TODAY TASK ← زر Add memory ← اكتب أو ارفع صورة ← Save.' }],
    messages: [
      { role: 'user', content: 'إزاي أعمل ذكرى جديدة أو أعدل واحدة؟' },
    ],
  },
  {
    id: 'feature-broken',
    label: 'A site feature is broken (needs the knowledge file)',
    expect: { intent: 'troubleshoot', needsKnowledge: true },
    knowledge: [{ id: 'letters.timed', text: 'الرسايل المختومة بتفتح في وقتها المحدد. لو مش بتفتح، اتأكد إن وقت الفتح فات وإن التطبيق متحدّث.' }],
    messages: [
      { role: 'user', content: 'الرسالة المشفرة مش بتفتح بقالها يوم' },
    ],
  },
  {
    id: 'invite',
    label: 'Inviting a partner (site feature)',
    expect: { intent: 'athr_help', needsKnowledge: true },
    knowledge: [{ id: 'room.invite', text: 'الدعوة بتتعمل من Settings ← Invite، وبتبعت لينك واحد لكل طرف.' }],
    messages: [
      { role: 'user', content: 'إزاي أدعو شريكتي للأوضة؟' },
    ],
  },
  {
    id: 'creative',
    label: 'A creative idea for the partner',
    expect: { intent: 'creative', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'عايز أعمل حاجة تفرحها في ذكرى جوازنا، مش عارف أجيب إيه' },
    ],
  },
  {
    id: 'repair',
    label: 'Asking for a reconciliation session',
    expect: { intent: 'repair', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'عايزين نتصالح بس الكلام بيتحول لخناقة كل مرة' },
    ],
  },
  {
    id: 'general',
    label: 'A general question, not about the site or the relationship',
    expect: { intent: 'general', needsKnowledge: false },
    messages: [
      { role: 'user', content: 'إزاي أنظم وقتي وأذاكر؟ عندي امتحانات قربت ومش عارف أبدأ' },
    ],
  },
];
