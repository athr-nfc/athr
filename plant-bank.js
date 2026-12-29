/* ATHAR · the plant's own material

   Everything the plant knows how to say, ask and suggest, written out by hand.
   Nothing here is generated at runtime and nothing here is a model's answer:
   a trait is bound to an answer, a suggestion is bound to a trait, and a
   conflict branch is bound to a cause. That is the only reason the promise
   "the other one will never know" is true rather than wished for.

   Arabic first in his voice - short, spoken, Egyptian. English beside it.
*/

window.ATHAR_PLANT = {

    /* ---------- 1. what an answer means ---------- */

    /* qid:optionKey -> trait. A trait is a preference the plant may act on.
       Only the owner of the answers ever sees these, and only as sentences. */
    traits: {
        'self-1:talk': { t: 'needsToTalk', ar: 'لما تكون متضايق بتحب تتكلم', en: 'You like to talk it out when something is wrong' },
        'self-1:alone': { t: 'needsSpace', ar: 'لما تكون متضايق بتحتاج وقت لوحدك', en: 'You need time alone when something is wrong' },
        'self-1:quiet': { t: 'needsSpace', ar: 'بتسكت لما تكون متضايق', en: 'You go quiet when something is wrong' },
        'self-2:4': { t: 'forgivesFast', ar: 'بتسامح بسرعة', en: 'You forgive quickly' },
        'self-2:5': { t: 'forgivesFast', ar: 'بتسامح على طول', en: 'You forgive easily' },
        'self-2:1': { t: 'holdsOn', ar: 'بصعب عليك تسامح', en: 'Forgiving is hard for you' },
        'self-2:2': { t: 'holdsOn', ar: 'محتاج وقت عشان تسامح', en: 'You need time to forgive' },
        'self-3:face': { t: 'showsNotSays', ar: 'زعلك بيبان على وشك قبل ما تقوله', en: 'Your upset shows before you say it' },
        'self-3:ask': { t: 'needsAsking', ar: 'بحتاج حد يسألك عشان تتكلم', en: 'You need to be asked before you talk' },
        'self-3:never': { t: 'needsAsking', ar: 'صعب عليك تعبّر بالكلام', en: 'Putting it into words is hard for you' },
        'self-4:wait': { t: 'waits', ar: 'بتستنى الطرف التاني يبدأ', en: 'You wait for the other one to start' },
        'self-4:start': { t: 'starts', ar: 'بتبدأ انت الأول', en: 'You start first' },
        'self-5:face': { t: 'facesIt', ar: 'بواجه على طول', en: 'You face things right away' },
        'self-5:avoid': { t: 'avoids', ar: 'بتجرّب تتجنب المشاكل', en: 'You try to avoid trouble' },
        'self-9:4': { t: 'planner', ar: 'بتحب تكون عارف الخطوة الجاية', en: 'You like to know the next step' },
        'self-9:5': { t: 'planner', ar: 'بتحب كل حاجة متخططة', en: 'You like everything planned' },
        'self-9:1': { t: 'spontaneous', ar: 'بتعيشها يوم بيوم', en: 'You take life as it comes' },
        'self-9:2': { t: 'spontaneous', ar: 'مش بتحب الخطط', en: 'You are not fond of plans' },

        'love-1:ask': { t: 'wantsChecking', ar: 'السؤال عليك بيفرق معاك', en: 'Being checked on matters to you' },
        'love-1:details': { t: 'wantsDetails', ar: 'التفاصيل الصغيرة بتفرق معاك', en: 'Small details matter to you' },
        'love-1:there': { t: 'wantsPresence', ar: 'الوجود وقت الزنقة هو الحب عندك', en: 'Being there when it is hard is love to you' },
        'love-1:words': { t: 'wantsWords', ar: 'الكلام الحلو بيفرق معاك', en: 'Words out loud matter to you' },
        'love-2:surprise': { t: 'wantsSurprise', ar: 'بتحب المفاجآت', en: 'You like surprises' },
        'love-2:daily': { t: 'wantsDaily', ar: 'بتحب الاهتمام اليومي', en: 'You like everyday attention' },
        'love-3:words': { t: 'wantsWords', ar: 'الكلام أهم من الأفعال عندك', en: 'Words land more than actions for you' },
        'love-3:acts': { t: 'wantsActs', ar: 'الأفعال أهم من الكلام عندك', en: 'Actions land more than words for you' },
        'love-5:4': { t: 'wantsChecking', ar: 'بتحب يسأل عليك كتير', en: 'You like being checked on often' },
        'love-5:5': { t: 'wantsChecking', ar: 'بتحب يسأل عليك على طول', en: 'You want to be checked on all the time' },
        'love-5:1': { t: 'needsRoom', ar: 'بتحب مساحتك', en: 'You want your own room' },
        'love-5:2': { t: 'needsRoom', ar: 'بتحب مساحة أكتر من السؤال', en: 'You want room more than questions' },
        'love-8:4': { t: 'wantsWords', ar: 'محتاج تسمع "بحبك" بالكلام', en: 'You need to hear it out loud' },
        'love-8:5': { t: 'wantsWords', ar: '"بحبك" بالكلام مهمة جداً عندك', en: 'Hearing it matters a lot to you' },
        'love-10:made': { t: 'valuesHandmade', ar: 'الحاجة اللي بتتعمل بإيد بتفرق معاك', en: 'Something made by hand means more to you' },

        'fight-1:talk': { t: 'saysJealousy', ar: 'بتقول لما تغير', en: 'You say it when you are jealous' },
        'fight-1:quiet': { t: 'hidesJealousy', ar: 'بتسكت لما تغير', en: 'You go quiet when you are jealous' },
        'fight-3:4': { t: 'needsApology', ar: 'الاعتذار مهم عندك', en: 'An apology matters to you' },
        'fight-3:5': { t: 'needsApology', ar: 'الاعتذار مهم جداً عندك', en: 'An apology matters a lot to you' },
        'fight-3:1': { t: 'noApologyNeeded', ar: 'مش محتاج اعتذار عشان تكمّل', en: 'You do not need an apology to move on' },
        'fight-4:time': { t: 'needsCooling', ar: 'بتحتاج وقت تهدى', en: 'You need time to cool down' },
        'fight-4:now': { t: 'needsNow', ar: 'بتحب تخلص الموضوع على طول', en: 'You want it settled right away' },
        'fight-4:alone': { t: 'needsCooling', ar: 'بتهدى لوحدك وبعدين بترجع', en: 'You cool down alone, then come back' },
        'fight-8:1': { t: 'carriesFights', ar: 'الخناقة بتفضل معاك', en: 'A fight stays with you' },
        'fight-8:2': { t: 'carriesFights', ar: 'بتاخد وقت عشان تعدي الخناقة', en: 'It takes you a while to get past a fight' },
        'fight-8:4': { t: 'movesOn', ar: 'بتعدي الخناقة بسرعة', en: 'You get past a fight quickly' },
        'fight-8:5': { t: 'movesOn', ar: 'بتعدي الخناقة بسهولة', en: 'You get past a fight easily' },
        'fight-9:sorry': { t: 'hardToApologise', ar: 'الاعتذار صعب عليك', en: 'Saying sorry is hard for you' },
        'fight-9:say': { t: 'hardToSay', ar: 'قول اللي جواك صعب عليك', en: 'Saying what is inside is hard for you' },
        'fight-10:angry': { t: 'readsSilence', ar: 'سكوته بيحسسك إنه زعلان منك', en: 'Their silence reads to you as being upset with you' },
        'fight-10:time': { t: 'readsSpace', ar: 'بتفهم إنه محتاج وقت', en: 'You read silence as needing time' },

        'dream-6:4': { t: 'planner', ar: 'بتحب خطة للمستقبل', en: 'You like a plan for the future' },
        'dream-6:5': { t: 'planner', ar: 'لازم تعرفوا كل حاجة عن المستقبل', en: 'You want the future mapped out' },
        'dream-6:1': { t: 'spontaneous', ar: 'بتفضل تعيشوا اللحظة', en: 'You would rather live the moment' },

        'memory-2:quiet': { t: 'quietOutings', ar: 'بتحب الخروجات الهادية', en: 'You like quiet days out' },
        'memory-2:adventure': { t: 'adventures', ar: 'بتحب المغامرات', en: 'You like adventures' },
        'memory-4:photo': { t: 'keepsPhotos', ar: 'الصور هي اللي بتفضل معاك', en: 'Photos are what stay with you' },
        'memory-4:written': { t: 'keepsWords', ar: 'الكلام المكتوب بيفضل معاك', en: 'Written words are what stay with you' },
        'memory-4:voice': { t: 'keepsVoice', ar: 'الصوت بيفضل معاك', en: 'Voices are what stay with you' },
        'memory-7:night': { t: 'nightPerson', ar: 'الليل وقتك', en: 'Night is your time' },
        'memory-7:morning': { t: 'morningPerson', ar: 'الصبح وقتك', en: 'Morning is your time' },
        'memory-8:4': { t: 'tellsDay', ar: 'بتحب تحكي عن يومك', en: 'You like telling your day' },
        'memory-8:5': { t: 'tellsDay', ar: 'بتحكي كل حاجة عن يومك', en: 'You tell your day in full' },
        'memory-8:1': { t: 'shortAnswers', ar: 'بتجاوب على قد السؤال', en: 'You answer as much as you are asked' }
    },

    /* scale answers are handled by the same table, with the number as the key */

    /* ---------- 2. the plant's voice ---------- */

    /* Lines are chosen by situation, never written at runtime. `noticed` is the
       plant's whole register: it says what it saw, then asks. It never claims to
       understand anyone. */
    voice: {
        morning: {
            ar: ['صباح الخير. النبتة صاحية قبلك.', 'النهاردة لسه فاضي، وعندي وقت.', 'صباح الفل. في حاجة صغيرة ممكن تفرّح حد النهاردة.'],
            en: ['Morning. The plant woke up before you.', 'Today is empty so far, and I have time.', 'Morning. There is one small thing that could make someone happy today.']
        },
        night: {
            ar: ['بالليل الدنيا بتبقى أهدى. لو في حاجة في دماغك، أنا سامع.', 'يومك خلص. لو حابب تحكي، أنا مش مستعجل.', 'النبتة بتنام متأخر زيك.'],
            en: ['Things are quieter at night. If something is on your mind, I am listening.', 'Your day is done. If you want to talk, I am not in a hurry.', 'The plant stays up late, like you.']
        },
        curious: {
            ar: ['في حاجة لاحظتها ومش متأكد منها.', 'عندي سؤال صغير، لو عندك دقيقة.', 'حاجة صغيرة عايز أفهمها.'],
            en: ['I noticed something and I am not sure about it.', 'A small question, if you have a minute.', 'One small thing I want to understand.']
        },
        sleepy: {
            ar: ['النبتة نعسانة شوية. مش مشكلة، هصحى.', 'الدنيا هادية النهاردة. خد نفسك.', 'أنا هنا، بس بطيئة شوية.'],
            en: ['The plant is a little sleepy. Not a problem, I will wake up.', 'It is quiet today. Take a breath.', 'I am here, just slow today.']
        },
        proud: {
            ar: ['شوفتوا عملتوا إيه النهاردة؟', 'الفرع ده كبر شوية. مش من كلامي، من فعلكم.', 'فخور بيكم، بجد.'],
            en: ['Did you see what you did today?', 'This branch grew a little. Not from my words, from yours.', 'Proud of you two, honestly.']
        },
        gentleSad: {
            ar: ['في حاجة تقيلة شوية في الأوضة. مش لازم نتكلم دلوقتي.', 'الغصن الرمادي واقف. مش عايز أزن على حد.', 'لو النهاردة مش يوم كويس، ده عادي.'],
            en: ['Something is a bit heavy in the room. We do not have to talk now.', 'The grey branch is standing there. I am not going to nag anyone.', 'If today is not a good day, that is fine.']
        },
        needsAttention: {
            ar: ['أنا هنا. مش بطلب حاجة، بس قلت أعرفكم.', 'الوردة وحشتني، وبس.', 'لو فاضي دقيقة، أنا موجودة.'],
            en: ['I am here. Not asking for anything, just saying so.', 'I missed you two, that is all.', 'If you have a minute, I am around.']
        },
        noticedLine: {
            ar: ['لاحظت إن {thing}. صح؟', 'خدت بالي إن {thing}. مش متأكد.', 'في حاجة لاحظتها: {thing}.'],
            en: ['I noticed that {thing}. Right?', 'I picked up that {thing}. I might be wrong.', 'One thing I noticed: {thing}.']
        },
        afterConflict: {
            ar: ['الكلام اللي قلته هنا مش هيروح لحد.', 'مش هطلب منك تعتذر. بس لو عايز، أنا هنا.', 'خلاص، ده بيني وبينك.'],
            en: ['What you said here goes nowhere.', 'I will not ask you to apologise. But if you want to, I am here.', 'That stays between us.']
        },
        notThis: {
            ar: ['تمام، سيبها.', 'مفيش مشكلة، مش هنعملها.', 'خلاص، بلاش دي.'],
            en: ['Fine, leave it.', 'No problem, we skip it.', 'Okay, not this one.']
        }
    },

    /* ---------- 3. what the plant may suggest ---------- */

    /* A suggestion is one small thing, bound to one trait of the person it is
       given to. It never mentions the other one's words, and it never says why
       it appeared. `family` links a suggestion to a conflict family without
       carrying anything from the complaint itself. */
    suggestions: {
        wantsWords: [
            { id: 'words-1', ar: 'قولها بالكلام النهاردة. حاجة واحدة بس، مش خطبة.', en: 'Say it out loud today. One line, not a speech.' },
            { id: 'words-2', ar: 'ابعت رسالة فيها حاجة انت بتحبها فيه بالظبط، مش "بحبك" وبس.', en: 'Send one line naming something specific you love about them, not just "love you".' },
            { id: 'words-3', ar: 'قول حاجة كنت خايف تقولها. النبتة مش هتسمع.', en: 'Say the thing you have been shy about. The plant is not listening.' }
        ],
        wantsActs: [
            { id: 'acts-1', ar: 'اعمل حاجة صغيرة هو بيحبها، من غير ما تقول إنك عملتها.', en: 'Do one small thing they like, without announcing it.' },
            { id: 'acts-2', ar: 'جهّز له حاجة النهاردة، أي حاجة. الفعل بيوصل أسرع من الكلام.', en: 'Get them something today, anything. Actions arrive faster than words.' },
            { id: 'acts-3', ar: 'خد منه حاجة مضايقاه من غير ما يسأل.', en: 'Take one thing off their plate without being asked.' }
        ],
        wantsChecking: [
            { id: 'check-1', ar: 'اسأل عليه النهاردة في نص اليوم. مش عشان حاجة، عشان هو.', en: 'Check on them mid-day today. Not about anything, about them.' },
            { id: 'check-2', ar: 'ابعت رسالة قصيرة تسأل عن يومه، واسمع الرد للآخر.', en: 'Send a short message asking about their day, and hear the answer to the end.' },
            { id: 'check-3', ar: 'افتكر حاجة قالها قبل كده واسأله عنها.', en: 'Remember something they said before and ask about it.' }
        ],
        needsRoom: [
            { id: 'room-1', ar: 'سيبه النهاردة من غير أسئلة. الوجود لوحده كفاية.', en: 'Leave them be today, no questions. Being there is enough.' },
            { id: 'room-2', ar: 'لو حسيت إنه ساكت، متسألوش "مالك". اقعد جنبه.', en: 'If they go quiet, do not ask "what is wrong". Just sit with them.' },
            { id: 'room-3', ar: 'قول له إنك موجود لو احتاج، وسيبه.', en: 'Say you are there if they need you, then leave it.' }
        ],
        wantsSurprise: [
            { id: 'surprise-1', ar: 'اعمل حاجة مش متوقعة النهاردة. صغيرة، بس مش من الروتين.', en: 'Do something unexpected today. Small, but not the routine.' },
            { id: 'surprise-2', ar: 'خدله حتة من يومه واعملها مفاجأة.', en: 'Take a piece of their day and turn it into a surprise.' },
            { id: 'surprise-3', ar: 'ابعتله حاجة من غير مناسبة.', en: 'Send them something for no occasion.' }
        ],
        wantsDetails: [
            { id: 'details-1', ar: 'افتكر تفصيلة صغيرة قالها، وقولها له.', en: 'Remember a small detail they mentioned, and bring it up.' },
            { id: 'details-2', ar: 'اكتب حاجة انت فاكرها عنه بالظبط.', en: 'Write down one thing you remember exactly about them.' }
        ],
        quietOutings: [
            { id: 'quiet-1', ar: 'اقترح حاجة هادية النهاردة، مش مكان زحمة.', en: 'Suggest something quiet today, not a crowded place.' },
            { id: 'quiet-2', ar: 'قعدة صغيرة من غير موبايلات.', en: 'One small sit-down with no phones.' }
        ],
        adventures: [
            { id: 'adv-1', ar: 'اعمل حاجة جديدة انتوا الاتنين ما عملتوهاش.', en: 'Do one thing the two of you have never done.' },
            { id: 'adv-2', ar: 'اخرجوا من الطريق المعتاد النهاردة.', en: 'Take the unusual route today.' }
        ],
        keepsWords: [
            { id: 'keep-1', ar: 'اكتب حاجة صغيرة النهاردة، وسيبها في المكان اللي بتقراه.', en: 'Write one small thing today and leave it where they will find it.' }
        ],
        keepsPhotos: [
            { id: 'photo-1', ar: 'خد صورة النهاردة، أي حاجة صغيرة.', en: 'Take one photo today, of anything small.' }
        ],
        tellsDay: [
            { id: 'day-1', ar: 'احكي حاجة من يومك النهاردة، حتى لو تافهة.', en: 'Tell one thing from your day, even if it is nothing.' }
        ],
        needsApology: [
            { id: 'sorry-1', ar: 'لو في حاجة صغيرة معلقة، كلمة واحدة تحلها.', en: 'If something small is hanging, one word settles it.' }
        ],
        hardToApologise: [
            { id: 'sorry-2', ar: 'مش لازم تقول "آسف". قول "كنت عايزك تعرف حاجة".', en: 'You do not have to say sorry. Try "I wanted you to know something".' }
        ],
        planner: [
            { id: 'plan-1', ar: 'خطّطوا حاجة صغيرة النهاردة. حاجة واحدة بس.', en: 'Plan one small thing today. Just one.' }
        ],
        spontaneous: [
            { id: 'spont-1', ar: 'متعملوش خطة النهاردة. شوفوا اليوم هيمشي فين.', en: 'No plan today. See where it goes.' }
        ]
    },

    /* when nothing has come from the other side yet: a plain small thing, with
       no claim that it was chosen for anyone */
    generic: [
        { id: 'gen-1', ar: 'قول حاجة حلوة النهاردة، أي حاجة صغيرة.', en: 'Say one good thing today, anything small.' },
        { id: 'gen-2', ar: 'افتكر حاجة حصلت بينكم وضحكتوا، وقولها.', en: 'Bring up something that made you both laugh.' },
        { id: 'gen-3', ar: 'اسأل عن يومه، واسمع للآخر.', en: 'Ask about their day, and hear it to the end.' },
        { id: 'gen-4', ar: 'اعمل حاجة صغيرة توفر عليه، من غير ما تقول.', en: 'Do one small thing that saves them effort, and do not mention it.' }
    ],

    /* ---------- 4. conflict mode ---------- */

    conflict: {
        openers: {
            ar: ['مالك النهارده؟', 'فيه حاجة مضايقاك؟', 'متخانقين؟', 'حابب تحكيلي حصل إيه؟'],
            en: ['What is wrong today?', 'Is something bothering you?', 'Are you two fighting?', 'Do you want to tell me what happened?']
        },
        causes: {
            ar: ['حسيت إنه مش مهتم بيا', 'قال حاجة ضايقتني', 'حصل سوء تفاهم', 'حاسس إني مش مقدر', 'الغيرة', 'مش عارف أوصف السبب', 'سبب تاني، هكتبه بنفسي'],
            en: ['I felt they were not paying attention', 'They said something that hurt', 'It was a misunderstanding', 'I feel unappreciated', 'Jealousy', 'I cannot put my finger on it', 'Something else, I will write it']
        },
        /* one branch per cause; each branch is a few questions that narrow it
           down without asking the person to justify themselves */
        branches: {
            attention: {
                ar: ['هل ده حصل مرة واحدة ولا بيتكرر؟', 'حاولت تتكلم في الموضوع قبل كده؟', 'محتاج اهتمام أكتر، ولا محتاجه يفهمك بس؟'],
                en: ['Did this happen once, or does it keep happening?', 'Have you tried talking about it before?', 'Do you need more attention, or do you need them to understand?'],
                options: {
                    ar: [['مرة واحدة', 'بيتكرر', 'مش عارف'], ['أيوه اتكلمت', 'لأ، خفت', 'حاولت بس منفعش'], ['اهتمام أكتر', 'يفهمني بس', 'الاتنين']],
                    en: [['Once', 'It keeps happening', 'Not sure'], ['Yes I did', 'No, I was afraid', 'I tried and it did not work'], ['More attention', 'Just to be understood', 'Both']]
                },
                family: 'attention'
            },
            words: {
                ar: ['الكلمة نفسها هي اللي وجعتك، ولا الطريقة؟', 'قالها قدام حد؟', 'لسه فاكرها دلوقتي؟'],
                en: ['Was it the words, or the way they were said?', 'Did they say it in front of someone?', 'Is it still with you now?'],
                options: {
                    ar: [['الكلمة', 'الطريقة', 'الاتنين'], ['أيوه قدام الناس', 'لأ، بينا'], ['أيوه لسه', 'خفّت', 'نسيتها وشكلي مش ناسيها']],
                    en: [['The words', 'The way', 'Both'], ['Yes, in front of people', 'No, just us'], ['Yes, still', 'It faded', 'I forgot it and clearly did not']]
                },
                family: 'words'
            },
            misunderstanding: {
                ar: ['انت فاهم اللي حصل غلط، ولا هو؟', 'فيه حاجة قلتها وطلعت غلط؟', 'لو شرحت له دلوقتي، هتوصل؟'],
                en: ['Did you read it wrong, or did they?', 'Is there something you said that came out wrong?', 'If you explained now, would it land?'],
                options: {
                    ar: [['أنا فاهم غلط', 'هو فاهم غلط', 'الاتنين'], ['أيوه، كلمة طلعت غلط', 'لأ', 'مش متأكد'], ['هيوصل', 'مش دلوقتي', 'مش عارف']],
                    en: [['I read it wrong', 'They did', 'Both'], ['Yes, one word came out wrong', 'No', 'Not sure'], ['It would land', 'Not now', 'I do not know']]
                },
                family: 'understanding'
            },
            unappreciated: {
                ar: ['مش مقدر في إيه بالظبط؟', 'قلت لحد؟', 'لو حد شاف اللي بتعمله، ده هيفرق؟'],
                en: ['What exactly goes unappreciated?', 'Have you said it to anyone?', 'If someone saw what you do, would that change it?'],
                options: {
                    ar: [['حاجات بعملها كل يوم', 'حاجات كبيرة عملتها', 'اللي أنا فيه'], ['لأ', 'قلت لحد قريب', 'قلت له وهو مش واخد باله'], ['أيوه', 'شوية', 'مش محتاج حد يشوف']],
                    en: [['Things I do daily', 'Big things I did', 'Who I am'], ['No', 'To someone close', 'To them, and it did not land'], ['Yes', 'A little', 'I do not need an audience']]
                },
                family: 'attention'
            },
            jealousy: {
                ar: ['الغيرة من حد معين ولا من موقف؟', 'قلت له؟', 'الغيرة دي بتخليك تعمل إيه؟'],
                en: ['Is it about a person, or a situation?', 'Did you say it?', 'What does the jealousy make you do?'],
                options: {
                    ar: [['حد معين', 'موقف', 'مش عارف'], ['أيوه', 'لأ', 'قلت بطريقة مش واضحة'], ['بسكت', 'بسأل', 'ببعد']],
                    en: [['A person', 'A situation', 'Not sure'], ['Yes', 'No', 'I said it badly'], ['I go quiet', 'I ask', 'I pull away']]
                },
                family: 'trust'
            },
            unknown: {
                ar: ['لو مش عارف توصفه، حاسس بيه فين؟', 'من امتى؟', 'النهاردة ولا من أيام؟'],
                en: ['If you cannot name it, where do you feel it?', 'Since when?', 'Today, or has it been days?'],
                options: {
                    ar: [['في صدري', 'في دماغي', 'في البيت', 'مش عارف'], ['النهاردة', 'كام يوم', 'أسبوع أو أكتر'], ['النهاردة', 'من أيام', 'مش عارف']],
                    en: [['In my chest', 'In my head', 'In the house', 'I do not know'], ['Today', 'A few days', 'A week or more'], ['Today', 'Days', 'I do not know']]
                },
                family: 'unknown'
            }
        },
        /* what the plant offers at the end, always a choice, never a demand */
        closers: {
            ar: ['تحب نعمل إيه دلوقتي؟', 'عايز تكمّل كلام، ولا تسيبها هنا؟'],
            en: ['What do you want to do now?', 'Do you want to keep talking, or leave it here?']
        },
        options: {
            ar: ['سيبه هنا وخلاص', 'عايز أفهم إيه اللي فيا', 'عايز أعرف أتكلم إزاي'],
            en: ['Leave it here', 'I want to understand what is in me', 'I want to know how to talk about it']
        }
    },

    /* ---------- 5. break the wall ---------- */

    wall: {
        questions: {
            ar: ['مستعد تبدأ الكلام؟', 'نفسك ترجعوا كويسين؟', 'فيه حاجة نفسك تقولها بس مش عارف تبدأ؟', 'شايف إن الاعتذار معناه إنك خسرت؟'],
            en: ['Are you ready to start talking?', 'Do you want things to be good again?', 'Is there something you want to say but cannot start?', 'Does apologising feel like losing to you?']
        },
        answers: {
            ar: [['أيوه', 'لأ', 'مش دلوقتي'], ['أيوه', 'مش متأكد', 'لأ'], ['أيوه', 'شوية', 'لأ'], ['أيوه', 'لأ', 'مش عارف']],
            en: [['Yes', 'No', 'Not now'], ['Yes', 'Not sure', 'No'], ['Yes', 'A little', 'No'], ['Yes', 'No', 'I do not know']]
        },
        bothReady: {
            ar: 'يمكن انتوا الاتنين مستنيين نفس الخطوة، بس محدش عايز يبدأ. إيه رأيكم نجرب نكسر الصمت؟',
            en: 'You may both be waiting for the same step, and neither wants to start. Shall we try breaking the silence?'
        },
        challenges: {
            ar: ['قول حاجة لسه بتحبها في التاني.', 'اعترف بحاجة كان ممكن تتصرف فيها بشكل أحسن.', 'اسأل التاني إيه اللي محتاجه منك.', 'ابدأ كلام من غير ما تحاول تثبت مين صح.'],
            en: ['Say one thing you still love about them.', 'Admit one thing you could have handled better.', 'Ask them what they need from you.', 'Start a conversation without proving who was right.']
        },
        noPressure: {
            ar: 'مفيش حد لازم يعتذر هنا. دي خطوة، مش حكم.',
            en: 'Nobody has to apologise here. This is a step, not a verdict.'
        }
    },

    /* ---------- 6. daily connection ---------- */

    daily: [
        { id: 'd1', c: 'future', ar: 'إيه أكتر حاجة نفسك نعملها سوا؟', en: 'What do you most want us to do together?' },
        { id: 'd2', c: 'memory', ar: 'إيه موقف بينا نفسك تعيشه تاني؟', en: 'Which moment between us would you live again?' },
        { id: 'd3', c: 'tender', ar: 'إيه حاجة صغيرة بتفرحك ومش بقولها لك كتير؟', en: 'What small thing makes you happy that I rarely hear about?' },
        { id: 'd4', c: 'future', ar: 'لو عندنا يوم كامل من غير مسؤوليات، نعمل إيه؟', en: 'A whole day with no responsibilities: what do we do?' },
        { id: 'd5', c: 'future', ar: 'إيه حاجة نفسك نجربها لأول مرة؟', en: 'What do you want us to try for the first time?' },
        { id: 'd6', c: 'tender', ar: 'إمتى حسيت آخر مرة إنك مرتاح معايا؟', en: 'When did you last feel at ease with me?' },
        { id: 'd7', c: 'memory', ar: 'إيه أول حاجة لاحظتها فيّا؟', en: 'What was the first thing you noticed about me?' },
        { id: 'd8', c: 'future', ar: 'إيه الحاجة اللي نفسك نتعلمها سوا؟', en: 'What do you want us to learn together?' },
        { id: 'd9', c: 'tender', ar: 'إيه اللي بيطمنك لما تكون قلقان؟', en: 'What settles you when you are worried?' },
        { id: 'd10', c: 'fun', ar: 'إيه أكتر حاجة بتضحكك فيّا؟', en: 'What makes you laugh most about me?' },
        { id: 'd11', c: 'memory', ar: 'إيه أغنية بتفكرك بيا؟', en: 'Which song makes you think of me?' },
        { id: 'd12', c: 'future', ar: 'إيه الحلم اللي نفسك نحققه سوا؟', en: 'Which dream do you want us to reach together?' },
        { id: 'd13', c: 'tender', ar: 'إيه الحاجة اللي بتخاف تقولها لي؟', en: 'What are you afraid to tell me?' },
        { id: 'd14', c: 'fun', ar: 'لو كنا فيلم، هنكون إيه؟', en: 'If we were a film, what would we be?' },
        { id: 'd15', c: 'memory', ar: 'إيه أحلى كلمة قلتها لك من غير ما تحس؟', en: 'What is the best thing I ever said without noticing?' },
        { id: 'd16', c: 'future', ar: 'إيه شكل يومنا المثالي بعد خمس سنين؟', en: 'What does our perfect day look like in five years?' },
        { id: 'd17', c: 'tender', ar: 'إيه اللي بتحتاجه مني ومش بتطلبه؟', en: 'What do you need from me that you never ask for?' },
        { id: 'd18', c: 'fun', ar: 'إيه أكتر حاجة بتخليك تحس إنك طفل؟', en: 'What makes you feel like a kid again?' },
        { id: 'd19', c: 'memory', ar: 'إيه أول مرة حسيت إنك بتحبني؟', en: 'When did you first feel you loved me?' },
        { id: 'd20', c: 'future', ar: 'إيه المكان اللي نفسك نرجع له كل سنة؟', en: 'Which place would you want us to return to every year?' },
        { id: 'd21', c: 'tender', ar: 'إيه الحاجة اللي بتخليك تحس إنك مش لوحدك؟', en: 'What makes you feel you are not alone?' },
        { id: 'd22', c: 'fun', ar: 'إيه أكتر حاجة بتحب تعملها معايا ومحدش يعرفها؟', en: 'What do you most like doing with me that nobody knows about?' },
        { id: 'd23', c: 'memory', ar: 'إيه أصعب يوم عدّيتوه سوا؟', en: 'What was the hardest day we got through?' },
        { id: 'd24', c: 'future', ar: 'إيه الحاجة اللي نفسك أوصلها وأنا معاك؟', en: 'What do you want to reach, with me beside you?' },
        { id: 'd25', c: 'tender', ar: 'إيه اللي بتحبه فيّا ومش بقوله لنفسي؟', en: 'What do you like in me that I never tell myself?' },
        { id: 'd26', c: 'fun', ar: 'لو عندنا حيوان أليف، هنسميه إيه؟', en: 'If we had a pet, what would we name it?' },
        { id: 'd27', c: 'memory', ar: 'إيه الحاجة اللي بتفتكرها وبتضحك لوحدك؟', en: 'Which memory makes you laugh on your own?' },
        { id: 'd28', c: 'future', ar: 'إيه الحاجة اللي نفسك نعملها في بيتنا؟', en: 'What do you want us to have in our home?' },
        { id: 'd29', c: 'tender', ar: 'إيه الحاجة اللي بتخليك تحس إنك محبوب مني؟', en: 'What makes you feel loved by me?' },
        { id: 'd30', c: 'fun', ar: 'إيه أسوأ نكتة سمعتها مني؟', en: 'What is the worst joke I ever told you?' },
        { id: 'd31', c: 'memory', ar: 'إيه أول هدية جبتها لي؟', en: 'What was the first gift you gave me?' },
        { id: 'd32', c: 'future', ar: 'إيه الحاجة اللي نفسك نبدأها الشهر ده؟', en: 'What do you want us to start this month?' },
        { id: 'd33', c: 'tender', ar: 'إيه اللي بتحب تعمله لما تحس إنك قريب مني؟', en: 'What do you like to do when you feel close to me?' },
        { id: 'd34', c: 'fun', ar: 'إيه أحلى حاجة في يومك دلوقتي؟', en: 'What is the best thing in your day right now?' },
        { id: 'd35', c: 'memory', ar: 'إيه الحاجة اللي كنت خايف تقولها لي وأول ما قلتها ارتحت؟', en: 'What were you afraid to tell me, and felt better once you did?' },
        { id: 'd36', c: 'future', ar: 'إيه الحاجة اللي نفسك أشوفك فيها؟', en: 'What do you want me to see you doing?' },
        { id: 'd37', c: 'tender', ar: 'إمتى حسيت إنك مرتاح إنك اخترتني؟', en: 'When did you feel at peace about choosing me?' },
        { id: 'd38', c: 'fun', ar: 'إيه أكتر حاجة بنعملها وبتزهق منها؟', en: 'What do we do that you are tired of?' },
        { id: 'd39', c: 'memory', ar: 'إيه أحلى حاجة قالها لك حد عن علاقتنا؟', en: 'What is the nicest thing anyone said about us?' },
        { id: 'd40', c: 'future', ar: 'إيه الحاجة اللي نفسك نعملها لما نكبر؟', en: 'What do you want us to do when we are older?' }
    ],

    /* ---------- 7. rewards ---------- */

    /* Every reward is a name and a line. Nothing here punishes absence: no
       reward is ever lost, and the plant never dies. */
    rewards: [
        { id: 'first-answer', at: { daily: 1 }, ar: 'أول إجابة · ورقة جديدة', en: 'First answer · a new leaf' },
        { id: 'five-days', at: { days: 5 }, ar: 'خمسة أيام · زهرة', en: 'Five days · a flower' },
        { id: 'ten-answers', at: { daily: 10 }, ar: 'عشر إجابات · إكسسوار للقصرية', en: 'Ten answers · an accessory for the pot' },
        { id: 'first-memory', at: { memories: 1 }, ar: 'أول ذكرى · زهرة تانية', en: 'First memory · another flower' },
        { id: 'first-challenge', at: { challenges: 1 }, ar: 'أول تحدّي · خلفية جديدة', en: 'First challenge · a new background' },
        { id: 'a-week', at: { days: 7 }, ar: 'أسبوع كامل · مرحلة نمو زيادة', en: 'A full week · an extra stage' },
        { id: 'both-ready', at: { wall: 1 }, ar: 'خطوة مع بعض · مفاجأة في الخزنة', en: 'A step together · a surprise in the vault' }
    ]
};

/* ==========================================================================
   The twenty, and what each answer means

   Appended, not rewritten: the mappings above are keyed to the fifty
   questions that came before, and a couple's answers under those ids are
   still in their own folder. Those mappings stay exactly as they are, so an
   old answer still produces the same sentence it always did. These are the
   mappings for the new twenty (ids q1..q20), in the same shape.

   A trait is a preference the plant may act on. Nothing here is generated at
   runtime and no model reads an answer.
   ========================================================================== */

Object.assign(window.ATHAR_PLANT.traits, {

    /* q1 - free time */
    'q1:friends': { t: 'likesPeople', ar: 'بتقضي وقتك مع الأصحاب', en: 'You spend your free time with friends' },
    'q1:alone': { t: 'likesOwnSpace', ar: 'بتحب تقعد لوحدك', en: 'You like your own company' },
    'q1:online': { t: 'likesOnline', ar: 'وقتك على النت', en: 'Your time goes online' },
    'q1:out': { t: 'likesGoingOut', ar: 'بتحب تخرج', en: 'You like going out' },
    'q1:home': { t: 'likesOwnSpace', ar: 'بتحب تقعد في البيت', en: 'You like being at home' },
    'q1:family': { t: 'likesFamily', ar: 'بتحب تقعد مع العيلة', en: 'You like time with family' },

    /* q2 - three things enjoyed most */
    'q2:people': { t: 'likesPeople', ar: 'أحلى حاجة عندك القعدة مع حد قريب', en: 'Time with someone close is the best part' },
    'q2:travel': { t: 'likesTravel', ar: 'بتحب السفر', en: 'You love to travel' },
    'q2:food': { t: 'likesFood', ar: 'الأكل بيفرحك', en: 'Food makes you happy' },
    'q2:music': { t: 'likesMusic', ar: 'الموسيقى جزء من يومك', en: 'Music is part of your day' },
    'q2:screens': { t: 'likesScreens', ar: 'بتحب الأفلام والمسلسلات', en: 'You like films and series' },
    'q2:sport': { t: 'likesSport', ar: 'الرياضة مهمة عندك', en: 'Sport matters to you' },
    'q2:reading': { t: 'likesReading', ar: 'بتحب القراءة', en: 'You like to read' },

    /* q3 - what bores or puts you off */
    'q3:crowds': { t: 'hatesCrowds', ar: 'الزحمة بتزهقك', en: 'Crowds wear you out' },
    'q3:chatter': { t: 'hatesChatter', ar: 'الكلام الكثير بيتعبك', en: 'Too much talking tires you' },
    'q3:routine': { t: 'hatesRoutine', ar: 'الروتين بيزهقك', en: 'Routine bores you' },
    'q3:smalltalk': { t: 'hatesSmallTalk', ar: 'بتمل من المجاملات', en: 'Small talk is not for you' },
    'q3:waiting': { t: 'hatesWaiting', ar: 'الانتظار صعب عليك', en: 'Waiting is hard for you' },
    'q3:work': { t: 'hatesWork', ar: 'المذاكرة أو الشغل مش من أحب حاجاتك', en: 'Study or work is not your favourite' },
    'q3:chores': { t: 'hatesChores', ar: 'مش بتحب التنظيف والترتيب', en: 'Cleaning and tidying are not your thing' },

    /* q4 - people or quiet (scale) */
    'q4:1': { t: 'private', ar: 'الهدوء والقعدة لوحدك أقرب ليك', en: 'Quiet and your own company suit you' },
    'q4:2': { t: 'private', ar: 'بتميل للهدوء أكتر', en: 'You lean towards quiet' },
    'q4:4': { t: 'social', ar: 'بتميل للخروجات والتجمعات', en: 'You lean towards going out' },
    'q4:5': { t: 'social', ar: 'الخروجات والتجمعات دنيتك', en: 'Going out and people are your world' },

    /* q5 - the simple thing that makes you happy */
    'q5:message': { t: 'happyMessage', ar: 'رسالة من حد بتحبه بتفرحك', en: 'A message from someone you love lifts you' },
    'q5:surprise': { t: 'happySurprise', ar: 'المفاجآت الصغيرة بتفرحك', en: 'Small surprises make you happy' },
    'q5:calm': { t: 'happyCalm', ar: 'القعدة الهادية بتظبط مودك', en: 'A quiet sit-down settles you' },
    'q5:praise': { t: 'happyPraise', ar: 'كلمة المدح بتفرق معاك', en: 'A word of praise lands with you' },
    'q5:hug': { t: 'happyHug', ar: 'الحضن بيفرّحك', en: 'A hug makes you happy' },
    'q5:noticed': { t: 'happyNoticed', ar: 'إن حد يفتكر تفصيلة عنك بيفرحك', en: 'Being remembered in a small detail makes you happy' },

    /* q6 - what upsets you from someone close */
    'q6:jokes': { t: 'hurtByJokes', ar: 'السخرية بتوجعك', en: 'Being mocked hurts you' },
    'q6:neglect': { t: 'hurtByNeglect', ar: 'الإهمال بيضايقك', en: 'Neglect upsets you' },
    'q6:lies': { t: 'hurtByLies', ar: 'الكذب بيضايقك', en: 'Being lied to upsets you' },
    'q6:volume': { t: 'hurtByVolume', ar: 'الصوت العالي بيضايقك', en: 'Raised voices upset you' },
    'q6:late': { t: 'hurtByLateness', ar: 'التأخير بيضايقك', en: 'Being kept waiting upsets you' },
    'q6:forget': { t: 'hurtByForget', ar: 'إنه ينسى حاجة مهمة بيوجعك', en: 'Forgetting something important hurts you' },
    'q6:notlisten': { t: 'hurtByNotListening', ar: 'إنه مبيسمعكش بيضايقك', en: 'Not being listened to upsets you' },

    /* q7 - how you deal with being upset */
    'q7:talk': { t: 'needsToTalk', ar: 'بتحب تتكلم على طول', en: 'You like to talk it out right away' },
    'q7:space': { t: 'needsSpace', ar: 'بتحتاج وقت لوحدك', en: 'You need time on your own' },
    'q7:work': { t: 'worksItOut', ar: 'بتشغل نفسك وتسكت', en: 'You keep busy and stay quiet' },
    'q7:heard': { t: 'needsToBeHeard', ar: 'بتحتاج حد يسمعك', en: 'You need someone to listen' },
    'q7:out': { t: 'needsToStepOut', ar: 'بتحب تخرج تغير جو', en: 'You go out to change the air' },

    /* q8 - think alone or talk (scale) */
    'q8:1': { t: 'thinksAlone', ar: 'بتفكر لوحدك', en: 'You think it through alone' },
    'q8:2': { t: 'thinksAlone', ar: 'بتميل تفكر لوحدك', en: 'You lean towards thinking alone' },
    'q8:4': { t: 'thinksAloud', ar: 'بتميل تتكلم مع حد', en: 'You lean towards talking it through' },
    'q8:5': { t: 'thinksAloud', ar: 'لازم تتكلم مع حد', en: 'You need to talk it through' },

    /* q9 - what makes you feel cared for */
    'q9:words': { t: 'wantsWords', ar: 'الكلام بيفرق معاك', en: 'Words matter to you' },
    'q9:acts': { t: 'wantsActs', ar: 'الأفعال بتفرق معاك', en: 'Actions matter to you' },
    'q9:time': { t: 'wantsTime', ar: 'الوقت بيفرق معاك', en: 'Time matters to you' },
    'q9:gifts': { t: 'wantsGifts', ar: 'الهدايا بتفرّحك', en: 'Gifts reach you' },
    'q9:details': { t: 'wantsDetails', ar: 'التفاصيل الصغيرة بتفرق معاك', en: 'Small details matter to you' },
    'q9:there': { t: 'wantsPresence', ar: 'إنه يبقى جنبك وقت الزنقة هو الحب عندك', en: 'Being there when it is hard is love to you' },

    /* q10 - words, actions, time or gifts */
    'q10:words': { t: 'wantsWords', ar: 'الكلام أهم عندك', en: 'Words land most for you' },
    'q10:acts': { t: 'wantsActs', ar: 'الأفعال أهم عندك', en: 'Actions land most for you' },
    'q10:time': { t: 'wantsTime', ar: 'الوقت أهم عندك', en: 'Time lands most for you' },
    'q10:gifts': { t: 'wantsGifts', ar: 'الهدايا أهم عندك', en: 'Gifts land most for you' },

    /* q12 - ask for attention or wait to be noticed (scale) */
    'q12:1': { t: 'asksForCare', ar: 'بتطلب الاهتمام', en: 'You ask for what you need' },
    'q12:2': { t: 'asksForCare', ar: 'بتميل تطلب الاهتمام', en: 'You lean towards asking' },
    'q12:4': { t: 'waitsForNotice', ar: 'بتميل تستنى حد يلاحظ', en: 'You lean towards waiting to be noticed' },
    'q12:5': { t: 'waitsForNotice', ar: 'بتستنى حد يلاحظ لوحده', en: 'You wait for them to notice on their own' },

    /* q13 - what you do when you are upset with someone you love */
    'q13:quiet': { t: 'goesQuiet', ar: 'بتسكت لما تزعل', en: 'You go quiet when you are upset' },
    'q13:say': { t: 'saysIt', ar: 'بتقول على طول', en: 'You say it right away' },
    'q13:away': { t: 'pullsAway', ar: 'بتبعد شوية', en: 'You pull away for a while' },
    'q13:sharp': { t: 'hitsWithWords', ar: 'بتجرح بالكلام وقت الزعل', en: 'You get sharp with your words' },
    'q13:letgo': { t: 'letsItGo', ar: 'بتنسى الموضوع', en: 'You let it go' },

    /* q14 - settle at once or take time (scale) */
    'q14:1': { t: 'needsCooling', ar: 'بتحتاج وقت الأول', en: 'You need time first' },
    'q14:2': { t: 'needsCooling', ar: 'بتميل تاخد وقتك', en: 'You lean towards taking time' },
    'q14:4': { t: 'needsNow', ar: 'بتميل تحلها على طول', en: 'You lean towards settling it at once' },
    'q14:5': { t: 'needsNow', ar: 'لازم تتحل على طول', en: 'You need it settled at once' },

    /* q15 - what is hard to forgive */
    'q15:betrayal': { t: 'wontForgiveBetrayal', ar: 'الخيانة صعب تسامح فيها', en: 'Betrayal is hard for you to forgive' },
    'q15:lies': { t: 'wontForgiveLies', ar: 'الكذب صعب تسامح فيه', en: 'Lying is hard for you to forgive' },
    'q15:disrespect': { t: 'wontForgiveDisrespect', ar: 'الإهانة صعب تسامح فيها', en: 'Disrespect is hard for you to forgive' },
    'q15:silence': { t: 'wontForgiveSilence', ar: 'التجاهل صعب تسامح فيه', en: 'Being ignored is hard for you to forgive' },
    'q15:secret': { t: 'wontForgiveSecret', ar: 'إفشاء السر صعب تسامح فيه', en: 'Telling your secret is hard to forgive' },
    'q15:bounds': { t: 'wontForgiveBounds', ar: 'اللي مش بيحترم حدودك صعب تسامحه', en: 'Someone who ignores your limits is hard to forgive' },

    /* q17 - taste in music, films and content */
    'q17:calm': { t: 'musicCalm', ar: 'بتحب الموسيقى الهادية', en: 'You like quiet music' },
    'q17:loud': { t: 'musicLoud', ar: 'بتحب الموسيقى القوية', en: 'You like loud music' },
    'q17:romance': { t: 'filmsRomance', ar: 'بتحب الأفلام الرومانسية', en: 'You like romantic films' },
    'q17:action': { t: 'filmsAction', ar: 'بتحب الأكشن', en: 'You like action' },
    'q17:series': { t: 'seriesPerson', ar: 'بتحب المسلسلات', en: 'Series are your thing' },
    'q17:short': { t: 'shortContent', ar: 'بتحب المحتوى القصير', en: 'You like short videos' },
    'q17:sport': { t: 'sportsFan', ar: 'الرياضة بتتابعها', en: 'You follow sport' },
    'q17:books': { t: 'booksPerson', ar: 'بتحب الكتب', en: 'Books are your thing' },

    /* q18 - surprises or knowing everything (scale) */
    'q18:1': { t: 'wantsToKnow', ar: 'بتحب تعرف كل حاجة قبلها', en: 'You want to know everything in advance' },
    'q18:2': { t: 'wantsToKnow', ar: 'بتميل تعرف قبلها', en: 'You lean towards knowing in advance' },
    'q18:4': { t: 'wantsSurprise', ar: 'بتميل للمفاجآت', en: 'You lean towards surprises' },
    'q18:5': { t: 'wantsSurprise', ar: 'بتحب المفاجآت', en: 'You like surprises' }
});

/* ---------- the summary the plant shows its owner ------------------------
   Ten things his spec asks the profile to say, each one built only from the
   written trait sentences above. A dimension with nothing behind it is left
   out rather than filled in, and the two dimensions that are a person's own
   words quote their answer instead of inventing a reading of it. */

window.ATHAR_PLANT.summary = [
    {
        k: 'interests', ar: 'الاهتمامات والهوايات', en: 'Interests and hobbies',
        from: ['likesPeople', 'likesOwnSpace', 'likesOnline', 'likesGoingOut', 'likesFamily', 'likesTravel', 'likesFood', 'likesMusic', 'likesScreens', 'likesSport', 'likesReading', 'musicCalm', 'musicLoud', 'filmsRomance', 'filmsAction', 'seriesPerson', 'shortContent', 'sportsFan', 'booksPerson']
    },
    {
        /* what they like is the dimension below this one, said in full: this
           one is only the other half, so the same sentence never appears twice
           on one screen */
        k: 'likes', ar: 'اللي مش بتحبه', en: 'What you do not like',
        from: ['hatesCrowds', 'hatesChatter', 'hatesRoutine', 'hatesSmallTalk', 'hatesWaiting', 'hatesWork', 'hatesChores']
    },
    {
        k: 'talk', ar: 'أسلوب التواصل', en: 'How you communicate',
        from: ['needsToTalk', 'needsSpace', 'worksItOut', 'needsToBeHeard', 'needsToStepOut', 'thinksAlone', 'thinksAloud', 'goesQuiet', 'saysIt']
    },
    {
        k: 'care', ar: 'إزاي بتحب الاهتمام يوصلك', en: 'How care reaches you',
        from: ['wantsWords', 'wantsActs', 'wantsTime', 'wantsGifts']
    },
    {
        k: 'happy', ar: 'اللي بيسعدك', en: 'What makes you happy',
        from: ['happyMessage', 'happySurprise', 'happyCalm', 'happyPraise', 'happyHug', 'happyNoticed']
    },
    {
        k: 'upset', ar: 'اللي بيضايقك', en: 'What upsets you',
        from: ['hurtByJokes', 'hurtByNeglect', 'hurtByLies', 'hurtByVolume', 'hurtByLateness', 'hurtByForget', 'hurtByNotListening']
    },
    {
        k: 'fight', ar: 'أسلوبك في الخلاف', en: 'How you handle a disagreement',
        from: ['needsCooling', 'needsNow', 'pullsAway', 'hitsWithWords', 'letsItGo', 'wontForgiveBetrayal', 'wontForgiveLies', 'wontForgiveDisrespect', 'wontForgiveSilence', 'wontForgiveSecret', 'wontForgiveBounds']
    },
    {
        k: 'social', ar: 'التفضيلات الاجتماعية', en: 'Being with people',
        from: ['social', 'private']
    },
    {
        k: 'goals', ar: 'اللي نفسك فيه', en: 'What you want next',
        q: 'q19'
    },
    {
        k: 'needs', ar: 'اللي محتاجه من القريبين منك', en: 'What you need from people close',
        from: ['wantsDetails', 'wantsPresence', 'asksForCare', 'waitsForNotice', 'happyNoticed', 'needsToBeHeard']
    }
];

/* The question-of-the-day card is painted by the room, and it can only paint
   the English fallback until this bank is here: this file is a deferred script
   and the room is on the page before it. Tell the card once, now that the
   questions in both languages exist. Without this the card kept the fallback
   for as long as the room stayed open. */
try {
    if (typeof window.zkRenderDailyQuestion === 'function') window.zkRenderDailyQuestion();
} catch (e) { /* the card keeps what it has */ }
