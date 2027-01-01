/* The room's language: a switch inside the room, and the Arabic for its chrome.

   Additions only. Nothing in vault.html is restructured and nothing moves: this
   walks the room's own labels and swaps the exact strings it knows, so a string
   that is not in the table is left alone rather than half-translated.

   Resolution order, his: the room's own stored choice, then the site's language,
   then English.

   The standing rule, held by a test and by construction: anything the couple
   typed is never translated. Only a node whose whole text matches a table entry
   exactly is touched, and inputs, textareas and anything marked data-zk-keep are
   skipped outright.
*/
(function () {
    'use strict';

    var AR = {
        /* the shop's own words: the site's labels, never a couple's content.
           The product names are theirs and are not in this table. */
        "All": "الكل",
        "Fonts": "خطوط",
        "Upgrades": "ترقيات",
        "Themes": "ثيمات",
        "Effects": "مؤثرات",
        "Features": "مميزات",
        "Special": "خاص",
        "Buy": "اشتري",
        /* The settings sheet, walked in an Arabic room on Dec 31: its own
           labels were still English there. The font names are names and are
           left alone; only the label around them speaks the room's language. */
        "Story Font": "خط الحكاية",
        "Start Date / Days": "تاريخ البداية / الأيام",
        "The words you wrote for each other": "الكلام اللي كتبتوه لبعض",
        "Manage photos": "إدارة الصور",
        "Every photo in the vault, in one screen. You delete; nothing goes on its own.":
            "كل صورة في الخزنة في شاشة واحدة. الحذف بإيدكم، ومفيش حاجة بتتشال لوحدها.",
        "Vault Media": "صور الخزنة",
        /* the photo manager, the screen behind Manage photos: it is drawn by
           its own script and was still English inside an Arabic room */
        "All photos": "كل الصور",
        "Delete": "امسح",
        "Delete the extra copies": "امسح النسخ الزيادة",
        "No photos yet. Add the first one from this screen.": "لسه مفيش صور. ضيفوا أول واحدة من الشاشة دي.",
        "One photo is kept twice. The copy is marked below.": "فيه صورة متحفظة مرتين. النسخة الزيادة متعلّمة تحت.",
        "copy": "نسخة",
        "Restore original wallpaper": "رجّع الخلفية الأصلية",
        "Off": "مطفي",
        "Our Song 🎵": "أغنيتنا 🎵",
        "Our Moments 📸": "لحظاتنا 📸",
        "Daily Msg & Days ⏳": "رسالة اليوم والأيام ⏳",
        "What We Feel 💬": "اللي بنحسه 💬",
        "Heartbeats in Sync 💫": "نبضنا سوا 💫",
        "Our Love Letters 💌": "جوابات حبنا 💌",
        "Our Next Memory ✨": "ذكرانا الجاية ✨",
        "Our First Date 💕": "أول يوم 💕",
        "This is where your song goes - the one that is yours.": "هنا بتبقى أغنيتكم، اللي بتاعتكم انتوا.",
        "Add our song": "ضيفوا أغنيتكم",
        "Memory Song": "أغنية الذكرى",
        "Artist Name": "اسم الفنان",
        "Save on Spotify": "افتحها على سبوتيفاي",
        "Our first day": "أول يوم",
        "Memory Details": "تفاصيل الذكرى",
        "Tap card to flip back": "دوس على الكارت تقلبه تاني",
        /* The first-date sheet. It is drawn by its own markup and none of its
           labels were ever in this table, so an Arabic room opened that one
           sheet in English while every surface around it spoke Arabic. The
           emoji stay in the key: they are part of the button's own text, and a
           bare "Picture" would reach nodes that have nothing to do with it. The
           Arabic itself carries no emoji: the room's Apple-emoji pass had already
           turned these into images, and a translation that writes the character
           back leaves whatever the phone has, which on a phone without that
           glyph is a hollow box on a button. Plain words say what they do. */
        "Memory Title:": "اسم الذكرى:",
        "Pick Date (Calendar):": "اختاروا التاريخ (من التقويم):",
        "Subtitle / Romantic Note:": "سطر تحت الاسم / كلمة حلوة:",
        "Card Extra Content (Text or Photo):": "حاجة زيادة على الكارت (كلام أو صورة):",
        "Free Note inside card (optional):": "كلمة جوه الكارت (اختياري):",
        "Upload Photo or Paste Link:": "ارفعوا صورة أو الصقوا اللينك:",
        "📷 Tap to choose a picture from your device": "دوسوا تختاروا صورة من جهازكم",
        "📝 Free text": "كلام حر",
        "🖼️ Picture": "صورة",
        "Save Memory 💕": "احفظ الذكرى",
        /* The plan card's four chips are written into the room's own markup, so
           they were never in this table and an Arabic room offered "Date Out",
           "Movie", "Travel", "Surprise" in English. The word the room stores
           stays the English one - only what the chip says changes - and the
           Arabic carries no emoji: the icon on the English chip is drawn by the
           room's own pass, and a character written back here has no face in this
           font stack. Both forms are here because the emoji may already have
           become an image by the time this table is asked. */
        "🚗 Date Out": "خروجة",
        "🎬 Movie": "فيلم",
        "✈️ Travel": "سفر",
        "🎁 Surprise": "مفاجأة",
        "Date Out": "خروجة",
        "Movie": "فيلم",
        "Travel": "سفر",
        "Surprise": "مفاجأة",
        "Daily Msg": "رسالة اليوم",
        /* the empty daily message writes its own placeholder, so it needs a line
           here or an Arabic room asks the couple to write in English */
        "Write your daily message... ✍️": "اكتب رسالة اليوم... ✍️",
        "Our Words": "كلامنا",
        "Live Vibe": "إحساس اللحظة",
        "Waiting for update": "مستنيين تحديث",
        "Right now I feel": "دلوقتي حاسس إني",
        "Custom Vibe": "إحساس من عندك",
        "Our Memories": "ذكرياتنا",
        "Missing You": "واحشني",
        "Hungry": "جعان",
        "Bored": "زهقان",
        "Busy": "مشغول",
        "Free": "فاضي",
        "Tired": "تعبان",
        "Just now": "دلوقتي",
        "Our Song": "أغنيتنا",
        "Our Moments": "لحظاتنا",
        "Our Love Letters": "جوابات حبنا",
        "Our Next Memory": "ذكرانا الجاية",
        "Our First Date": "أول يوم",
        "Daily Msg & Days": "رسالة اليوم والأيام",
        "What We Feel": "اللي بنحسه",
        "Heartbeats in Sync": "نبضنا سوا",
        "Bucket List": "قائمة الأمنيات",
        "All": "الكل",
        "Our Story": "قصتنا",
        "Shared plans and little moments ahead.": "خطط سوا ولحظات صغيرة جاية.",
        "No plans added yet.": "لسه مفيش خطط.",
        "Swipe": "اسحب",
        "Photos": "صور",
        "Tap to flip": "دوس تقلب",
        "Tap to flip.": "دوس تقلب.",
        "Swipe ⇄ Photos · Tap to flip": "اسحب ⇄ صور · دوس تقلب",
        "Swipe ⇄ Photos · Tap to flip.": "اسحب ⇄ صور · دوس تقلب.",
        "Today": "النهاردة",
        "Main challenge": "التحدي الأساسي",
        "Quick game": "لعبة سريعة",
        "Daily question": "سؤال النهاردة",
        "Surprise": "مفاجأة",
        "Bonus": "بونس",
        "One thing to make today": "حاجة تعملها النهاردة",
        "Who knows who, one round": "مين يعرف مين، دور واحد",
        "Each of you answers alone": "كل واحد يجاوب لوحده",
        "One extra on top of the five": "حاجة زيادة على الخمسة",
        "If you still have a minute": "لو لسه عندك دقيقة",
        "Surprise me": "فاجئني",
        "Quick game · one round": "لعبة سريعة · دور واحد",
        "Who knows who": "مين يعرف مين",
        "No point this round": "مفيش نقطة الدور ده",
        "The guess and the answer are not the same, so nobody takes a point today.": "التخمين والإجابة مش زي بعض، فمحدش خد نقطة النهاردة.",
        "Both answers are sealed. Opening them now.": "الإجابتين اتقفلوا. بنفتحهم دلوقتي.",
        "Guess sealed": "التخمين اتقفل",
        "Your true answer": "إجابتك الصح",
        "Your guess": "تخمينك",
        "Seal it": "اقفله",
        "Waiting": "مستني",
        "Sealed means nobody reads it until both of you have written yours.": "مقفول يعني محدش بيقراه غير لما انتوا الاتنين تكتبوا.",
        "The bank": "البنك",
        "Written by hand, not by a model. Each vault gets its own order, and nothing repeats until the bank is empty.": "مكتوب بالإيد، مش من موديل. كل أوضة ليها ترتيبها، ومفيش حاجة بتتكرر غير لما البنك يخلص.",
        "Photo": "صورة",
        "Writing": "كتابة",
        "Guessing": "تخمين",
        "Memory": "ذكرى",
        "Song": "أغنية",
        "Creative": "إبداع",
        "Question": "سؤال",
        "Same question in English (optional)": "نفس السؤال بالإنجليزي (اختياري)",
        "Add to the bank": "ضيفه للبنك",
        "Rounds so far": "الدوارات اللي فاتت",
        "Sign in to the vault to open today.": "ادخل الأوضة عشان تفتح النهاردة.",
        "Between us": "اللي بينا",
        "Plant": "النبتة",
        "Little Moments": "لحظات صغيرة",
        "Together": "سوا",
        "Our rose": "وردتنا",
        "Evening": "مسا",
        "Sweet notes": "كلام حلو",
        "Letters for a moment": "جوابات للحظة",
        "Calm Touches": "لمسات هادية",
        "rose": "وردة",
        "Done": "تم",
        "Calm · soaking in warm light": "هادي · بياخد شمس دافية",
        "Pot Shade": "لون الأصيص",
        "Blush": "بمبي",
        "Linen": "كتان",
        "Sage": "مريمي",
        "Terracotta": "طيني",
        "Lavender": "لافندر",
        "Little Accent": "لمسة صغيرة",
        "Simple": "بسيط",
        "Dewdrop": "قطرة ندى",
        "Butterfly": "فراشة",
        "Ribbon": "شريطة",
        "Stardust": "غبار نجوم",
        "Petal": "ورقة ورد",
        "Warm Mug": "كوباية دافية",
        "Atmosphere": "الجو",
        "Calm": "هادي",
        "Breezy": "هوا",
        "Sleepy": "نعسان",
        "Warm": "دافي",
        "Five small check-ins that reset softly each morning.": "خمس حاجات صغيرة بتبدأ من جديد كل صباح.",
        "Question of the day": "سؤال النهاردة",
        "One question a day. Each of you answers alone.": "سؤال كل يوم. كل واحد يجاوب لوحده.",
        "Open to both": "مفتوح للاتنين",
        "One side left": "فاضل طرف واحد",
        "Both answers are in.": "الاتنين جاوبوا.",
        "Both answers shared": "الاتنين شاركوا إجابتهم",
        "Saved. Waiting for the other side.": "اتحفظ. مستنيين الطرف التاني.",
        "Renews daily": "بيتجدد كل يوم",
        "Save answer": "احفظ الإجابة",
        "Your answer": "إجابتك",
        "One quiet snapshot from your day.": "لقطة هادية من يومك.",
        "Open for a photo": "افتح لصورة",
        "Add a Photo": "ضيف صورة",
        "Pin a sweet line on the board.": "علّق سطر حلو على اللوحة.",
        "Blank corkboard": "لوحة فاضية",
        "Pin": "علّق",
        "A tiny heart, mug, or scribble.": "قلب صغير، أو كوباية، أو شخبطة.",
        "Fresh paper": "ورقة جديدة",
        "Clear": "امسح",
        "Save": "احفظ",
        "A short greeting that refreshes daily.": "سلام قصير بيتجدد كل يوم.",
        "Quiet so far": "ساكت لحد دلوقتي",
        "Record": "سجّل",
        "Try Hello": "اسمع السلام",
        "Save Clip": "احفظ المقطع",
        "Earlier days": "أيام فاتت",
        "Share a sweet moment, or let them know gently if something felt heavy.": "شارك لحظة حلوة، أو قول براحة لو حاجة تقلت.",
        "Only the two of you can see this.": "انتوا الاتنين بس اللي بتشوفوا ده.",
        "Send": "ابعت",
        "For": "لـ",
        "Nobody has started today. The first one to begin, I will bloom for them.": "لسه محدش بدأ النهاردة. أول واحد يبدأ، هبزهر له.",
        "Moments": "لحظاتنا الحلوة",
        "Days": "أيام سوا",
        "Talk": "نتكلم فيه",
        "Your voice": "سلام بالصوت",
        "Note": "ورقة لاصقة",
        "Doodle": "رسمة المكتب",
        "Start": "افتح الدور",
        "Say hi": "قول أهلاً",
        "Today's five": "خمسة للنهاردة",
        "Look": "شكل الأوضة",
        "Thoughts": "خواطرنا",
        "Chat settings": "إعدادات الشات",
        /* Together still says the older English - it builds its labels in code
           rather than in markup - so its words stay in the table as aliases. A
           label only has to match exactly; nothing in that module is touched. */
        "Five for today": "خمسة النهارده",
        "Open the round": "افتح",
        "Our Favorite Moments": "لحظاتنا",
        "SHARED SKETCHBOOK": "دفتر رسمنا",
        "CLEAR BOARD": "فضّي",
        "SAVE JOURNAL": "احفظ",
        "WHAT THE ROOM KNOWS": "الأوضة عارفة إيه",

        "Hide": "غطّيها",
        "Ask the plant": "اسأل النبتة",
        "TODAY TASK": "مهامك",
        /* The chat and the task sheet build these in markup, and two of them
           live in an attribute rather than in text (a placeholder and an
           aria-label), so the text passes never reached them: an Arabic room
           still asked "What's on your mind" and announced "Chat settings" in
           English to a screen reader. */
        "What's on your mind": "على بالك إيه؟",
        "Open our chat": "افتحوا الشات",
        "Open TODAY TASK": "افتح مهمة النهارده",
        "How we feel": "إحساسنا",
        "What the plant keeps": "النبتة حافظة إيه",
        "What the room knows": "الأوضة عارفة إيه",
        "YOU, LAST HERE": "إنت، آخر مرة",
        "THEM, LAST HERE": "الطرف التاني، آخر مرة",
        "TODAY": "النهارده",
        "WAITING": "مستني",
        "KEPT": "محفوظ",
        "both of you can see this": "إنتوا الاتنين شايفينه",
        "only you can see this": "إنت بس اللي شايفه",
        "Take it back": "شيله",
        "BETWEEN YOU RIGHT NOW": "بينكم دلوقتي",
        "A quiet start": "بداية هادية",
        "Both here today": "إنتوا هنا النهارده",
        "Waiting on them": "مستني الطرف التاني",
        "You are first today": "إنت أول واحد",
        "Nothing kept yet · add the first in Together": "لسه فاضية · ضيف أول حاجة",
        "A guide in the chat, not a page of words: it asks what happened, it listens, and it can say plainly who was in the wrong.":
            "دليل في الشات، مش صفحة كلام: بيسأل إيه اللي حصل، وبيسمع، وينفع يقول بصراحة مين اللي غلط.",
        "Not named yet · set it in the plant settings": "لسه من غير اسم · سمّيها من الإعدادات",
        "Name me.": "سمّيني",
        "Keep this name": "خلّي الاسم ده",
        "A name the two of you use": "اسم بينكم",

        /* the room's second screen: story, moments, the counter, the plant */
        "Write your story": "اكتب قصتكم",
        "Add your first memory": "ضيفوا أول ذكرى",
        "Upload a photo or video from Settings": "ارفعوا صورة أو فيديو من الإعدادات",
        "Add photos": "ضيفوا صور",
        "Every day counts": "كل يوم بيتحسب",
        "Days Together": "أيام سوا",
        "Days together": "أيام سوا",
        "Light grows the plant: +3 per task you tick · +5 for a day you show up · +1 for opening the room · nothing for touching it":
            "الإضاءة بتكبّر النبتة: +٣ لكل مهمة تعلّمها · +٥ لليوم اللي تحضر فيه · +١ لفتح الأوضة · ومفيش حاجة للمسها",
        "Resting softly — never loses growth.": "بترتاح بهدوء — مش بتخسر نموها أبداً.",
        "Tuck": "خبّيها",
        "Float": "طلّعها",
        "Resting softly": "بترتاح بهدوء",
        "Seed": "بذرة",
        "Sprout": "برعم",
        "Leafy": "أوراق",
        "Budding": "برعمة",
        "First roses": "أول وردة",
        "In bloom": "مزهرة",
        "Full bloom": "مزهرة خالص",

        /* the moments hint is split by an icon, so the text after the icon is a
           string of its own */
        "Photos · Tap to flip": "صور · دوس تقلب",
        "Photos · Tap to flip.": "صور · دوس تقلب.",

        /* Know Me renders its own English table and never asks the room which
           language it is in, so the block stayed English */
        "Know me": "اعرفني",
        "Let the plant get to know you": "خلّي النبتة تعرفك",
        "Carry on where you left off": "كمّل من حيث وقفت",
        "The plant knows you now": "النبتة عرفتك خلاص",
        "Fifty questions, five small groups, and any of them can be skipped.": "خمسين سؤال، في خمس مجموعات صغيرة، وأي واحد فيهم ينفع تتخطاه.",
        "Start": "ابدأ",
        "Carry on": "كمّل",
        "My answers": "إجاباتي",
        "They have started": "بدأوا",
        "They have finished": "خلصوا",
        "Before we start": "قبل ما نبدأ",
        "Fifty questions, split into five small groups, so it never feels like a form.": "خمسين سؤال، مقسومين على خمس مجموعات صغيرة، عشان ميبقاش شكله استمارة.",
        "Your answers are not shown to the other side. They will not learn anything from them, and I will not tell them.": "إجاباتك مش بتظهر للطرف التاني. مش هيعرف منها حاجة، وأنا مش هقوله.",
        "You can skip any question, and change any answer later.": "ينفع تتخطى أي سؤال، وتغيّر أي إجابة بعدين.",
        "Let's start": "نبدأ",
        "Not now": "مش دلوقتي",
        "Next": "اللي بعده",
        "Skip": "تخطّي",
        "Back": "رجوع",

        /* the room's own cards, filled in after the page has been walked */
        "Partner's Vibe": "إحساس الشريك",
        "Random": "عشوائي",
        "Write a Love Note": "اكتب جواب حب",
        "Write a Love Note ✨": "اكتب جواب حب ✨",
        "New Plan": "خطة جديدة",
        "Our Special Place": "مكاننا",
        "Add the day it started ♡": "ضيف اليوم اللي بدأ فيه ♡",
        "Edit First Date": "عدّل أول يوم",
        "Athr Official NFC Keepsake": "أثر · تذكار NFC رسمي",
        "The plant": "النبتة",
        "They will not see your answers": "مش هيشوفوا إجاباتك",
        "Your answers sit somewhere the other side has no way into.": "إجاباتك في مكان الطرف التاني مش قادر يوصله.",
        "Your answers are saved on this device. They still need the database switched on to be kept in their place.":
            "إجاباتك محفوظة على الجهاز ده. ولسه محتاجة قاعدة البيانات تكون شغالة عشان تتحفظ في مكانها.",

        /* The rest of the room's own chrome, added Dec 29 after his eight
           screenshots: the plant's head, the five tasks, the feeling panel and
           the repair card were still English inside an Arabic room. Anything a
           couple wrote is still theirs and is not in here. */
        "Morning": "الصبح",
        "Open the letter": "افتح الجواب",
        "Today's photo": "صورة النهاردة",
        "Your turn for a snap": "دورك في الصورة",
        "Say hello back": "ردّ السلام",
        "Answer first, then you both see each other's.": "جاوب الأول، وبعدين تشوفوا إجابات بعض.",
        "Everything that belongs to the two of you, in one place.": "كل حاجة بتاعتكم انتوا الاتنين، في مكان واحد.",
        "Repair session": "جلسة الصلح",
        "Not open yet": "لسه مقفولة",
        "Today's tasks": "مهام النهاردة",
        "Plant memory": "ذاكرة النبتة",
        "Soon": "قريب",
        "How does it feel between you?": "اللي بينكم حاسس بإيه؟",
        "A quiet place to say it before it gets heavy. One line each, kept to yourself until you both choose to open it.":
            "مكان هادي تقول فيه قبل ما الحاجة تتقل. سطر من كل واحد، محفوظ لنفسك لحد ما انتوا الاتنين تقرروا تفتحوه.",
        "No check-in yet": "لسه مفيش",
        "Nothing has been said here": "لسه مفيش حاجة اتقالت هنا",
        "Your line for today": "سطرك النهاردة",
        "Keep": "احفظ",
        "Nobody sees this until you both answer. Nothing is ever shared by accident.":
            "محدش بيشوف ده غير لما انتوا الاتنين تجاوبوا. مفيش حاجة بتتشارك بالغلط.",
        "Ask to talk": "اطلب نتكلم",
        "Open a repair session": "افتح جلسة صلح",
        "Not open yet. It opens here when it is ready.": "لسه مقفولة. هتفتح هنا أول ما تبقى جاهزة.",
        "WHEN IT IS HEAVY": "لما الدنيا تبقى تقيلة",
        "A few quiet minutes, one step at a time": "كام دقيقة هادية، خطوة خطوة",
        "Say what happened, without the blame.": "قول حصل إيه، من غير لوم.",
        "Hear it back before you answer.": "اسمعها تاني قبل ما ترد.",
        "One small thing each of you will do.": "حاجة صغيرة كل واحد فيكم هيعملها.",
        "Start a session": "ابدأ جلسة",
        "No session open": "مفيش جلسة مفتوحة",
        "THE FIVE": "الخمسة",
        "photo · note · doodle · voice · the question": "صورة · ورقة · رسمة · صوت · السؤال",
        "Nothing here yet — share a little moment above.": "لسه مفيش حاجة هنا — شارك لحظة فوق.",
        "Her name": "اسمها",
        "One name for the room. Whoever arrives first sets it, and you can change it later from the plant settings.":
            "اسم واحد للأوضة. اللي يوصل الأول يحطه، وتقدروا تغيروه بعدين من إعدادات النبتة.",
        "I will stay here with you both. Name me.": "هفضل هنا معاكم انتوا الاتنين. سمّوني.",
        "Is there something between us?": "في حاجة بيننا؟",
        "Open TODAY TASK": "افتح مهام النهاردة",
        "Take it back": "شيله",
        "This is what the plant keeps. Anything you both made is here. Anything that is only yours stays behind your own side and is listed only for you.":
            "ده اللي النبتة حافظاه. أي حاجة عملتوها سوا موجودة هنا. وأي حاجة بتاعتك انت بس بتفضل على صفك انت، ومكتوبة لك لوحدك.",
        "Write something sweet...": "اكتب حاجة حلوة...",

        /* The room seeded these card titles itself, in English, and they were
           saved into a couple's own data - so a room made back then still
           carries them and no amount of new code changes what is stored. They
           are the room's words, not the couple's: a title someone wrote
           themselves is not in this table and is never matched. Translated
           here, in place, so flipping the room back to English restores them. */
        "When we are sad": "لما نبقى زعلانين",
        "When you need me": "لما تحتاجني",
        "When you miss me": "لما توحشني",
        "When it is your birthday": "لما ييجي عيد ميلادك",
        /* the four shape chips above the letter composer's detail line. His
           words, given 29 Dec. The chip's stored value is data-ow-shape, so the
           label is the only thing that changes. */
        "A situation": "موقف",
        "A date": "تاريخ",
        "A time": "وقت",
        "A birthday": "عيد ميلاد",
        /* the letters panel's own title and the letter box's placeholder. His
           words, 29 Dec: the title is the same word the plant tab's card
           already uses, so the panel and the card match. */
        "Letters": "جوابات",
        "Write the letter": "اكتب الجواب",
        "For a hard day": "ليوم صعب",
        "When we are far apart": "لما نبقى بعيد",
        "When we fight": "لما نتخانق",
        "When you are tired": "لما تكون تعبان",
        "Sealed.": "مقفول.",
        "Opened.": "اتفتح.",
        "Open now.": "افتحه دلوقتي.",
        "Sealed. Waiting for its moment.": "مقفول. مستني لحظته.",

        /* The room's input placeholders. They are attributes, not text, and the
           walk already translates those - but only when the exact string is in
           this table, which is why they stayed English. Nothing here is a
           couple's own words: a placeholder is written by the room. */
        "A name only the two of you use": "اسم انتوا الاتنين بس بتستخدموه",
        "A lovely moment or something you appreciated...": "لحظة حلوة أو حاجة استريحتها...",
        "A small thing to do together...": "حاجة صغيرة تعملوها سوا...",
        "Add a short note...": "ضيف سطر قصير...",
        "Add a sunny moment...": "ضيف لحظة دافية...",
        "Artist": "الفنان",
        "Deep in my soul, I found a memory...": "جوه قلبي لقيت ذكرى...",
        "Enter Name...": "اكتب الاسم...",
        "Enter Password...": "اكتب كلمة السر...",
        "My dearest...": "حبيبي...",
        "October 10, 2024 ♡ The best day ever": "١٠ أكتوبر ٢٠٢٤ ♡ أحلى يوم",
        "e.g. Trip to Dahab, Cinema date...": "مثلاً: رحلة، أو ليلة سينما...",
        "Write a memory or a free note that shows on the card... ✨": "اكتبوا ذكرى أو كلمة تظهر على الكارت...",
        "One line, just for you for now": "سطر واحد، ليك لوحدك دلوقتي",
        "Or paste the picture link here (https://...)": "أو الصق لينك الصورة هنا (https://...)",
        "Our First Date": "أول يوم لينا",
        "Partner's Nickname": "اسم الشريك",
        "Paste lyrics here if auto-fetch fails...": "الصق الكلمات هنا لو الجلب التلقائي فشل...",
        "Pour your heart out here... ✨": "اكتب اللي في قلبك هنا... ✨",
        "Shared plant name": "اسم النبتة المشترك",
        "What happened?": "حصل إيه؟",
        "who are you? 🌸": "انت مين؟ 🌸",
    };

    /* ON. The room speaks the language its couple chose, and the switch in the
       room is how they choose it. It is off only when something asks it to be
       off, so a room that misbehaves can be spared without a deploy:
       window.ATHR_ROOM_LANG = false, ?zk_lang_off=1, or zk_lang_off in storage.
       The old ?zk_lang_on=1 flag is still accepted; it is the default now. */
    function enabled() {
        try {
            if (window.ATHR_ROOM_LANG === false) return false;
            if (localStorage.getItem('zk_lang_off') === '1') return false;
            if (/[?&]zk_lang_off=1/.test(location.search)) return false;
        } catch (e) { /* no storage, no location: stays on */ }
        return true;
    }

    var KEEP = '[data-zk-keep], input, textarea, select, option, script, style';
    var MARK = 'data-zk-ar';          // remembers the English it replaced
    var CHOICE = 'zk_lang';

    function $(id) { return document.getElementById(id); }
    /* The same room id the rest of the page uses, in the same order, so the
       stored choice is read back under the key it was written with. A key
       built from a different id is a choice that never comes back. */
    function vaultId() {
        var id = '';
        try {
            if (window.SanctuaryEngine && typeof SanctuaryEngine.getActiveUID === 'function') id = String(SanctuaryEngine.getActiveUID() || '');
        } catch (e) { /* fall through */ }
        if (!id) { try { id = String(window.currentUser || ''); } catch (e) { id = ''; } }
        if (!id) {
            try {
                var sess = JSON.parse(localStorage.getItem('zekra_session_id') || '{}');
                id = String((sess && sess.id) || '');
            } catch (e) { id = ''; }
        }
        if (!id || id === 'undefined' || id === 'null' || id === 'guest') return '';
        return id;
    }
    function side() {
        try {
            var s = String(window.currentSide || localStorage.getItem('zekra_partner_side') || '').toUpperCase();
            return s === 'B' ? 'B' : 'A';
        } catch (e) { return 'A'; }
    }

    function stored() {
        try {
            var id = vaultId();
            return localStorage.getItem(CHOICE + '_' + id + '_' + side()) || localStorage.getItem(CHOICE) || '';
        } catch (e) { return ''; }
    }
    function siteLang() {
        /* Arabic is the room's default: the room follows the site's language,
           and the site opens in Arabic for someone who has not picked one.
           A hard English stood here from Dec 29 to Dec 30, which is why an
           untouched room came up in English while its couple read Arabic.
           A couple's own pick still wins, because current() reads stored()
           before it ever asks this question. */
        try {
            var s = localStorage.getItem('zekra_lang');
            if (s === 'ar' || s === 'en') return s;
        } catch (e) { /* fall through */ }
        return 'ar';
    }
    /* his order: the room's own choice, then the site's, then Arabic - and
       Arabic is what an untouched room gets */
    function current() { return stored() || siteLang() || 'ar'; }

    /* A key that survives what a browser does to text: a different number of
       spaces, a trailing space, and the emoji the room sometimes renders inside
       the node and sometimes beside it. "Our Song 🎵" and "Our Song" are one
       string here, so a write can actually satisfy the lookup. */
    var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
    function norm(s) {
        return String(s == null ? '' : s).replace(EMOJI, '').replace(/\s+/g, ' ').trim().toLowerCase();
    }
    function tailEmoji(s) {
        var m = String(s == null ? '' : s).match(EMOJI);
        return m ? m.join('') : '';
    }
    /* exact key first; the normalised one is the fallback, so a node that lost
       an emoji or gained a space still finds its Arabic - and finds the same
       Arabic on every pass after that, which is what makes apply() a no-op the
       second time it runs. */
    var NORM = {};
    (function () {
        Object.keys(AR).forEach(function (k) {
            var n = norm(k);
            if (!n) return;
            if (!Object.prototype.hasOwnProperty.call(NORM, n)) NORM[n] = { key: k, value: AR[k], emoji: tailEmoji(k) };
        });
    })();
    function arabicFor(text) {
        if (Object.prototype.hasOwnProperty.call(AR, text)) return { key: text, value: AR[text] };
        var n = norm(text);
        if (n && Object.prototype.hasOwnProperty.call(NORM, n)) {
            var hit = NORM[n];
            return { key: hit.key, value: hit.emoji && tailEmoji(text) ? hit.value : hit.value };
        }
        return null;
    }

    /* Some labels are built while the room renders - a count and a stage name
       inside a sentence - so they can never be a fixed string in the table.
       Each pattern is anchored to the English shape and returns Arabic pieces;
       the Arabic output cannot match the pattern again, which is what keeps a
       second pass a no-op. */
    var STAGE_AR = {
        'seed': 'بذرة', 'sprout': 'برعم', 'leafy': 'أوراق', 'budding': 'برعمة',
        'first roses': 'أول وردة', 'in bloom': 'مزهرة', 'full bloom': 'مزهرة خالص'
    };
    /* One rule for every number in this room: the word comes first, then a
       colon, then Arabic-Indic digits. A Western digit inside Egyptian Arabic
       reads as machine-made, and a digit that starts the run lands on the wrong
       side of the word in RTL. */
    var AR_DIGITS = ['\u0660', '\u0661', '\u0662', '\u0663', '\u0664', '\u0665', '\u0666', '\u0667', '\u0668', '\u0669'];
    function arDigits(v) {
        return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
    }

    function stageAr(name) {
        var k = String(name || '').trim().replace(/[.!،,]+$/, '').toLowerCase();
        return STAGE_AR[k] || String(name || '').trim().replace(/[.!،,]+$/, '');
    }
    var PATTERNS = [
        { re: /^Stage (\d+) of (\d+) · (.+)$/,
          make: function (m) { return 'مرحلة ' + arDigits(m[1]) + ' من ' + arDigits(m[2]) + '، ' + stageAr(m[3]); } },
        /* a light count: the word first, so the number cannot drift */
        { re: /^(\d+) light$/, make: function (m) { return 'الإضاءة: ' + arDigits(m[1]); } },
        { re: /^(\d+) more light to (.+?)([.!]?)$/,
          make: function (m) { return 'فاضل ' + arDigits(m[1]) + ' إضاءة وتبقى ' + stageAr(m[2]) + (m[3] || '.'); } },
        { re: /^(\d+) more sweet notes to (.+?)([.!]?)$/,
          make: function (m) { return 'فاضل ' + arDigits(m[1]) + ' كلام حلو وتبقى ' + stageAr(m[2]) + (m[3] || '.'); } },
        { re: /^Full bloom · (\d+) (light|sweet notes?)([.!]?)$/,
          make: function (m) { return 'مزهرة خالص، ' + (m[2].indexOf('light') === 0 ? 'الإضاءة: ' : 'كلام حلو: ') + arDigits(m[1]) + (m[3] || '.'); } },
        { re: /^(\d+) (leaf|leaves)$/, make: function (m) { return 'الورق: ' + arDigits(m[1]); } },
        { re: /^(\d+) (bloom|blooms)$/, make: function (m) { return 'الزهر: ' + arDigits(m[1]); } },
        /* no gender agreement to get wrong: the room does not know whether the
           name it holds is a woman or a man */
        { re: /^(.+) hasn't written a story yet ✨$/, make: function (m) { return m[1] + ' لسه من غير قصة ✨'; } },
        { re: /^(.+) hasn't written a story yet$/, make: function (m) { return m[1] + ' لسه من غير قصة'; } },
        { re: /^(Started|The plant knows you now) · (\d+) of (\d+)$/,
          /* a middle dot next to a digit reads as a zero at small size, so the
             separator between a word and a count is a spaced dash, never a dot */
          make: function (m) { return (m[1] === 'Started' ? 'بدأت' : 'النبتة عرفتك خلاص') + ' — ' + arDigits(m[2]) + ' من ' + arDigits(m[3]); } },
        { re: /^Group (\d+) of 5$/, make: function (m) { return 'المجموعة: ' + arDigits(m[1]) + ' من ' + arDigits(5); } },
        { re: /^Question (\d+) of (\d+)$/, make: function (m) { return 'السؤال: ' + arDigits(m[1]) + ' من ' + arDigits(m[2]); } },
        { re: /^(\d+) of (\d+) done$/, make: function (m) { return 'خلصت ' + arDigits(m[1]) + ' من ' + arDigits(m[2]); } },
        { re: /^About (.+)$/, make: function (m) { return 'عن ' + m[1]; } },
        { re: /^(\d+) questions · (\d+) types$/, make: function (m) { return 'الأسئلة: ' + arDigits(m[1]) + ' — الأنواع: ' + arDigits(m[2]); } },
        { re: /^Recording (\d+):(\d+)$/, make: function (m) { return 'بنسجل ' + arDigits(m[1]) + ':' + arDigits(m[2]); } },
        { re: /^(\d+):(\d+) · Today only$/, make: function (m) { return arDigits(m[1]) + ':' + arDigits(m[2]) + ' · النهاردة بس'; } },
        /* the gallery's own counter: "1 of 1" is the room counting its memories,
           not a line anyone wrote */
        { re: /^(\d+) of (\d+)$/, make: function (m) { return arDigits(m[1]) + ' من ' + arDigits(m[2]); } },
        /* the media library's own counter */
        { re: /^Items: (\d+)$/, make: function (m) { return 'الحاجات: ' + arDigits(m[1]); } },
        /* the photo manager counts its photos, and Arabic counts them in three
           different shapes, so the number decides the word */
        { re: /^(\d+) photos?$/,
          make: function (m) {
            var n = Number(m[1]);
            if (n === 0) return 'مفيش صور';
            if (n === 1) return 'صورة واحدة';
            if (n === 2) return 'صورتين';
            return arDigits(n) + (n <= 10 ? ' صور' : ' صورة');
          } },
        { re: /^(\d+) photos are kept more than once\. The copies are marked below\.$/,
          make: function (m) { return 'فيه ' + arDigits(m[1]) + ' صور متحفظة أكتر من مرة. النسخ الزيادة متعلّمة تحت.'; } },
        { re: /^Opens on (.+)$/, make: function (m) { return 'بتفتح يوم ' + m[1]; } },
        { re: /^Opens at (.+)$/, make: function (m) { return 'بتفتح الساعة ' + m[1]; } },
        { re: /^Every (.+), every year$/, make: function (m) { return 'كل ' + m[1] + '، كل سنة'; } },
        { re: /^You are at (\d+) of (\d+)\. Rest if you want to, there is no hurry\.$/,
          make: function (m) { return 'إنت عند ' + arDigits(m[1]) + ' من ' + arDigits(m[2]) + '. ارتاح لو حابب، مفيش استعجال.'; } }
    ];

    function patternFor(text) {
        for (var i = 0; i < PATTERNS.length; i++) {
            var m = String(text).match(PATTERNS[i].re);
            if (m) return PATTERNS[i].make(m);
        }
        return null;
    }

    /* The room's own chrome. The modal holds the card titles; the today card
       and the tab bar are the rest of what a person reads before they type
       anything. What the couple wrote is excluded outright, not left to the
       exact-match rule. */
    /* The room is not one container: cards mount, sheets are built, and the
       modules that own them (plant, know-me, the moments cards) render after
       this file has walked the page once. Walking only a few containers left
       every late label in English, so the walk is the page - and what the
       couple typed is excluded outright rather than trusted to the exact-match
       rule alone. */
    var SCOPE = ['body'];
    /* What the couple wrote is excluded outright. The story, the moments feed and
       a pinned note are containers of their own words, and a table entry as short
       as "Keep" or "Done" must never reach one of them: exact match is not enough
       when the whole note is one common word. */
    var SKIP_SUBTREE = '[contenteditable=""], [contenteditable="true"], [data-zk-keep], [data-zk-user], ' +
        '#new-note-content, #journal-main, #journal-typearea, #g-msg, [id^="new-note"], [id^="msg-"], ' +
        '#ui-msg, #zk-moments-feed';

    function roots() {
        var out = [];
        SCOPE.forEach(function (sel) {
            var found = document.querySelectorAll(sel);
            Array.prototype.forEach.call(found, function (el) {
                if (out.indexOf(el) === -1) out.push(el);
            });
        });
        if (!out.length && document.body) out.push(document.body);
        return out;
    }
    /* A container that holds the couple's words is skipped whole, because a
       table entry as short as "Keep" must never reach their text. The site's
       own lines that live inside such a container - the empty state of the
       moments feed, for one - carry data-zk-site, and those are walked. */
    var SITE_LINE = '[data-zk-site]';
    function skipped(el) {
        try {
            if (el.closest && el.closest(SKIP_SUBTREE) && !(el.closest && el.closest(SITE_LINE))) return true;
        } catch (e) { /* older browser */ }
        return !!(el.matches && el.matches(KEEP));
    }


    /* The room rewrites its own labels as data arrives: the plant's status line
       is written again on every render with a new number in it. A node marked
       with the English we translated from would then keep that mark, and the
       next pass would look up a string that is no longer on the page - which is
       why the growth lines stayed English while the paragraph under them (which
       the room never rewrites) was translated.

       So a node remembers both halves: the English it came from and the Arabic
       that was written. If neither the text nor the mark agree with the Arabic
       we wrote, the mark belongs to a string that is gone, and the node is
       treated as new. */
    var MARKVAL = 'data-zk-ar-val';
    var MARKDIR = 'data-zk-ar-dir';

    /* A node translated in place is still an LTR node holding RTL text, so every
       style in the room keyed on [dir="rtl"] - the panel's Cairo, spacing,
       alignment, punctuation - silently skips exactly the strings this module
       touches. The direction is set where the text is set, and put back with it.
       Only where it would otherwise be wrong: a node whose parent already reads
       right-to-left is left alone. */
    function setDir(el) {
        if (el.getAttribute(MARKDIR) !== null) return;
        var parent = el.parentNode;
        var inherited = parent && parent.getAttribute ? parent.getAttribute('dir') : null;
        if (inherited === 'rtl') return;
        el.setAttribute(MARKDIR, el.getAttribute('dir') || '');
        el.setAttribute('dir', 'rtl');
        el.setAttribute('lang', 'ar');
    }
    function clearDir(el) {
        var was = el.getAttribute(MARKDIR);
        if (was === null) return;
        if (was) el.setAttribute('dir', was); else el.removeAttribute('dir');
        el.removeAttribute('lang');
        el.removeAttribute(MARKDIR);
    }

    function forget(el) {
        el.removeAttribute(MARK);
        el.removeAttribute(MARKVAL);
        clearDir(el);
    }

    function elementPass(el, lang) {
        var now = (el.textContent || '').trim();
        var marked = el.getAttribute(MARK);
        if (lang === 'ar') {
            if (marked) {
                var wrote = el.getAttribute(MARKVAL);
                var stillOurs = wrote ? (now === wrote) : (function () {
                    var was = arabicFor(marked);
                    return !!was && now === was.value;
                })();
                if (!stillOurs) { forget(el); marked = null; }
            }
            var hit = arabicFor(marked || now);
            if (hit) {
                if (!marked) el.setAttribute(MARK, hit.key);
                if (now !== hit.value) {
                    el.textContent = hit.value;
                    el.setAttribute(MARKVAL, hit.value);
                    setDir(el);
                }
                return;
            }
            if (marked) return;
            var made = patternFor(now);
            if (made && made !== now) {
                el.setAttribute(MARK, now);
                el.textContent = made;
                el.setAttribute(MARKVAL, made);
                setDir(el);
            }
        } else if (marked) {
            el.textContent = marked;
            forget(el);
        }
    }

    /* A label can be split by an icon - the moments hint is an <i> and then
       "Photos · Tap to flip" - and a whole-element pass never sees it, because
       the element has children. The text nodes between the children are
       translated in place, and each one remembers the English it came from and
       the Arabic written, the same way an element does. */
    var TEXTMARK = (typeof WeakMap === 'function') ? new WeakMap() : null;
    function textPass(el, lang) {
        if (!TEXTMARK || !el.childNodes) return;
        Array.prototype.forEach.call(el.childNodes, function (node) {
            if (!node || node.nodeType !== 3) return;
            var raw = node.nodeValue == null ? '' : String(node.nodeValue);
            var now = raw.trim();
            if (!now) return;
            var held = TEXTMARK.get(node) || null;
            if (lang === 'ar') {
                if (held && now !== held.value) { TEXTMARK.delete(node); held = null; }
                var hit = arabicFor(held ? held.key : now);
                var value = hit ? hit.value : (held ? null : patternFor(now));
                if (value && value !== now) {
                    if (!held) TEXTMARK.set(node, { key: hit ? hit.key : now, value: value });
                    node.nodeValue = raw.replace(now, value);
                    if (node.parentNode) setDir(node.parentNode);
                }
            } else if (held) {
                node.nodeValue = raw.replace(now, held.key);
                TEXTMARK.delete(node);
                if (node.parentNode) clearDir(node.parentNode);
            }
        });
    }

    /* Two of the room's labels are attributes, not text: the chat box's
       placeholder and the gear's aria-label. Only a value that is exactly a
       table entry is touched, and a couple's own editing areas are skipped, so
       nothing anybody typed is ever translated. */
    var ATTRS = ['placeholder', 'aria-label', 'title'];
    var ATTRMARK = (typeof WeakMap === 'function') ? new WeakMap() : null;
    function attrSkipped(el) {
        try { return !!(el.closest && el.closest(SKIP_SUBTREE)); } catch (e) { return false; }
    }
    function attrPass(el, lang) {
        if (!ATTRMARK || !el.getAttribute) return;
        var held = ATTRMARK.get(el) || null;
        ATTRS.forEach(function (name) {
            if (!el.hasAttribute(name)) return;
            var now = el.getAttribute(name);
            var key = (held && held[name]) ? held[name] : now;
            if (lang === 'ar') {
                var hit = arabicFor(key);
                if (!hit) return;
                if (!held) { held = {}; ATTRMARK.set(el, held); }
                held[name] = key;
                if (now !== hit.value) el.setAttribute(name, hit.value);
            } else if (held && held[name]) {
                el.setAttribute(name, held[name]);
                delete held[name];
            }
        });
    }

    /* ---- the room's own counters -------------------------------------------
       Arabic-Indic digits wherever the room counts. A Western digit inside
       Egyptian Arabic reads as machine-made, and a digit that starts a run
       lands on the wrong side of the word in RTL, so the count is written in
       the same digits as the words around it.

       The list is explicit, and that is the whole safety of it: every entry is
       an element whose text the room writes itself. Nothing a couple typed can
       be in one of them - their words live in the story, the notes, the
       letters, the chat and the journal, and not one of those is here. Their
       own digits (a birthday, a date they chose, a number in a note) are never
       touched, because the room only counts inside these.

       Only the digits change. The words in the line stay as they are: this
       module does not invent Arabic, and a line that has no Arabic yet keeps
       its English words and gets Arabic digits. */
    var COUNTED = [
        '#ui-day',                    /* days together */
        '#days-next-milestone',       /* the next milestone line */
        '#note-counter',              /* the notes deck: "1 / 6" */
        '#jn-curr-count', '#jn-total-count',  /* missions completed */
        '#journal-page-num',          /* "Page 1" */
        '#zk-jv-count',               /* the versions drawer's count */
        '#zk-moments-count-badge', '#zk-ritual-progress-badge',
        '#zk-pet-today-badge',        /* the pot's disc: today's things waiting */
        '#zk-branch-count-sunny', '#zk-branch-count-talk', '#zk-branch-pop-count',
        '#zk-pm-badge', '#zk-pm-count',
        '#zk-floating-pet-tag',       /* the plant's tag: its level */
        '#zk-ipod-elapsed', '#zk-ipod-left', '.zk-ipod-time',
        '#g-timer',                   /* the game's clock */
        '#glass-alpha-val', '#vaultState-wallblur-val',
        '#u-shop-coins',              /* the room's own points */
        '#zk-chat-badge', '#partner-vibe-time',
        '.zk-today-card-count', '.zk-tab-count',
        '[data-zk-count]'             /* a counter the room draws with no id */
    ];

    var NUMMARK = (typeof WeakMap === 'function') ? new WeakMap() : null;
    function arNumber(s) {
        return String(s == null ? '' : s).replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
    }
    /* text nodes, not the element's whole text: the counter's own markup (an
       icon beside the number, a superscript) is left exactly where it is */
    function numberWalk(node, lang) {
        Array.prototype.forEach.call(node.childNodes || [], function (child) {
            if (child.nodeType === 1) { numberWalk(child, lang); return; }
            if (child.nodeType !== 3) return;
            var raw = String(child.nodeValue == null ? '' : child.nodeValue);
            var held = NUMMARK.get(child) || null;
            if (lang === 'ar') {
                if (!/[0-9]/.test(raw)) return;
                NUMMARK.set(child, raw);
                child.nodeValue = arNumber(raw);
            } else if (held !== null) {
                /* back to English: the digits the room wrote, not a guess */
                child.nodeValue = held;
                NUMMARK.delete(child);
            }
        });
    }
    /* The words pass skips the journal, because the couple writes in it. The
       journal's page number is a counter that happens to live there, so the
       counters use a narrower guard: only an editing area, or a node the room
       marks as the couple's, keeps its digits. Every counter is named in the
       list above rather than found by shape, so nothing a couple typed can
       reach this pass. */
    function numSkipped(el) {
        try {
            return !!(el.closest && el.closest('[contenteditable=""], [contenteditable="true"], [data-zk-keep], [data-zk-user]'));
        } catch (e) { return false; }
    }
    /* A digit the room writes in Arabic has to be drawn by a face that has
       those digits. The day counter wears the theme's Latin display face, so
       its Arabic-Indic digits fell through to a generic - and a count drawn by
       a face nobody chose reads as a different number. The Arabic face goes in
       front of the stack for a counted element, and a counter keeps normal
       tracking: the Latin display face carries negative tracking, which is
       wrong on anything holding Arabic and squeezes the digits together.
       Only a stack whose Arabic family sits behind a generic is touched, so a
       couple's own Arabic pick is left alone; English puts back what was
       there. */
    var GENERIC_FAMILIES = ['sans-serif', 'serif', 'monospace', 'cursive', 'fantasy',
        'system-ui', '-apple-system', 'blinkmacsystemfont'];
    var FACEMARK = (typeof WeakMap === 'function') ? new WeakMap() : null;
    function faceForDigits(el, lang) {
        if (!FACEMARK || !el || !el.style) return;
        if (lang !== 'ar') {
            if (!FACEMARK.has(el)) return;
            var was = FACEMARK.get(el) || {};
            if (was.f) el.style.setProperty('font-family', was.f, was.fp || '');
            else el.style.removeProperty('font-family');
            if (was.l) el.style.setProperty('letter-spacing', was.l, was.lp || '');
            else el.style.removeProperty('letter-spacing');
            FACEMARK.delete(el);
            return;
        }
        var cs = null;
        try { cs = window.getComputedStyle(el); } catch (e) { return; }
        if (!cs) return;
        var fam = String(cs.fontFamily || '');
        if (!fam) return;
        var parts = fam.split(',').map(function (s) {
            return s.trim().replace(/^["']|["']$/g, '').toLowerCase();
        });
        var atArabic = -1, atGeneric = -1;
        for (var i = 0; i < parts.length; i++) {
            if (atArabic < 0 && ARABIC_FAMILIES.indexOf(parts[i]) !== -1) atArabic = i;
            if (atGeneric < 0 && GENERIC_FAMILIES.indexOf(parts[i]) !== -1) atGeneric = i;
        }
        if (atArabic >= 0 && (atGeneric < 0 || atArabic < atGeneric)) return;
        if (!FACEMARK.has(el)) {
            FACEMARK.set(el, {
                f: el.style.getPropertyValue('font-family'),
                fp: el.style.getPropertyPriority('font-family'),
                l: el.style.getPropertyValue('letter-spacing'),
                lp: el.style.getPropertyPriority('letter-spacing')
            });
        }
        el.style.setProperty('font-family', '"IBM Plex Sans Arabic", ' + fam, 'important');
        el.style.setProperty('letter-spacing', 'normal', 'important');
    }

    function numberPass(lang) {
        if (!NUMMARK) return;
        COUNTED.forEach(function (sel) {
            var found;
            try { found = document.querySelectorAll(sel); } catch (e) { return; }
            Array.prototype.forEach.call(found, function (el) {
                if (!el || numSkipped(el)) return;
                numberWalk(el, lang);
                faceForDigits(el, lang);
            });
        });
    }

    /* Three things in the room are seeded by the site, not typed by the couple:
       the Daily Msg a new vault starts with, and the three Our Words cards.
       They were translated for an Arabic room. His call on Dec 31: those are
       the words a couple reads as feeling rather than as interface, so they
       stay exactly as the site seeds them, in English, while the room's chrome
       stays Arabic. The rule that nothing a couple typed is ever translated
       still holds: a node is touched only when its whole text is one of the
       site's own seeded lines, and only inside the two containers below.

       They are also turned round rather than left to the page: an English
       sentence that ends in a heart puts the heart on the wrong side once the
       page runs right to left, so a seeded line is laid out left to right
       inside an Arabic room. The direction and the lang are remembered and put
       back when the room goes back to English. */
    var SEEDED = {
        'You make my heart smile perfectly ❤️': 1,
        /* the room draws the heart as its own image, so the text node is
           left without it - the same sentence has to match both ways */
        'You make my heart smile perfectly': 1,
        'always': 1,
        "I'm always with you": 1,
        'forever': 1,
        'I never stop loving you': 1,
        'eternally': 1,
        "IT'S YOU,": 1,
        'ONLY YOU': 1
    };
    var SEEDED_IDS = ['ui-dm', 'sec-qts'];
    var SEEDDIR = 'data-zk-seed-dir';
    function seedHost(host) {
        if (!host || !host.getAttribute) return;
        if (host.getAttribute(SEEDDIR) !== null) return;
        var prior = host.getAttribute(MARKDIR);
        if (prior === null) prior = host.getAttribute('dir') || '';
        host.setAttribute(SEEDDIR, prior);
        if (host.getAttribute('dir') !== 'ltr') host.setAttribute('dir', 'ltr');
        if (host.getAttribute('lang') !== 'en') host.setAttribute('lang', 'en');
    }
    function unseedHost(host) {
        if (!host || !host.getAttribute) return;
        var prior = host.getAttribute(SEEDDIR);
        if (prior === null) return;
        if (prior) host.setAttribute('dir', prior); else host.removeAttribute('dir');
        host.removeAttribute('lang');
        host.removeAttribute(SEEDDIR);
    }
    function seededWalk(el, lang) {
        Array.prototype.forEach.call(el.childNodes || [], function (node) {
            if (node.nodeType === 1) { seededWalk(node, lang); return; }
            if (node.nodeType !== 3) return;
            var now = String(node.nodeValue == null ? '' : node.nodeValue).trim();
            if (!now) return;
            var host = node.parentNode;
            if (!host || !host.getAttribute) return;
            if (lang === 'ar' && Object.prototype.hasOwnProperty.call(SEEDED, now)) seedHost(host);
            else unseedHost(host);
        });
    }
    function seededPass(lang) {
        SEEDED_IDS.forEach(function (id) {
            var box = $(id);
            if (box) seededWalk(box, lang);
        });
    }

    /* ---- the letters themselves --------------------------------------------
       A couple picks the room's font from the picker, and the picker's fonts
       are Latin: Pacifico, Poppins, Dancing Script, Quicksand. None of them
       draws an Arabic letter, so every Arabic word in the room fell through to
       whatever the phone calls sans-serif - which on Android is not a font
       anybody chose, and is what he saw and called ugly.

       The rule: in an Arabic room, a font that cannot draw Arabic is followed by
       one that can. A stack that already names an Arabic family is left exactly
       as it is, so a couple who picked one of the picker's Arabic fonts keeps
       their choice, and an English room is not touched at all. The original
       inline value is kept so switching back to English restores it. */
    var ARABIC_FAMILIES = ['ibm plex sans arabic', 'noto sans arabic', 'cairo', 'almarai', 'tajawal',
        'amiri', 'aref ruqaa', 'alexandria', 'noto kufi arabic', 'tahoma', 'geeza pro', 'segoe ui'];
    var AR_FALLBACK = 'Cairo';
    var FONTMARK = (typeof WeakMap === 'function') ? new WeakMap() : null;

    function stackHasArabic(family) {
        var f = String(family || '').toLowerCase();
        for (var i = 0; i < ARABIC_FAMILIES.length; i++) {
            if (f.indexOf(ARABIC_FAMILIES[i]) !== -1) return true;
        }
        return false;
    }

    function fontPass(lang) {
        if (!FONTMARK) return;
        var scope = roots();
        scope.forEach(function (room) {
            var all = room.querySelectorAll('*');
            Array.prototype.forEach.call(all, function (el) {
                if (!el || el.nodeType !== 1) return;
                if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'svg') return;
                if (!String(el.textContent || '').trim()) return;
                if (lang === 'ar') {
                    var cs = null;
                    try { cs = window.getComputedStyle(el); } catch (e) { return; }
                    if (!cs || stackHasArabic(cs.fontFamily)) return;
                    if (!FONTMARK.has(el)) {
                        /* the page sets some of these fonts inline and marked
                           important, so the fallback goes in the same way: same
                           weight, written after, and the original value and its
                           priority are kept to be put back in English */
                        FONTMARK.set(el, {
                            v: el.style.getPropertyValue('font-family'),
                            p: el.style.getPropertyPriority('font-family')
                        });
                    }
                    el.style.setProperty('font-family', cs.fontFamily + ', ' + AR_FALLBACK, 'important');
                } else if (FONTMARK.has(el)) {
                    var was = FONTMARK.get(el) || {};
                    if (was.v) el.style.setProperty('font-family', was.v, was.p || '');
                    else el.style.removeProperty('font-family');
                    FONTMARK.delete(el);
                }
            });
        });
    }

    /* Some of the room's font rules are written with !important, and an inline
       font-family cannot win against those - so the Arabic fallback is added to
       the rules themselves: each rule that fixes a font that cannot draw Arabic
       gets a twin right beside it with the same selector, the same family and an
       Arabic family after it. Same weight, so it wins on order. Done once per
       page and only in an Arabic room. */
    var IMPORTANT_DONE = false;

    function importantFontPass() {
        if (IMPORTANT_DONE) return;
        IMPORTANT_DONE = true;
        var sheets = [];
        try { sheets = Array.prototype.slice.call(document.styleSheets); } catch (e) { return; }
        sheets.forEach(function (sheet) {
            var rules = null;
            try { rules = sheet.cssRules; } catch (e) { return; }   /* cross-origin: not ours */
            if (!rules) return;
            var list = [];
            for (var i = 0; i < rules.length; i++) list.push(rules[i]);
            list.forEach(function (rule) {
                try {
                    if (!rule.style || !rule.selectorText) return;
                    var fam = rule.style.getPropertyValue('font-family');
                    if (!fam || stackHasArabic(fam)) return;
                    var important = rule.style.getPropertyPriority('font-family') === 'important';
                    if (!important) return;
                    var copy = rule.selectorText + ' { font-family: ' + fam + ', ' + AR_FALLBACK + ' !important; }';
                    sheet.insertRule(copy, rules.length);
                } catch (e) { }
            });
        });
    }

    function apply(lang) {
        var root = document.documentElement;
        root.setAttribute('data-zk-lang', lang);
        root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
        var scope = roots();
        var seen = [];
        scope.forEach(function (room) {
            /* b and strong are in the list for a reason: the open-when card puts
               its title in a <b>, so the one string the room seeds itself was
               never walked at all. */
            var nodes = room.querySelectorAll('span, button, div, h1, h2, h3, h4, p, li, label, a, b, strong, em, small');
            Array.prototype.forEach.call(nodes, function (el) {
                if (seen.indexOf(el) !== -1) return;
                seen.push(el);
                if (skipped(el)) return;
                if (el.children && el.children.length) { textPass(el, lang); return; }
                elementPass(el, lang);
            });
            var labelled = room.querySelectorAll('[placeholder], [aria-label], [title]');
            Array.prototype.forEach.call(labelled, function (el) {
                if (attrSkipped(el)) return;
                attrPass(el, lang);
            });
        });
        seededPass(lang);
        numberPass(lang);
        fontPass(lang);
        if (lang === 'ar') importantFontPass();
        var btn = $('zk-lang-switch');
        if (btn) {
            /* both languages are on the switch and the one in use is filled, so
               it says what the room is now as well as what it can become. Every
               write is guarded: an unconditional write here is a mutation on
               every pass, and an observer that reacts to its own writes never
               stops. */
            if (!btn.querySelectorAll('.zk-lang-opt').length) paintSwitch(btn);
            Array.prototype.forEach.call(btn.querySelectorAll('.zk-lang-opt'), function (opt) {
                var on = opt.getAttribute('data-lang') === lang;
                if (opt.classList && opt.classList.contains('is-on') !== on) opt.classList.toggle('is-on', on);
                if (opt.getAttribute('aria-pressed') !== String(on)) opt.setAttribute('aria-pressed', String(on));
            });
            var label = lang === 'ar' ? 'اللغة: عربي. اضغط EN للإنجليزي' : 'Language: English. Tap ع for Arabic';
            if (btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
        }
    }

    /* The choice follows the person, not the phone: the room keeps a language
       per side in the vault, which is what the page already reads when it
       loads. This device's copy is written first and stays right even when the
       database is unreachable. */
    function persist(next) {
        try {
            var id = vaultId();
            if (!id || !window.firebase || !firebase.database) return;
            var write = firebase.database().ref('users/' + id + '/settings/lang/' + side()).set(next);
            if (write && write.catch) write.catch(function () { /* the device keeps it */ });
        } catch (e) { /* the choice is kept on this device either way */ }
    }

    function choose(lang) {
        var next = lang === 'ar' ? 'ar' : 'en';
        try {
            var id = vaultId();
            localStorage.setItem(CHOICE + '_' + id + '_' + side(), next);
            localStorage.setItem(CHOICE, next);
        } catch (e) { /* the page still switches for this visit */ }
        apply(next);
        announce(next);
        persist(next);
        return next;
    }

    /* The direction comes from what the room is showing, not from storage: a
       stored value and a rendered page can disagree for a moment after a reload,
       and the switch used to read the stored one, so the first tap after a flip
       did nothing. One delegated handler on the document also survives the
       corner sheet being rebuilt, which a listener bound to the button does
       not. */
    function toggle() {
        var shown = document.documentElement.getAttribute('data-zk-lang') || current();
        return choose(shown === 'ar' ? 'en' : 'ar');
    }

    function paintSwitch(btn) {
        btn.innerHTML = '';
        [['ar', 'ع'], ['en', 'EN']].forEach(function (pair) {
            var opt = document.createElement('span');
            opt.className = 'zk-lang-opt';
            opt.setAttribute('data-lang', pair[0]);
            opt.textContent = pair[1];
            btn.appendChild(opt);
        });
    }

    /* In the room's own head, beside the close button, so it is there on every
       tab of the room and not buried in a settings sheet. */
    function mountSwitch() {
        if ($('zk-lang-switch')) return;
        var head = $('zk-modal-head') || document.querySelector('#zk-corner-modal .zk-modal-head');
        if (!head) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'zk-lang-switch';
        b.className = 'zk-lang-switch';
        b.setAttribute('data-zk-keep', '');
        var close = $('zk-btn-close-modal');
        if (close && close.parentNode === head) head.insertBefore(b, close);
        else head.appendChild(b);
    }

    function bindSwitch() {
        if (bindSwitch.done) return;
        bindSwitch.done = true;
        document.addEventListener('click', function (e) {
            var t = e && e.target;
            var hit = (t && t.closest) ? t.closest('#zk-lang-switch') : null;
            if (!hit) return;
            if (e.preventDefault) e.preventDefault();
            if (e.stopPropagation) e.stopPropagation();
            var opt = (t && t.closest) ? t.closest('#zk-lang-switch .zk-lang-opt') : null;
            if (opt && opt.getAttribute('data-lang')) choose(opt.getAttribute('data-lang'));
            else toggle();
        }, true);
    }

    function boot() {
        /* a translation layer must never be able to take the room with it */
        if (!enabled()) return;
        try { start(); } catch (e) { /* the room runs exactly as it did before */ }
    }

    /* One observer for the whole chrome, disconnected while we write. A layer
       that observes its own writes is a loop: every text change fires the
       observer, the observer translates, translating is a change. This hung the
       page the first time it was switched on. */
    var mo = null;
    function observe(on) {
        if (!mo) return;
        try {
            if (on) {
                var target = document.body || document.documentElement;
                if (target) mo.observe(target, { childList: true, subtree: true, characterData: true });
            } else mo.disconnect();
        } catch (e) { /* an observer that will not settle must not stop the room */ }
    }
    /* A pass is not free: it walks the page. So it runs only when something has
       happened that could have changed the page - a mutation, a tap that built
       a sheet, a language change - and it returns before walking when nothing
       has. "No-op" has to mean it does not walk, not that it walks and finds
       nothing: on a cheap phone that is the difference between free and a
       stutter. The duration of the last real pass is kept where anyone can read
       it, so the cost on a real room is a number rather than an opinion. */
    var dirty = true;
    function now() {
        try { if (window.performance && performance.now) return performance.now(); } catch (e) { }
        return Date.now();
    }
    function pass(force) {
        if (!force && !dirty) return;
        dirty = false;
        var t0 = now();
        observe(false);
        try { mountSwitch(); apply(current()); } finally { observe(true); }
        lastPassMs = Math.round((now() - t0) * 10) / 10;
    }
    var lastPassMs = null;

    /* The modules that render the plant, the Know Me card and the today strip
       keep their own tables and rebuild when they are told the language. They
       were never told on a cold load, so they painted English inside an Arabic
       room. Told once per change, not once per pass: a listener that re-renders
       on every pass would keep the observer busy forever. */
    function announce(lang) {
        if (announce.last === lang) return;
        announce.last = lang;
        try { document.documentElement.setAttribute('lang', lang === 'ar' ? 'ar' : 'en'); } catch (e) { }
        try {
            if (!window.ZK_I18N) window.ZK_I18N = { set: function (l) { choose(l); } };
            window.ZK_I18N.lang = lang;
        } catch (e) { }
        try { document.dispatchEvent(new CustomEvent('athar:lang', { detail: { lang: lang } })); } catch (e) { }
    }

    var passTimer = null;
    function schedulePass(delay) {
        if (passTimer) return;
        passTimer = setTimeout(function () {
            passTimer = null;
            if (document.hidden) { dirty = true; return; }
            try { pass(); } catch (e) { }
        }, delay == null ? 250 : delay);
    }

    function start() {
        mountSwitch();
        bindSwitch();
        announce(current());
        /* A pass is a walk of the whole room - three thousand nodes - and the
           room mutates constantly: the clock, the plant's numbers, presence, a
           snapshot landing. Running the walk on every mutation batch was the
           room's own jank: the observer fired, the pass rewrote text, the rewrite
           was another mutation, and a phone sat in that loop. One timer that
           cannot be re-armed while it waits coalesces all of it into one pass a
           quarter second, and a hidden page does not walk at all - it is caught
           up by the visibility listener below when it comes back. */
        if (window.MutationObserver) {
            mo = new MutationObserver(function () { dirty = true; schedulePass(250); });
        }
        pass();
        /* The observer only sees what changes after it is attached. On a room
           that has been open before, the modules that own the cards paint once,
           during their own start-up, and if that start-up runs before this one
           the page is already finished when the observer arrives: nothing moves,
           nothing fires, and the cards stay English for the life of the room.
           That is why a brand-new room reads Arabic and an old one does not.
           So the pass also runs at a few settled moments - no timer loop, no
           polling, just the moments a page stops changing. */
        [250, 1000, 2500].forEach(function (ms) { setTimeout(function () { try { pass(); } catch (e) { } }, ms); });
        try { window.addEventListener('load', function () { try { pass(); } catch (e) { } }); } catch (e) { }
        try { document.addEventListener('visibilitychange', function () { if (!document.hidden) { try { pass(); } catch (e) { } } }); } catch (e) { }
        /* a sheet built on a tap is painted after the handler that built it */
        try {
            var tapTimer = null;
            document.addEventListener('click', function () {
                dirty = true;
                if (tapTimer) return;
                tapTimer = setTimeout(function () {
                    tapTimer = null;
                    try { pass(); } catch (e) { }
                }, 120);
            }, true);
        } catch (e) { }
        document.addEventListener('athar:today', function () { pass(); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    /* The vault reads the couple's stored language after the room has already
       painted (the database answers late). When that happens the page sets the
       attribute; this is what makes the text follow it. */
    function reapply() {
        if (!enabled()) return;
        try {
            pass(true);
            announce(current());
        } catch (e) { /* the room keeps running in the language it had */ }
    }

    window.RoomLang = {
        table: AR, current: current, choose: choose, apply: apply, siteLang: siteLang,
        enabled: enabled, toggle: toggle, patternFor: patternFor, reapply: reapply,
        lastPassMs: function () { return lastPassMs; },
        pass: function (force) { pass(force); },
        fontPass: fontPass
    };
    /* A browser dialog is not a node: confirm and alert draw outside the page,
       so the word pass can never reach them and they stayed English inside an
       Arabic room. These two answer in the room's language. They are also the
       guard for a page where this file did not load: the caller falls back to
       the browser's own English. */
    window.zkSay = function (en, ar) {
        try {
            return document.documentElement.getAttribute('data-zk-lang') === 'ar' ? ar : en;
        } catch (e) { return en; }
    };
    window.zkAsk = function (en, ar) { return window.confirm(window.zkSay(en, ar)); };
})();
