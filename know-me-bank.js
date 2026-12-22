/* ATHAR · Know Me - the questions

   The bank the plant uses for the first introduction. Fifty questions in five
   groups of ten, written in Yossif's own Egyptian Arabic: the twenty-five he
   wrote in the spec are kept word for word, the rest are in the same voice and
   the same register - short, spoken, nothing formal.

   Every question carries both languages, side by side, and every answer option
   too. Nothing is translated while the page runs: a switch picks the other
   string that is already here. What a person answers is never in this file and
   is never translated.

   Five answer shapes, as he asked:
     one    - pick one
     many   - pick several
     scale  - 1 to 5, with the two ends named
     open   - write it yourself
     story  - a situation, then pick what you would do
*/

window.ATHAR_KNOWME_GROUPS = [
    { k: 'self', ar: 'الشخصية وطريقة التفكير', en: 'You, and how you think' },
    { k: 'love', ar: 'الحب والاهتمام', en: 'Love and attention' },
    { k: 'fight', ar: 'الغيرة والخلافات', en: 'Jealousy and the fights' },
    { k: 'dream', ar: 'الأحلام والخيال', en: 'Dreams and imagination' },
    { k: 'memory', ar: 'الذكريات والتفضيلات', en: 'Memories and what you like' }
];

window.ATHAR_KNOWME_BANK = [

    /* ---------- 1. الشخصية وطريقة التفكير ---------- */

    {
        id: 'self-1', g: 'self', t: 'one',
        ar: 'لما تكون متضايق بتحب تتكلم ولا تفضل لوحدك؟',
        en: 'When something is bothering you, do you want to talk or be alone?',
        o: [
            { k: 'talk', ar: 'بحب أتكلم على طول', en: 'I want to talk right away' },
            { k: 'alone', ar: 'بحتاج وقت لوحدي الأول', en: 'I need some time alone first' },
            { k: 'depends', ar: 'حسب اللي مضايقني', en: 'Depends what it is' },
            { k: 'quiet', ar: 'بفضل أسكت ومش بقول', en: 'I go quiet and say nothing' }
        ]
    },
    {
        id: 'self-2', g: 'self', t: 'scale',
        ar: 'هل بتسامح بسرعة؟',
        en: 'Do you forgive quickly?',
        lo: { ar: 'بصعب عليا جداً', en: 'Very hard for me' },
        hi: { ar: 'بسامح على طول', en: 'I forgive right away' }
    },
    {
        id: 'self-3', g: 'self', t: 'one',
        ar: 'هل بتعرف تعبر عن زعلك؟',
        en: 'Can you say out loud that you are upset?',
        o: [
            { k: 'words', ar: 'أيوه بقولها بالكلام', en: 'Yes, I say it' },
            { k: 'face', ar: 'ببان على وشي وبس', en: 'It just shows on my face' },
            { k: 'ask', ar: 'بحتاج حد يسألني', en: 'Someone has to ask me first' },
            { k: 'never', ar: 'مبعرفش أعبّر خالص', en: 'I cannot put it into words at all' }
        ]
    },
    {
        id: 'self-4', g: 'self', t: 'one',
        ar: 'هل بتستنى الشخص التاني يبدأ الصلح؟',
        en: 'Do you wait for the other one to make the first move?',
        o: [
            { k: 'wait', ar: 'أيوه بستنى', en: 'Yes, I wait' },
            { k: 'start', ar: 'لأ، ببدأ أنا', en: 'No, I start' },
            { k: 'who', ar: 'حسب مين غلط', en: 'Depends who was wrong' },
            { k: 'both', ar: 'بنبدأ الاتنين تقريباً في نفس الوقت', en: 'We both start, more or less at once' }
        ]
    },
    {
        id: 'self-5', g: 'self', t: 'one',
        ar: 'هل بتفضل المواجهة ولا تجنب المشاكل؟',
        en: 'Would you rather face a problem or avoid it?',
        o: [
            { k: 'face', ar: 'بواجه على طول', en: 'I face it right away' },
            { k: 'cool', ar: 'بستنى لحد ما تهدى وبعدين أتكلم', en: 'I wait for it to cool down, then talk' },
            { k: 'avoid', ar: 'بجرّب أتجنب', en: 'I try to avoid it' },
            { k: 'depends', ar: 'حسب الموقف', en: 'Depends on the moment' }
        ]
    },
    {
        id: 'self-6', g: 'self', t: 'open',
        ar: 'إيه الحاجة اللي بتخليك تحس إن حد فاهمك؟',
        en: 'What makes you feel that someone really understands you?',
        ph: { ar: 'اكتب براحتك…', en: 'In your own words…' }
    },
    {
        id: 'self-7', g: 'self', t: 'one',
        ar: 'لما حد يزعل منك، أول حاجة بتعملها إيه؟',
        en: 'When someone is upset with you, what is the first thing you do?',
        o: [
            { k: 'ask', ar: 'بسأله مالك', en: 'I ask what is wrong' },
            { k: 'space', ar: 'بسيبه ياخد مساحة', en: 'I give them space' },
            { k: 'fix', ar: 'بحاول أصلّح على طول', en: 'I try to fix it straight away' },
            { k: 'wait', ar: 'بستنى هو يقول', en: 'I wait for them to say it' }
        ]
    },
    {
        id: 'self-8', g: 'self', t: 'many', max: 3,
        ar: 'إيه اللي بيهدّيك لما تكون مش قادر؟',
        en: 'What calms you down when it all gets too much?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'talk', ar: 'الكلام مع حد', en: 'Talking to someone' },
            { k: 'alone', ar: 'أقعد لوحدي', en: 'Being alone' },
            { k: 'walk', ar: 'أمشي', en: 'Walking' },
            { k: 'music', ar: 'موسيقى', en: 'Music' },
            { k: 'hug', ar: 'حد يحضني', en: 'A hug' },
            { k: 'pray', ar: 'أصلي', en: 'Praying' },
            { k: 'sleep', ar: 'أنام', en: 'Sleeping' }
        ]
    },
    {
        id: 'self-9', g: 'self', t: 'scale',
        ar: 'قد إيه بتحب تخطط قبل أي حاجة؟',
        en: 'How much do you plan before anything?',
        lo: { ar: 'بعيشها عشوائي', en: 'I take it as it comes' },
        hi: { ar: 'كل حاجة متخططة', en: 'Everything is planned' }
    },
    {
        id: 'self-10', g: 'self', t: 'story',
        ar: 'صاحبك قال حاجة ضايقتك قدام الناس.',
        en: 'A friend said something that hurt you, in front of everyone.',
        o: [
            { k: 'now', ar: 'بقوله على طول قدامهم', en: 'I say it right there' },
            { k: 'later', ar: 'بسكت وبقوله بعدين لوحدنا', en: 'I stay quiet, then tell them later, alone' },
            { k: 'laugh', ar: 'بضحك وبسيبها تعدي', en: 'I laugh it off' },
            { k: 'show', ar: 'بزعل وببان عليّا', en: 'I get quiet and it shows' }
        ]
    },

    /* ---------- 2. الحب والاهتمام ---------- */

    {
        id: 'love-1', g: 'love', t: 'one',
        ar: 'إيه أكتر حاجة بتحسسك إنك محبوب؟',
        en: 'What makes you feel most loved?',
        o: [
            { k: 'ask', ar: 'إنه يسأل عليّ', en: 'That they check on me' },
            { k: 'details', ar: 'إنه يفتكر تفاصيل صغيرة', en: 'That they remember the small things' },
            { k: 'there', ar: 'إنه يبقى موجود وقت الزنقة', en: 'That they are there when it is hard' },
            { k: 'words', ar: 'إنه يقولها بالكلام', en: 'That they say it out loud' }
        ]
    },
    {
        id: 'love-2', g: 'love', t: 'one',
        ar: 'بتحب المفاجآت ولا الاهتمام اليومي؟',
        en: 'Do you want surprises, or attention every day?',
        o: [
            { k: 'surprise', ar: 'مفاجآت', en: 'Surprises' },
            { k: 'daily', ar: 'اهتمام كل يوم', en: 'Attention every day' },
            { k: 'both', ar: 'الاتنين', en: 'Both' },
            { k: 'shape', ar: 'مش مهم الشكل، المهم إنه يبان', en: 'The shape does not matter, that it shows does' }
        ]
    },
    {
        id: 'love-3', g: 'love', t: 'one',
        ar: 'هل بتحب الكلام الحلو ولا الأفعال؟',
        en: 'Sweet words, or things done?',
        o: [
            { k: 'words', ar: 'الكلام', en: 'Words' },
            { k: 'acts', ar: 'الأفعال', en: 'Actions' },
            { k: 'both', ar: 'الاتنين على حسب اليوم', en: 'Both, depending on the day' },
            { k: 'hard', ar: 'صراحة مش بعرف أستقبل الاتنين', en: 'Honestly I find both hard to take in' }
        ]
    },
    {
        id: 'love-4', g: 'love', t: 'open',
        ar: 'إيه تصرف صغير ممكن يفرحك جداً؟',
        en: 'What small thing can make you very happy?',
        ph: { ar: 'حاجة صغيرة خالص…', en: 'Something really small…' }
    },
    {
        id: 'love-5', g: 'love', t: 'scale',
        ar: 'بتحب الشخص يسأل عليك كتير ولا يسيب لك مساحة؟',
        en: 'Do you want them checking on you a lot, or leaving you room?',
        lo: { ar: 'سيب لي مساحة', en: 'Leave me room' },
        hi: { ar: 'اسأل عليّ على طول', en: 'Check on me all the time' }
    },
    {
        id: 'love-6', g: 'love', t: 'many', max: 3,
        ar: 'إيه اللي بتحس إنه "اهتمام" بالنسبة لك؟',
        en: 'What counts as attention, for you?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'text', ar: 'رسالة في نص اليوم', en: 'A message in the middle of the day' },
            { k: 'eat', ar: 'يسأل عن أكلي', en: 'Asking if I ate' },
            { k: 'date', ar: 'يفتكر ميعاد مهم', en: 'Remembering something that matters' },
            { k: 'ready', ar: 'يجهزلي حاجة من غير ما أطلب', en: 'Getting me something without being asked' },
            { k: 'listen', ar: 'يسمعني من غير ما يقاطعني', en: 'Listening without cutting me off' }
        ]
    },
    {
        id: 'love-7', g: 'love', t: 'story',
        ar: 'هو/هي كان تعبان النهاردة ومش قادر يتكلم.',
        en: 'They had a hard day and cannot really talk.',
        o: [
            { k: 'sit', ar: 'بقعد جنبه وأسكت', en: 'I sit next to them and stay quiet' },
            { k: 'talk', ar: 'بحاول أتكلم وأطمنه', en: 'I try to talk and reassure them' },
            { k: 'make', ar: 'بجهزله حاجة', en: 'I make them something' },
            { k: 'space', ar: 'بسيبه وأبعتله رسالة', en: 'I leave them be and send a message' }
        ]
    },
    {
        id: 'love-8', g: 'love', t: 'scale',
        ar: 'قد إيه مهم عندك إنه يقول "بحبك" بالكلام؟',
        en: 'How much does hearing "I love you" out loud matter to you?',
        lo: { ar: 'مش مهم', en: 'Not important' },
        hi: { ar: 'مهم جداً', en: 'Very important' }
    },
    {
        id: 'love-9', g: 'love', t: 'open',
        ar: 'إزاي بتحب حد يطمنك لما تكون قلقان؟',
        en: 'How do you want to be reassured when you are worried?',
        ph: { ar: 'اكتب اللي بيهديك…', en: 'What would steady you…' }
    },
    {
        id: 'love-10', g: 'love', t: 'one',
        ar: 'لما تجيب هدية، بتفكر في إيه الأول؟',
        en: 'When you give a gift, what are you thinking about first?',
        o: [
            { k: 'like', ar: 'إنها تعجبه', en: 'That they will like it' },
            { k: 'keep', ar: 'إنها تفضل معاه', en: 'That they will keep it' },
            { k: 'show', ar: 'إنها تبان حب', en: 'That it shows love' },
            { k: 'surprise', ar: 'إنها تكون مفاجأة', en: 'That it is a surprise' }
        ]
    },

    /* ---------- 3. الغيرة والخلافات ---------- */

    {
        id: 'fight-1', g: 'fight', t: 'one',
        ar: 'لما تغير بتتكلم ولا بتسكت؟',
        en: 'When you are jealous, do you say it or go quiet?',
        o: [
            { k: 'talk', ar: 'بتكلم على طول', en: 'I say it right away' },
            { k: 'think', ar: 'بسكت وبحاول أفهم', en: 'I go quiet and try to work it out' },
            { k: 'quiet', ar: 'بسكت خالص', en: 'I say nothing at all' },
            { k: 'joke', ar: 'بحاول أهزر وأغيّر الموضوع', en: 'I joke and change the subject' }
        ]
    },
    {
        id: 'fight-2', g: 'fight', t: 'open',
        ar: 'إيه أكتر حاجة ممكن تضايقك؟',
        en: 'What upsets you most?',
        ph: { ar: 'اكتبها زي ما هي…', en: 'Say it plainly…' }
    },
    {
        id: 'fight-3', g: 'fight', t: 'scale',
        ar: 'هل الاعتذار مهم عندك حتى لو المشكلة بسيطة؟',
        en: 'Does an apology matter to you, even when the problem is small?',
        lo: { ar: 'مش لازم', en: 'Not needed' },
        hi: { ar: 'مهم جداً', en: 'Very important' }
    },
    {
        id: 'fight-4', g: 'fight', t: 'one',
        ar: 'لما تتخانق بتحتاج وقت تهدى؟',
        en: 'When you argue, do you need time to calm down?',
        o: [
            { k: 'time', ar: 'أيوه لازم وقت', en: 'Yes, I need time' },
            { k: 'now', ar: 'لأ، بحب نخلص على طول', en: 'No, I want it settled now' },
            { k: 'depends', ar: 'حسب الخناقة', en: 'Depends on the fight' },
            { k: 'alone', ar: 'بهدى لوحدي وبعدين برجع', en: 'I calm down alone, then come back' }
        ]
    },
    {
        id: 'fight-5', g: 'fight', t: 'open',
        ar: 'إيه أكتر حاجة بتخليك تحس إن الطرف التاني مش فاهمك؟',
        en: 'What makes you feel the other one does not get you?',
        ph: { ar: 'اكتب الموقف…', en: 'The moment itself…' }
    },
    {
        id: 'fight-6', g: 'fight', t: 'many', max: 3,
        ar: 'إيه اللي بيكبّر الخناقة عندك؟',
        en: 'What makes a fight bigger for you?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'silence', ar: 'إنه يسكت', en: 'When they go silent' },
            { k: 'done', ar: 'إنه يقول "خلاص"', en: 'When they say "whatever"' },
            { k: 'old', ar: 'إنه يفتكر حاجات قديمة', en: 'When old things get brought up' },
            { k: 'others', ar: 'إنه يحكي لحد تاني', en: 'When they tell someone else' },
            { k: 'leave', ar: 'إنه يمشي', en: 'When they walk out' }
        ]
    },
    {
        id: 'fight-7', g: 'fight', t: 'story',
        ar: 'خناقة بينكم وانت شايف إنك مش غلطان.',
        en: 'You are in a fight and you are sure you are not the one at fault.',
        o: [
            { k: 'wait', ar: 'بستنى هو يبدأ', en: 'I wait for them to start' },
            { k: 'go', ar: 'بروح أكلمه', en: 'I go and talk to them' },
            { k: 'message', ar: 'براسله رسالة', en: 'I send a message' },
            { k: 'small', ar: 'ببعت حاجة صغيرة، أغنية أو ذكرى', en: 'I send something small, a song or a memory' }
        ]
    },
    {
        id: 'fight-8', g: 'fight', t: 'scale',
        ar: 'قد إيه بتقدر تسيب الخناقة وتكمل يومك؟',
        en: 'How well can you leave a fight and get on with your day?',
        lo: { ar: 'مش بعرف خالص', en: 'Not at all' },
        hi: { ar: 'بعديها بسهولة', en: 'Easily' }
    },
    {
        id: 'fight-9', g: 'fight', t: 'one',
        ar: 'لما حد بيزعل منك، إيه أصعب حاجة عندك؟',
        en: 'When someone is upset with you, what is hardest?',
        o: [
            { k: 'sorry', ar: 'إني أعتذر', en: 'Saying sorry' },
            { k: 'know', ar: 'إني أعرف إنه زعلان أصلاً', en: 'Knowing they were upset at all' },
            { k: 'say', ar: 'إني أقول اللي جوايا', en: 'Saying what is inside me' },
            { k: 'hear', ar: 'إني أسمع كلام يجرح', en: 'Hearing something that stings' }
        ]
    },
    {
        id: 'fight-10', g: 'fight', t: 'story',
        ar: 'هو/هي قال "مش عايز أتكلم دلوقتي".',
        en: 'They said: "I do not want to talk right now."',
        o: [
            { k: 'angry', ar: 'بفهم إنه زعلان مني', en: 'I hear that they are upset with me' },
            { k: 'time', ar: 'بفهم إنه محتاج وقت وبس', en: 'I hear that they just need time' },
            { k: 'away', ar: 'بحس إنه بيبعد عني', en: 'I feel them pulling away' },
            { k: 'again', ar: 'بسأله تاني بعد شوية', en: 'I ask again a bit later' }
        ]
    },

    /* ---------- 4. الأحلام والخيال ---------- */

    {
        id: 'dream-1', g: 'dream', t: 'open',
        ar: 'تخيل يوم مثالي مع الشخص اللي بتحبه، هيكون عامل إزاي؟',
        en: 'Picture a perfect day with the person you love. What does it look like?',
        ph: { ar: 'من الصبح لبالليل…', en: 'From morning to night…' }
    },
    {
        id: 'dream-2', g: 'dream', t: 'open',
        ar: 'نفسك تسافروا فين؟',
        en: 'Where do you want to travel together?',
        ph: { ar: 'مكان واحد يكفي…', en: 'One place is enough…' }
    },
    {
        id: 'dream-3', g: 'dream', t: 'one',
        ar: 'إيه الهدية اللي ممكن تفضل فاكرها طول عمرك؟',
        en: 'Which gift would you remember for the rest of your life?',
        o: [
            { k: 'made', ar: 'حاجة هو عملها بإيده', en: 'Something they made with their hands' },
            { k: 'pricey', ar: 'حاجة غالية', en: 'Something expensive' },
            { k: 'wanted', ar: 'حاجة كنت عايزها من زمان', en: 'Something I wanted for ages' },
            { k: 'normal', ar: 'مفاجأة في يوم عادي', en: 'A surprise on an ordinary day' }
        ]
    },
    {
        id: 'dream-4', g: 'dream', t: 'open',
        ar: 'إيه الحلم اللي نفسك تحققوه مع بعض؟',
        en: 'What is a dream you want the two of you to reach together?',
        ph: { ar: 'اكتبه…', en: 'Write it…' }
    },
    {
        id: 'dream-5', g: 'dream', t: 'many', max: 3,
        ar: 'تخيل شخصية أحلامك، إيه أهم صفاتها؟',
        en: 'The person of your dreams: what matters most in them?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'kind', ar: 'طيبة', en: 'Kind' },
            { k: 'safe', ar: 'بتحسسني بالأمان', en: 'Makes me feel safe' },
            { k: 'laugh', ar: 'بتضحكني', en: 'Makes me laugh' },
            { k: 'understands', ar: 'بتفهمني من غير كلام', en: 'Understands me without words' },
            { k: 'ambition', ar: 'طموحة', en: 'Ambitious' },
            { k: 'calm', ar: 'هادية', en: 'Calm' },
            { k: 'people', ar: 'بتحب الناس', en: 'Loves people' }
        ]
    },
    {
        id: 'dream-6', g: 'dream', t: 'scale',
        ar: 'قد إيه بتحب ترسم خطة للمستقبل؟',
        en: 'How much do you like a plan for the future?',
        lo: { ar: 'عيش يومك', en: 'Live today' },
        hi: { ar: 'لازم نعرف كل حاجة', en: 'We should know everything' }
    },
    {
        id: 'dream-7', g: 'dream', t: 'story',
        ar: 'جات لك فرصة شغل في بلد تاني، وهو/هي مش عايز يسيب بلده.',
        en: 'A job comes up in another country. They do not want to leave home.',
        o: [
            { k: 'middle', ar: 'بناقش ونشوف حل وسط', en: 'We talk and find a middle way' },
            { k: 'refuse', ar: 'برفض الفرصة', en: 'I turn it down' },
            { k: 'both', ar: 'بقبل ونسافر سوا', en: 'I take it and we go together' },
            { k: 'alone', ar: 'بقبل وأسافر لوحدي مؤقتاً', en: 'I take it and go alone for a while' }
        ]
    },
    {
        id: 'dream-8', g: 'dream', t: 'open',
        ar: 'لو عندك يوم كامل من غير أي مسؤولية، هتعمله إيه؟',
        en: 'A whole day with nothing you have to do. What happens?',
        ph: { ar: 'يوم كامل…', en: 'A whole day…' }
    },
    {
        id: 'dream-9', g: 'dream', t: 'many', max: 3,
        ar: 'إيه الحاجات اللي نفسك تجربها لأول مرة؟',
        en: 'What do you want to try for the first time?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'abroad', ar: 'سفر برة', en: 'Travelling abroad' },
            { k: 'adventure', ar: 'حاجة فيها مغامرة', en: 'Something with a bit of danger' },
            { k: 'learn', ar: 'أتعلم حاجة جديدة', en: 'Learning something new' },
            { k: 'project', ar: 'مشروع سوا', en: 'A project together' },
            { k: 'party', ar: 'حفلة كبيرة', en: 'A big night' },
            { k: 'quiet', ar: 'يوم كامل في البيت هادي', en: 'A whole quiet day at home' }
        ]
    },
    {
        id: 'dream-10', g: 'dream', t: 'one',
        ar: 'لما تتخيل بيتكم بعدين، أهم حاجة فيه إيه؟',
        en: 'When you picture your home later, what matters most in it?',
        o: [
            { k: 'calm', ar: 'هدوء', en: 'Quiet' },
            { k: 'people', ar: 'ناس بتيجي وتطلع', en: 'People coming and going' },
            { k: 'smell', ar: 'ريحة أكل', en: 'The smell of food' },
            { k: 'made', ar: 'حاجة معمولة بإيديكم', en: 'Something the two of you made' }
        ]
    },

    /* ---------- 5. الذكريات والتفضيلات ---------- */

    {
        id: 'memory-1', g: 'memory', t: 'open',
        ar: 'بتحب إيه من الأغاني؟',
        en: 'What kind of songs do you love?',
        ph: { ar: 'مطرب، أغنية، أو نوع…', en: 'A singer, a song, a kind…' }
    },
    {
        id: 'memory-2', g: 'memory', t: 'one',
        ar: 'بتحب الخروجات الهادية ولا المغامرات؟',
        en: 'Quiet days out, or adventures?',
        o: [
            { k: 'quiet', ar: 'هادية', en: 'Quiet' },
            { k: 'adventure', ar: 'مغامرات', en: 'Adventures' },
            { k: 'mood', ar: 'الاتنين على حسب المزاج', en: 'Both, depending on the mood' },
            { k: 'who', ar: 'المهم اللي معايا', en: 'What matters is who is with me' }
        ]
    },
    {
        id: 'memory-3', g: 'memory', t: 'open',
        ar: 'إيه أكتر ذكرى بتحب تفتكرها؟',
        en: 'Which memory do you most like going back to?',
        ph: { ar: 'احكيها…', en: 'Tell it…' }
    },
    {
        id: 'memory-4', g: 'memory', t: 'one',
        ar: 'بتحب الصور ولا الفيديوهات ولا الرسائل المكتوبة؟',
        en: 'Photos, videos, or words written down?',
        o: [
            { k: 'photo', ar: 'صور', en: 'Photos' },
            { k: 'video', ar: 'فيديو', en: 'Videos' },
            { k: 'written', ar: 'رسائل مكتوبة', en: 'Written messages' },
            { k: 'voice', ar: 'صوت', en: 'Voice notes' }
        ]
    },
    {
        id: 'memory-5', g: 'memory', t: 'open',
        ar: 'إيه أكتر حاجة بتخليك تضحك؟',
        en: 'What makes you laugh the most?',
        ph: { ar: 'اكتبها…', en: 'Write it…' }
    },
    {
        id: 'memory-6', g: 'memory', t: 'many', max: 3,
        ar: 'إيه اللي بيفرّحك في يوم عادي؟',
        en: 'What makes an ordinary day good?',
        hint: { ar: 'اختار لحد ٣', en: 'Pick up to 3' },
        o: [
            { k: 'coffee', ar: 'قعدة على القهوة', en: 'Sitting over coffee' },
            { k: 'call', ar: 'مكالمة طويلة', en: 'A long call' },
            { k: 'surprise', ar: 'خروجة مفاجأة', en: 'Going out on a whim' },
            { k: 'food', ar: 'أكل بيته', en: 'Food someone cooked' },
            { k: 'film', ar: 'فيلم سوا', en: 'A film together' },
            { k: 'morning', ar: 'رسالة صباح الخير', en: 'A good morning message' }
        ]
    },
    {
        id: 'memory-7', g: 'memory', t: 'one',
        ar: 'إيه أحب وقت في اليوم بالنسبة لك؟',
        en: 'Your favourite time of day?',
        o: [
            { k: 'morning', ar: 'الصبح', en: 'Morning' },
            { k: 'afternoon', ar: 'العصر', en: 'Afternoon' },
            { k: 'night', ar: 'بالليل', en: 'Night' },
            { k: 'late', ar: 'بعد نص الليل', en: 'After midnight' }
        ]
    },
    {
        id: 'memory-8', g: 'memory', t: 'scale',
        ar: 'قد إيه بتحب تحكي عن يومك بالتفصيل؟',
        en: 'How much do you like telling your day in detail?',
        lo: { ar: 'اسألني وأنا أجاوب', en: 'Ask me and I will answer' },
        hi: { ar: 'بحكي كل حاجة', en: 'I tell everything' }
    },
    {
        id: 'memory-9', g: 'memory', t: 'story',
        ar: 'لقيتوا صورة قديمة ليكم سوا.',
        en: 'You find an old photo of the two of you.',
        o: [
            { k: 'send', ar: 'ببعتها له على طول', en: 'I send it straight away' },
            { k: 'tell', ar: 'بفتكر وأحكي', en: 'I remember out loud' },
            { k: 'save', ar: 'بحفظها', en: 'I save it somewhere safe' },
            { k: 'hang', ar: 'بعلّقها في مكان أشوفها فيه', en: 'I put it where I will see it' }
        ]
    },
    {
        id: 'memory-10', g: 'memory', t: 'open',
        ar: 'لو النبتة تعرف حاجة واحدة عنك، تحب تكون إيه؟',
        en: 'If the plant could know one thing about you, what should it be?',
        ph: { ar: 'حاجة واحدة بس…', en: 'Just one thing…' }
    }
];
