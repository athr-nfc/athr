/* ATHAR · Know Me - the questions

   The bank the plant uses for the first introduction: twenty questions in five
   groups of four, exactly the twenty Yossif wrote, in his own Egyptian Arabic
   and in English beside them.

   Nothing is translated while the page runs: a switch picks the other string
   that is already here. What a person answers is never in this file.

   Answer shapes, as he asked - the one that fits each question, and every
   closed question also takes a free answer:
     one    - pick one
     many   - pick several
     scale  - 1 to 5, with the two ends named
     open   - write it yourself

   The ids are new on purpose (q1..q20). The fifty that came before used
   self-*, love-*, fight-*, dream-* and memory-*, and an answer already saved
   under one of those must never be read as an answer to a different question.
   Old answers stay where they are; the plant still reads them through the
   mappings kept in plant-bank.js.
*/

window.ATHAR_KNOWME_GROUPS = [
    { k: 'me', ar: 'شخصيتي واهتماماتي', en: 'Me and what I like' },
    { k: 'feel', ar: 'مشاعري وطريقة تفكيري', en: 'My feelings and how I think' },
    { k: 'love', ar: 'الحب والاهتمام', en: 'Love and attention' },
    { k: 'rel', ar: 'العلاقات والتعامل', en: 'Relationships and how I handle them' },
    { k: 'taste', ar: 'ذوقي وتفضيلاتي', en: 'My taste and what I prefer' }
];

window.ATHAR_KNOWME_BANK = [

    /* ---------- 1. شخصيتي واهتماماتي ---------- */

    {
        id: 'q1', g: 'me', t: 'many', max: 3,
        ar: 'بتحب تقضي وقت فراغك في إيه؟',
        en: 'What do you like doing with your free time?',
        o: [
            { k: 'friends', ar: 'مع الأصحاب', en: 'With friends' },
            { k: 'alone', ar: 'لوحدي', en: 'On my own' },
            { k: 'online', ar: 'على النت والسوشيال', en: 'Online, on my phone' },
            { k: 'out', ar: 'بره البيت', en: 'Out of the house' },
            { k: 'home', ar: 'في البيت', en: 'At home' },
            { k: 'family', ar: 'مع العيلة', en: 'With family' }
        ]
    },
    {
        id: 'q2', g: 'me', t: 'many', max: 3,
        ar: 'إيه أكتر 3 حاجات بتحبها أو بتستمتع بيها؟',
        en: 'What are the three things you enjoy most?',
        o: [
            { k: 'people', ar: 'القعدة مع حد قريب', en: 'Time with someone close' },
            { k: 'travel', ar: 'السفر', en: 'Travel' },
            { k: 'food', ar: 'الأكل', en: 'Food' },
            { k: 'music', ar: 'الموسيقى', en: 'Music' },
            { k: 'screens', ar: 'الأفلام والمسلسلات', en: 'Films and series' },
            { k: 'sport', ar: 'الرياضة', en: 'Sport' },
            { k: 'reading', ar: 'القراءة', en: 'Reading' }
        ]
    },
    {
        id: 'q3', g: 'me', t: 'many', max: 3,
        ar: 'إيه الحاجات اللي بتزهقك أو مش بتحب تعملها؟',
        en: 'What bores you, or what do you dislike doing?',
        o: [
            { k: 'crowds', ar: 'الزحمة', en: 'Crowds' },
            { k: 'chatter', ar: 'الكلام الكثير', en: 'Too much talking' },
            { k: 'routine', ar: 'الروتين', en: 'Routine' },
            { k: 'smalltalk', ar: 'المجاملات', en: 'Small talk' },
            { k: 'waiting', ar: 'الانتظار', en: 'Waiting' },
            { k: 'work', ar: 'المذاكرة أو الشغل', en: 'Study or work' },
            { k: 'chores', ar: 'التنظيف والترتيب', en: 'Cleaning and tidying' }
        ]
    },
    {
        id: 'q4', g: 'me', t: 'scale',
        ar: 'بتحب الخروجات والتجمعات ولا الهدوء والقعدة لوحدك؟',
        en: 'Do you like going out and being with people, or quiet and your own company?',
        lo: { ar: 'الهدوء والقعدة لوحدي', en: 'Quiet, on my own' },
        hi: { ar: 'الخروجات والتجمعات', en: 'Out and with people' }
    },

    /* ---------- 2. مشاعري وطريقة تفكيري ---------- */

    {
        id: 'q5', g: 'feel', t: 'many', max: 3,
        ar: 'إيه أكتر حاجة بسيطة ممكن تفرحك؟',
        en: 'What is the simplest thing that makes you happy?',
        o: [
            { k: 'message', ar: 'رسالة من حد بتحبه', en: 'A message from someone you love' },
            { k: 'surprise', ar: 'مفاجأة صغيرة', en: 'A small surprise' },
            { k: 'calm', ar: 'قعدة هادية', en: 'A quiet sit-down' },
            { k: 'praise', ar: 'كلمة مدح', en: 'A word of praise' },
            { k: 'hug', ar: 'حضن', en: 'A hug' },
            { k: 'noticed', ar: 'حد يفتكر تفصيلة عنك', en: 'Someone remembering a detail about you' }
        ]
    },
    {
        id: 'q6', g: 'feel', t: 'many', max: 3,
        ar: 'إيه أكتر تصرف ممكن يضايقك من شخص قريب منك؟',
        en: 'What behaviour from someone close to you upsets you most?',
        o: [
            { k: 'jokes', ar: 'السخرية', en: 'Being mocked' },
            { k: 'neglect', ar: 'الإهمال', en: 'Being neglected' },
            { k: 'lies', ar: 'الكذب', en: 'Being lied to' },
            { k: 'volume', ar: 'الصوت العالي', en: 'Raised voices' },
            { k: 'late', ar: 'التأخير', en: 'Being kept waiting' },
            { k: 'forget', ar: 'إنه ينسى حاجة مهمة', en: 'Forgetting something important' },
            { k: 'notlisten', ar: 'إنه ما يسمعش', en: 'Not being listened to' }
        ]
    },
    {
        id: 'q7', g: 'feel', t: 'one',
        ar: 'لما تكون مضغوط أو زعلان، بتحب تتعامل مع ده إزاي؟',
        en: 'When you are stressed or upset, how do you like to deal with it?',
        o: [
            { k: 'talk', ar: 'أتكلم على طول', en: 'I talk it out right away' },
            { k: 'space', ar: 'آخد وقت لوحدي', en: 'I take time on my own' },
            { k: 'work', ar: 'أشتغل عليه وأسكت', en: 'I keep busy and stay quiet' },
            { k: 'heard', ar: 'أطلب حد يسمعني', en: 'I ask someone to listen' },
            { k: 'out', ar: 'أخرج أغير جو', en: 'I go out and change the air' }
        ]
    },
    {
        id: 'q8', g: 'feel', t: 'scale',
        ar: 'لما يحصل موقف صعب، بتحب تفكر لوحدك ولا تتكلم مع حد؟',
        en: 'When something is hard, do you think it through alone or talk to someone?',
        lo: { ar: 'أفكر لوحدي', en: 'Think it through alone' },
        hi: { ar: 'أتكلم مع حد', en: 'Talk to someone' }
    },

    /* ---------- 3. الحب والاهتمام ---------- */

    {
        id: 'q9', g: 'love', t: 'many', max: 3,
        ar: 'إيه أكتر طريقة بتحسسك إن الشخص مهتم بيك؟',
        en: 'What makes you feel that someone cares about you?',
        o: [
            { k: 'words', ar: 'الكلام', en: 'Words' },
            { k: 'acts', ar: 'الأفعال', en: 'Actions' },
            { k: 'time', ar: 'الوقت', en: 'Time' },
            { k: 'gifts', ar: 'الهدايا', en: 'Gifts' },
            { k: 'details', ar: 'التفاصيل الصغيرة', en: 'The small details' },
            { k: 'there', ar: 'إنه يكون جنبك وقت الزنقة', en: 'Being there when it is hard' }
        ]
    },
    {
        id: 'q10', g: 'love', t: 'one',
        ar: 'بتحب التعبير عن الاهتمام بالكلام ولا بالأفعال ولا بالوقت والهدايا؟',
        en: 'Do you like care shown in words, in actions, or in time and gifts?',
        o: [
            { k: 'words', ar: 'بالكلام', en: 'In words' },
            { k: 'acts', ar: 'بالأفعال', en: 'In actions' },
            { k: 'time', ar: 'بالوقت', en: 'In time' },
            { k: 'gifts', ar: 'بالهدايا', en: 'In gifts' }
        ]
    },
    {
        id: 'q11', g: 'love', t: 'open',
        ar: 'إيه تفصيلة صغيرة لو حد افتكرها عنك هتفرحك؟',
        en: 'What small detail, if someone remembered it about you, would make you happy?',
        ph: { ar: 'مثلاً: إنه يفتكر إنك بتحب القهوة سادة', en: 'For example: remembering how you take your coffee' }
    },
    {
        id: 'q12', g: 'love', t: 'scale',
        ar: 'لما تكون محتاج اهتمام، بتحب تطلبه ولا الشخص يلاحظه لوحده؟',
        en: 'When you need attention, do you ask for it or wait for them to notice?',
        lo: { ar: 'أطلبه', en: 'I ask for it' },
        hi: { ar: 'يلاحظه لوحده', en: 'They notice on their own' }
    },

    /* ---------- 4. العلاقات والتعامل ---------- */

    {
        id: 'q13', g: 'rel', t: 'one',
        ar: 'لما تزعل من حد بتحبه، بتتصرف إزاي غالبًا؟',
        en: 'When you are upset with someone you love, what do you usually do?',
        o: [
            { k: 'quiet', ar: 'أسكت', en: 'I go quiet' },
            { k: 'say', ar: 'أتكلم على طول', en: 'I say it right away' },
            { k: 'away', ar: 'أبعد شوية', en: 'I pull away for a while' },
            { k: 'sharp', ar: 'أزعل وأجرح بالكلام', en: 'I get sharp with my words' },
            { k: 'letgo', ar: 'أنسى الموضوع', en: 'I let it go' }
        ]
    },
    {
        id: 'q14', g: 'rel', t: 'scale',
        ar: 'لما يحصل خلاف، بتحب تحلّه فورًا ولا تاخد وقتك الأول؟',
        en: 'When there is a disagreement, do you want it settled at once or do you need time first?',
        lo: { ar: 'آخد وقتي الأول', en: 'I need time first' },
        hi: { ar: 'أحله فورًا', en: 'Settle it at once' }
    },
    {
        id: 'q15', g: 'rel', t: 'many', max: 3,
        ar: 'إيه التصرف اللي صعب تسامح فيه؟',
        en: 'What is hard for you to forgive?',
        o: [
            { k: 'betrayal', ar: 'الخيانة', en: 'Betrayal' },
            { k: 'lies', ar: 'الكذب', en: 'Lying' },
            { k: 'disrespect', ar: 'الإهانة', en: 'Being disrespected' },
            { k: 'silence', ar: 'التجاهل', en: 'Being ignored' },
            { k: 'secret', ar: 'إفشاء السر', en: 'Telling your secret' },
            { k: 'bounds', ar: 'إنه ما يحترمش حدودك', en: 'Not respecting your limits' }
        ]
    },
    {
        id: 'q16', g: 'rel', t: 'open',
        ar: 'لما تكون غلطان، إيه الطريقة اللي بتحب الشخص يصالحك بيها؟',
        en: 'When you are the one who was wrong, how do you like them to make it up with you?',
        ph: { ar: 'اكتب براحتك…', en: 'Write it your way…' }
    },

    /* ---------- 5. ذوقي وتفضيلاتي ---------- */

    {
        id: 'q17', g: 'taste', t: 'many', max: 3,
        ar: 'إيه نوع الموسيقى أو الأفلام أو المحتوى اللي بتحبه؟',
        en: 'What music, films or content do you like?',
        o: [
            { k: 'calm', ar: 'موسيقى هادية', en: 'Quiet music' },
            { k: 'loud', ar: 'موسيقى قوية', en: 'Loud music' },
            { k: 'romance', ar: 'أفلام رومانسية', en: 'Romantic films' },
            { k: 'action', ar: 'أفلام أكشن', en: 'Action films' },
            { k: 'series', ar: 'مسلسلات', en: 'Series' },
            { k: 'short', ar: 'محتوى قصير', en: 'Short videos' },
            { k: 'sport', ar: 'رياضة', en: 'Sport' },
            { k: 'books', ar: 'كتب', en: 'Books' }
        ]
    },
    {
        id: 'q18', g: 'taste', t: 'scale',
        ar: 'بتحب المفاجآت ولا تفضل تعرف كل حاجة قبلها؟',
        en: 'Do you like surprises, or would you rather know everything in advance?',
        lo: { ar: 'أفضل أعرف كل حاجة', en: 'I want to know everything' },
        hi: { ar: 'بحب المفاجآت', en: 'I like surprises' }
    },
    {
        id: 'q19', g: 'taste', t: 'open',
        ar: 'إيه أكتر حاجة نفسك تحققها أو تجربها الفترة الجاية؟',
        en: 'What do you most want to achieve or try in the near future?',
        ph: { ar: 'اكتب براحتك…', en: 'Write it your way…' }
    },
    {
        id: 'q20', g: 'taste', t: 'open',
        ar: 'إيه حاجة نفسك الناس القريبة منك تفهمها عن شخصيتك؟',
        en: 'What is one thing you wish the people close to you understood about you?',
        ph: { ar: 'اكتب براحتك…', en: 'Write it your way…' }
    }
];
