/* the landing speaks Arabic or English, and the customer picks which */
    (function () {
        var EN = {
            "NFC · صفحة خاصة": "NFC · a private page",
            "اطلب على واتساب": "Order on WhatsApp",
            "بلون التصميم، وبيتحط على أي حاجة.": "in your colours, and it sticks to anything.",
            "أثر Magic Card": "Athr Magic Card",
            "200 جنيه + التوصيل": "200 EGP + delivery",
            /* the hero writes its price with Arabic-Indic digits, so the line
               above never matched it and an English page kept "٢٠٠ جنيه" and
               "+ التوصيل" in Arabic. The number is the same one; only its
               script changes. */
            "٢٠٠ جنيه": "200 EGP",
            "+ التوصيل": "+ delivery",
            "اسمك": "your name",
            "رقم موبايلك": "your phone number",
            "اكتب رقم موبايلك الأول عشان نقدر نكلمك.": "Write your phone number first so we can call you.",
            "اكتب رقم موبايل صح، 11 رقم بيبدأ بـ 01.": "Write a correct mobile number: 11 digits starting with 01.",
            "الاسم اللي هنكلمك بيه": "The name we will call you",
            "التصميم مقفول دلوقتي، هيفتح قريب.": "The design is locked for now. It opens soon.",
            "2. Send to أثر": "2. Send to Athr",
            "أثر.": "Athr.",
            "Your full name": "اسمك بالكامل",
            "Area": "المنطقة",
            "Street, building, floor, flat": "الشارع، العمارة، الدور، الشقة",
            "Street and building": "الشارع والعمارة",
            "Anything we should know? (optional)": "حاجة تحب تقولها؟ (اختياري)",
            "A gift note, a landmark, a time that suits you": "كلمة هدية، علامة مميزة، وقت يناسبك",
            "مراجعة": "Review",
            "غيّر": "Change",
            "بتصمم": "Designing",
            "كارت الحبيب": "Boyfriend card",
            "كارت الحبيبة": "Girlfriend card",
            "ارسم": "Draw",
            "أحسن صورة هي المربعة. بتقعد في البرواز على شمال الكارت، وتقدر تكبّرها وتلفّها من هنا.": "A square photo works best. It sits in the frame on the left of the card, and you can zoom and turn it here.",
            "اختار صورة": "Choose a photo",
            "ارفع خلفية": "Upload a background",
            "لون واحد، ووش واحد، وبرواز واحد. اختارهم وخلاص؛ الكارت أهدى مما شكله لما تسيبه في حاله.": "One colour, one face, one frame. Pick them and stop; the card is quieter than it looks when you leave it alone.",
            "حط اللي عايزهم يلاقوه لما يقلبوا الكارت. كل حاجة هنا اختيارية.": "Add what you want them to find when they turn the card over. Everything here is optional.",
            "اختياري. ارسم على الكارت، حرّك حاجات، وخبّي اللي مش عايزه. سيبها والكارت خلص برضه.": "Optional. Draw on the card, move things, hide what you do not want. Skip it and the card is still finished.",
            "اختار وحرّك": "Select and move",
            "كارتين، مطبوعين بالتصميم اللي فوق. راجع السطور، وبعدها كمّل للتوصيل والدفع.": "Two cards, printed with the design above. Check the lines, then carry on to delivery and payment.",
            "تصميمك محفوظ في المتصفح ده. سجّل دخول عشان يفضل على كل الأجهزة.": "Your design is saved in this browser. Sign in to keep it on every device.",
            "بنجهّز تصميمك للطباعة. ثانية واحدة بس!": "We're packaging up your design for production. This takes just a second!",
            "السيرفر مأكدش الطلب. مفيش حاجة بتتطبع، ومفيش حاجة اتخصمت، ومفيش حاجة اتبعتت. متبعتش فلوس لسه.": "Our server did not confirm it. Nothing is being printed, nothing has been charged, and nothing has been sent. Please do not send any money yet.",
            "محفوظ في المتصفح ده. جرّب تاني، أو احفظ الصورة وابعتهالنا عشان نسجّل الطلب بإيدينا.": "It is saved in this browser. Try again, or save the picture and send it to us so we can place the order by hand.",
            "الطقم كارتين، واحد لكل واحد فيكم، في علبة واحدة. صمّم واحد، وبعدها بدّل وصمّم التاني. الاتنين بنفس الشكل.": "A set is two cards, one for each of you, in one box. Design one, then switch and design the other. Both keep the same look.",
            "اقلب لـ": "Flip to",
            "النوع": "Set",
            "الصورة": "Photo",
            "الاسم": "Name",
            "التاريخ": "Date",
            "المكان": "Place",
            "الشكل": "Look",
            "متحطّ": "Added",
            "بنحاول تاني…": "Trying again…",
            "الكارت لمين؟": "Who it's for",
            "الصورة": "Their photo",
            "الاسم": "The name",
            "التاريخ": "The date",
            "المكان": "The place",
            "الشكل": "The look",
            "الضهر": "Back",
            "اللمسات الأخيرة": "Finishing touches",
            "شوفه تاني": "Read it back",
            "كمّل": "Continue",
            "كمّل لإتمام الطلب": "Continue to checkout",
            "مراجعة": "Review",
            "إنت بتصمم كارت الحبيب.": "You are designing the boyfriend card.",
            "إنت بتصمم كارت الحبيبة.": "You are designing the girlfriend card.",
            "طقم الاتنين · كارتين": "His & hers pair · 2 cards",
            "مفيش صورة لسه": "No photo yet",
            "مش متحدد": "Not set",
            "كارت أبيض": "Default white card",
            "ضهر الكارت": "Back of card",
            "مفيش حاجة اتضافت": "Nothing added yet",
            "التوصيل بيتحسب عند الطلب وبيتأكد قبل الشحن": "Delivery is added at checkout and confirmed before dispatch",
            "يومين لتلاتة": "2-3 days",
            "فودافون كاش": "Vodafone Cash",
            "حوّل على": "Transfer to",
            "ادفع بكود": "Pay with code",
            "بنسجّل الطلب…": "Placing order…",
            "أكّد الطلب": "Place order",
            "جرّب تاني": "Try again",
            "ضيف صورة أو اسم قبل ما تكمّل الطلب.": "Add a photo or a name before you check out.",
            "اكتب الاسم اللي الكارت هيتكتب عليه.": "Add the name the card is going to.",
            "شوفه تاني": "Read it back",
            "ده اللي هيوصلك": "This is what you get",
            "طلبك": "Your order",
            "سعر الكارت": "Card price",
            "كمّل": "Continue",
            "بنحفظ تصميمك...": "Saving Your Magic...",
            "ارجع للاستوديو": "Back to the studio",
            "إتمام الطلب": "Checkout",
            "التوصيل والدفع": "Delivery and payment",
            "اقفل صفحة الطلب": "Close checkout",
            "هيتبعت فين": "Where it goes",
            "التوصيل": "Delivery",
            "بنستخدمه للتوصيل وتأكيد التحويل بس.": "Only used to deliver the card and confirm your transfer.",
            "الاسم بالكامل": "Full name",
            "اسمك بالكامل": "Your full name",
            "رقم الواتساب": "WhatsApp number",
            "المندوب بيكلم الرقم ده قبل التوصيل.": "The courier calls this number before delivery.",
            "المحافظة": "Governorate",
            "اختار واحدة": "Choose one",
            "المنطقة": "Area or district",
            "المنطقة": "Area",
            "الشارع والعمارة": "Street and building",
            "الشارع، العمارة، الدور، الشقة": "Street, building, floor, flat",
            "حاجة تحب تقولها؟ (اختياري)": "Anything we should know? (optional)",
            "كلمة هدية، علامة مميزة، وقت يناسبك": "A gift note, a landmark, a time that suits you",
            "هتدفع إزاي": "How you pay",
            "الدفع": "Payment",
            "اختار طريقة، ابعت الإجمالي، وبعدها ابعتلنا صورة التحويل. بنبدأ في نفس اليوم.": "Pick one, send the total, then send us the screenshot. We start the same day.",
            "انسخ": "Copy",
            "ملخص الطلب": "Order summary",
            "الإجمالي": "Total",
            "أكّد الطلب": "Place order",
            "الطلب اتسجل": "Order placed",
            "الطلب": "Order",
            "الكارتين بتوعك في الطابور. فاضل خطوة واحدة: ابعت التحويل.": "Your two cards are in the queue. One step left: send the transfer.",
            "حوّل على": "Pay to",
            "ابعت الإجمالي على الرقم اللي فوق.": "Send the total to the number above.",
            "ابعتلنا صورة التحويل ومعاها رقم طلبك.": "Send us the screenshot with your order number.",
            "بنأكد ونبدأ الطباعة. التوصيل بياخد يومين لتلاتة أيام.": "We confirm and start printing. Delivery takes 2-3 days.",
            "ابعت صورة التحويل": "Send the screenshot",
            "الطلب ما تمّش": "Not placed",
            "طلبك ما اتسجلش": "Your order was not placed",
            "تصميمك مش ضايع": "Your design is not lost",
            "جرّب تاني": "Try again",
            "احفظ تصميمي": "Save my design",
            "ابعتهولنا إحنا بدالها": "Send it to us instead",
            "احفظ الصورة الأول، وبعدها ارفعها في الشات اللي هيفتح.": "Save the picture first, then attach it in the chat that opens.",
            "خطوة ١ من ٨": "Step 1 of 8",
            "الكارت لمين؟": "Who is this card for?",
            "كارت الحبيب": "Boyfriend card",
            "اسمه وصورته": "His name, his photo",
            "كارت الحبيبة": "Girlfriend card",
            "اسمها وصورتها": "Her name, her photo",
            "إنت بتصمم كارت الحبيب.": "You are designing the boyfriend card.",
            "خطوة ٢ من ٨": "Step 2 of 8",
            "الصورة": "Their photo",
            "صورة": "Photo",
            "JPG أو PNG. الصور الكبيرة بتتصغّر قبل ما تترفع.": "JPG or PNG. Large photos are shrunk before they upload.",
            "حجم البرواز": "Frame size",
            "مربع": "Square mode",
            "الصورة جوه البرواز": "Photo inside the frame",
            "حرّك الصورة": "Move the photo",
            "صورة الخلفية": "Background image",
            "حرّكها": "Move it",
            "امسح": "Clear",
            "صورة ورا الكارت كله. سيبها فاضية لو عايز كارت نضيف.": "A photo behind the whole card. Leave it empty for a clean card.",
            "خطوة ٣ من ٨": "Step 3 of 8",
            "الاسم": "The name",
            "الاسم اللي فوق الكارت، والاسم اللي في سطر البيانات.": "The name at the top of the card and the name in the details line.",
            "اللي فوق": "Top label",
            "الاسم اللي فوق": "Top value",
            "الاسم على الكارت": "Name on the card",
            "ورّيه": "Show",
            "خطوة ٤ من ٨": "Step 4 of 8",
            "التاريخ": "The date",
            "اليوم اللي بدأت فيه، أو اليوم اللي بتحتفلوا بيه.": "The day it started, or the day you are celebrating.",
            "التاريخ على الكارت": "Date on the card",
            "خطوة ٥ من ٨": "Step 5 of 8",
            "المكان": "The place",
            "المكان اللي حصل فيه. مدينة، شارع، قهوة، أو أي اسم انتوا الاتنين بتسموه بيه.": "Where it happened. A city, a street, a cafe, whatever the two of you call it.",
            "المكان على الكارت": "Place on the card",
            "خطوة ٦ من ٨": "Step 6 of 8",
            "الشكل": "The look",
            "لون الكارت": "Card colour",
            "نقطة البداية": "Starting point",
            "رخصة الحبيب": "Boyfriend license",
            "شكل الشهادة الرسمية.": "The official certification look.",
            "هوية الحيوان": "Pet identity",
            "للي عنده فرو.": "For the furry one.",
            "هوية نصك التاني": "Soulmate ID",
            "للاتنين.": "For the pair.",
            "كارت فاضي": "Blank card",
            "ابدأ من الصفر.": "Start from nothing.",
            "الخط على الكارت": "Type on the card",
            "إيد": "Handwritten",
            "مشبّك": "Elegant script",
            "بيكسل": "Pixel",
            "تذكرة": "Ticket",
            "برواز": "Frame",
            "من غير برواز": "No frame",
            "ورق دهب": "Gold leaf",
            "نيون": "Neon",
            "تنسيق أكتر": "More styling",
            "لون الحبر": "Ink colour",
            "وش الخط": "Face",
            "Anton": "Anton",
            "برواز الصورة": "Photo frame",
            "برواز الكلام": "Text frame",
            "خطوة ٧ من ٨": "Step 7 of 8",
            "الضهر": "Back",
            "شريط سبوتيفاي": "Spotify bar",
            "أغنية، مطبوعة زي الباركود.": "A song, printed as a barcode.",
            "كود QR": "QR code",
            "لينك يتقرا بالسكان.": "A link they can scan.",
            "تاج التاريخ": "Date tag",
            "تاريخ واحد، على الضهر.": "One date, set on the back.",
            "رسالة": "Message",
            "كلمة منك بكلامك.": "A note in your own words.",
            "لينك سبوتيفاي": "Spotify link",
            "احفظ الأغنية": "Save the song",
            "لينك الكود": "QR link",
            "احفظ اللينك": "Save the link",
            "التاريخ على الضهر": "Date on the back",
            "امسح الضهر": "Clear the back",
            "الحاجة اللي كنت هتقولها لو كنت أجرأ.": "The thing you would say if you were braver.",
            "خطوة ٨ من ٨": "Step 8 of 8",
            "اللمسات الأخيرة": "Finishing touches",
            "لما حد يدوس على الكارت": "Tapping the card",
            "قلم": "Brush",
            "ارسم": "Draw",
            "لون القلم": "Brush colour",
            "سُمك القلم": "Brush thickness",
            "شفافية القلم": "Brush opacity",
            "امسح الرسم كله": "Wipe the drawing",
            "ورّي أو خبّي حاجات في الكارت": "Show or hide parts of the card",
            "الوش": "Front",
            "صورة البروفايل": "Profile photo",
            "عنوان الكارت": "Header title",
            "سطر الاسم": "Name line",
            "سطر التاريخ": "Date line",
            "سطر المكان": "Place line",
            "ورّي أو خبّي صورة البروفايل": "Show or hide Profile photo",
            "ورّي أو خبّي عنوان الكارت": "Show or hide Header title",
            "ورّي أو خبّي سطر الاسم": "Show or hide Name line",
            "ورّي أو خبّي سطر التاريخ": "Show or hide Date line",
            "ورّي أو خبّي سطر المكان": "Show or hide Place line",
            "ورّي أو خبّي شريط سبوتيفاي": "Show or hide Spotify bar",
            "ورّي أو خبّي كود الـ QR": "Show or hide QR code",
            "ورّي أو خبّي تاج التاريخ": "Show or hide Date tag",
            "ورّي أو خبّي الرسالة": "Show or hide Message",
            "أبيض": "White",
            "عاجي": "Ivory",
            "رمادي": "Gray",
            "أصفر": "Yellow",
            "خوخي": "Peach",
            "مرجاني": "Coral",
            "نعناعي": "Mint",
            "مريمية": "Sage",
            "ليموني": "Lime",
            "اختار أي لون": "Pick any colour",
            "ورّي أو خبّي الصورة": "Show or hide the photo",
            "عرض البرواز": "Frame width",
            "طول البرواز": "Frame height",
            "تكبير الصورة": "Photo zoom",
            "لف الصورة": "Photo rotation",
            "حجم خط الاسم": "Name text size",
            "حجم خط التاريخ": "Date text size",
            "حجم خط المكان": "Place text size",
            "وردي": "Rose",
            "بمبي": "Pink",
            "لافندر": "Lavender",
            "بنفسجي": "Purple",
            "نيلي": "Indigo",
            "أزرق": "Blue",
            "سماوي": "Sky",
            "تركوازي": "Cyan",
            "أخضر مزرق": "Teal",
            "عرض شريط سبوتيفاي": "Spotify bar width",
            "طول شريط سبوتيفاي": "Spotify bar height",
            "لون شريط سبوتيفاي": "Spotify accent colour",
            "لون القلم أسود": "Brush colour #000000",
            "لون القلم أبيض": "Brush colour #ffffff",
            "لون القلم أحمر": "Brush colour #ff0000",
            "لون القلم أخضر": "Brush colour #00ff00",
            "لون القلم أزرق": "Brush colour #0000ff",
            "لون القلم أصفر": "Brush colour #ffff00",
            "لون القلم بمبي": "Brush colour #ff00ff",
            "لون القلم برتقالي": "Brush colour #ff8800",
            "ملخص الطلب": "Official Order Summary",
            "تاريخ الطلب": "Order Date",
            "بيانات العميل": "Customer Details",
            "اسم العميل": "Client Name",
            "مش مكتوب": "Not Provided",
            "وصف الطلب": "Item Description",
            "كارت أثر": "Athr Magic Card",
            "الإجمالي": "Total Investment",
            "شامل التصنيع والطباعة والتشغيل": "Includes Production, Printing & Activation",
            "مختومة • وأصلية ومضمونة": "Magic Sealed • Authenticity Guaranteed",
            "تصميمك جاهز!": "Design Confirmed!",
            "كارتك جاهز. عشان تكمّل الطلب، حمّل الملخص وابعتهولنا على واتساب.": "Your magic is ready. To complete your order, download your summary and send it to us on WhatsApp.",
            "١. حمّل الملخص": "1. Download Summary",
            "٢. ابعته لأثر": "2. Send to Athr",
            "رجّعني أعدّل التصميم": "Keep Editing My Design",
            "احكوا حكايتكم": "Tell your story",
            "في كام دقيقة.": "in a few minutes.",
            "اعملوا صفحة حب تفاعلية، وحطوا فيها أحلى لحظاتكم، وخلّوا الكارت أو الستيكر يفتحها بلمسة واحدة.": "Make a page that holds your best moments, and let a card or a sticker open it with one tap.",
            "اعمل صفحتك": "Make your page",
            "أو اطلبه على واتساب": "Or order it on WhatsApp",
            "شوف الأبواب": "See the doors",
            "أثر": "Athr",
            "سارة و عمر": "Sara & Omar",
            "ذكرياتك للأبد": "Yours forever",
            "ميدالية أثر": "The Athr medallion",
            "ظبط الصورة": "Adjust Mode",
            "سارة": "Sarah",
            "القاهرة": "Cairo",
            "معاها:": "With it:",
            "كارت": "Card",
            "ستيكر": "Sticker",
            "ذكريات للأبد": "Memories forever",
            "لمسة واحدة تفتح الصفحة": "One tap opens the page",
            "من فين داخل؟": "Which door is yours?",
            "كل باب وراه حاجة مختلفة. اختار اللي انت رايحله، وتقدر ترجع هنا في أي وقت.": "Every door leads somewhere different. Pick where you are going, and come back here any time.",
            "بيننا": "Between Us",
            "الموقع بتاعكم انتوا الاتنين. صور، لحظات، رسايل، خطط، وعداد أيام.": "Your space, for the two of you only. Photos, moments, messages, plans, and a count of the days.",
            "مفتاح": "Miftah",
            "خزنتك لوحدك. حساباتك وهويتك، ومحدش يفتحها غيرك.": "Your own safe. Your accounts, your identity, and nobody opens it but you.",
            "الدايرة": "The Circle",
            "لأصحابك. لسه بتتبني.": "For your people. Still being built.",
            "قريبًا": "Soon",
            "إيه اللي جوه": "What's in",
            "صندوق أثر": "the Athr box",
            "؟": "?",
            "١": "1",
            "٢": "2",
            "٣": "3",
            "٤": "4",
            "الظرف": "The envelope",
            "ورق متعمول بإيد، بيحفظ الكارت أو الستيكر ويخليه شكله حلو.": "Handmade paper that holds your card or sticker and makes it look good.",
            "صور وذكريات": "Photos and memories",
            "علّق أحلى لحظاتك على الحيطة، وتفضل عايشة على طول.": "Pin your best moments to the wall, and they stay alive.",
            "أغنية الحكاية": "The story song",
            "اختار اللحن اللي بيحكي حكايتكم.": "Pick the tune that tells your story.",
            "شريحة أثر": "The Athr chip",
            "في أي شكل تختاره، بلمسة واحدة بتفتح كل حاجة.": "In whichever form you pick, one tap opens everything.",
            "النبتة اللي": "The plant that",
            "بتكبر معاكم": "grows with you",
            "جوه صفحتكم في نبتة واحدة. مش صورة ولا زينة، دي سجل بيحكي اللي بيحصل بينكم من غير كلام.": "There is one plant inside your page. Not a picture, not decoration: a record that says what is happening between you without words.",
            "الفرع الحيّ": "The living branch",
            "بيكبر من الكلام الحلو": "Grows with sweet notes",
            "الفرع الميّت": "The dead branch",
            "بيفضل معلّق لحد ما تتحل": "Hangs until resolved",
            "كل كلمة حلوة بتكتبوها لبعض بتطلّع ورقة. خمس كلمات، ورقة جديدة، ولحد ما النبتة تبقى شجرة مليانة ورد. يعني حاجة بتكبر في إيديكم انتوا الاتنين، مش في إيد حد تاني.": "Every sweet note you write to each other grows a leaf. Five notes, a new leaf, until the plant becomes a bush in full bloom. Something that grows in your two hands, not in anyone else’s.",
            "وفي نفس الأصيص فرع تاني، ميّت. بيطلع لما تبقى في حاجة معلّقة بينكم، حاجة في «نتكلم فيه» محدش رد عليها. كل ما الحاجات المعلّقة تزيد، الفرع بيتدلدل أكتر.": "In the same pot there is another branch, dead. It grows when something is left hanging between you, something in “To talk about” that nobody answered. The more that is left hanging, the lower it droops.",
            "وأول ما الحاجة تتحل، الفرع بيرجع يتلم، والنبتة تقف لوحدها تاني. مفيش حاجة بتتمسح، ومفيش عقاب. النبتة بس بتوريكم اللي انتوا الاتنين لسه بتقولوه.": "And the moment it is resolved, the branch pulls itself back up and the plant stands on its own again. Nothing is erased, and nothing is a punishment. The plant only shows you what you two are still not saying.",
            "المجموعة": "The collection",
            "بتاعة أثر": "from Athr",
            "الشكل انت اللي تختاره. المحتوى واحد: صفحتكم، واللي بيحبكم يوصلها بلمسة واحدة.": "The form is your choice. The content is the same: your page, which the people who love you open with one tap.",
            "كارت": "Card",
            "بحجم الكارت، بيدخل المحفظة.": "Card-sized, so it fits in a wallet.",
            "ستيكر شفاف": "Clear sticker",
            "بيلزق على الموبايل ومش بيتشاف.": "Sticks to a phone and stays invisible.",
            "ستيكر مطبوع": "Printed sticker",
            "مطبوع بلون التصميم، وبيتحط على أي حاجة.": "Printed in your colours, and it sticks to anything.",
            "ميدالية": "Medallion",
            "بتتعلّق مع المفاتيح أو الشنطة.": "Hangs with your keys or your bag.",
            "الشكل المختار:": "Chosen form:",
            "له": "His",
            "لها": "Hers",
            "أثر · إصدار الأزواج": "Athr · Pairs edition",
            "قالب جاهز": "Ready-made template",
            "اختار القالب": "Pick the template",
            "تصميم من الأول": "From scratch",
            "على مزاجك": "Your way",
            "ابدأ من صفحة فاضية": "Start from a blank page",
            "تجربة جديدة": "Something new",
            "قريب": "Soon",
            "مقفول": "Locked",
            "ثلاث خطوات": "Three steps",
            "بتكلمنا على واتساب": "Message us on WhatsApp",
            "تقولنا الأسماء، وتختار الشكل اللي عاجبكم.": "Tell us the names, and pick the form you want.",
            "الشكل اللي اخترته يوصلك": "Your form arrives",
            "واسمكم عليه، جاهز يتقدم.": "With your names on it, ready to hand over.",
            "تلمسه بالموبايل": "Tap it with a phone",
            "من غير تطبيق ومن غير تسجيل.": "No app, no sign-up.",
            "تستخدمه": "When do you",
            "امتى": "use it",
            "عيد جوازكم": "Your anniversary",
            "رجّع اللحظة اللي قلتم فيها \"أيوه\" للأبد.": "Bring back the moment you said “yes”, forever.",
            "عيد ميلاد": "A birthday",
            "أقرب هدية وصلتهم في حياتهم.": "The closest gift they have ever been given.",
            "بعيد وقريب": "Far and near",
            "تفضلوا قريبين حتى لو بينكم بلاد.": "Stay close, even with countries between you.",
            "من غير مناسبة": "No occasion",
            "فاجئهم يوم تلات الصبح من غير سبب.": "Surprise them on a Tuesday morning for no reason.",
            "ليه": "Why",
            "قرب مالوش مثيل": "A closeness like no other",
            "بيقرّبكم من بعض أكتر.": "It brings you closer to each other.",
            "شغل بإيد": "Made by hand",
            "فن تقدر تلمسه.": "Art you can touch.",
            "سحر في ثانية": "Magic in a second",
            "بيتظبط في ثواني.": "Set up in seconds.",
            "حكايتنا": "Our story",
            "«عملنا أثر لأننا لقينا إن الهدايا الغالية بتتراكم تراب على الرف، والذكريات الرقمية بتتفرّق وتضيع. عايزين نبني كوبري: حاجة تقدر تمسكها في إيدك، وتفتحلك في نفس اللحظة عالم رقمي معمول لكم انتوا الاتنين بس.»": "We made Athr because we found that the gifts we treasure end up gathering dust on a shelf, and digital memories scatter and get lost. We wanted to build a bridge: something you hold in your hand that, in the same moment, opens a digital world made for the two of you alone.",
            "اطلبوا": "Order",
            "أثركم.": "yours.",
            "ابعتلنا الأسماء على واتساب، وإحنا نجهز الطلب ونوصله لحد عندكم.": "Send us the names on WhatsApp, and we’ll prepare the order and bring it to your door.",
            "افتح واتساب": "Open WhatsApp",
            "بيترد عليه في نفس اليوم.": "We reply the same day.",
            "الأبواب / ٠١": "DOORS / 01",
            "جوه / ٠٢": "INSIDE / 02",
            "النبتة / ٠٣": "PLANT / 03",
            "المجموعة / ٠٤": "SHOP / 04",
            "إزاي / ٠٥": "HOW / 05",
            "إمتى / ٠٦": "WHEN / 06",
            "ليه / ٠٧": "WHY / 07",
            "الحكاية / ٠٨": "STORY / 08",
            "دخول": "LOGIN",
            "الأبواب": "Doors",
            "© 2026 أثر ستوديوز.": "© 2026 Athr Studios.",
            "الشروط": "Terms",
            "الخصوصية": "Privacy",
            /* aria-labels: screen readers read them, so they follow the language too */
            "أبواب أثر": "Athr doors",
            "نبتة أثر: الفرع الحيّ في النص، والفرع الميّت معلّق على الشمال": "Athr plant: the living branch in the middle, the dead branch hanging on the left",
            "شكل أثر": "Athr forms"
};
        /* the same table, read the other way: the studio's flow writes its
           copy at runtime, after the map has collected the page, so it asks
           for the Arabic of an English line instead of being collected. */
        var AR_FROM_EN = {};
        Object.keys(EN).forEach(function (k) {
            if (AR_FROM_EN[EN[k]] === undefined) AR_FROM_EN[EN[k]] = k;
        });
        /* the flow's own copy, English to Arabic, kept apart from the page's
           table: a few of its lines share an Arabic sentence with a page label
           and would be lost in the reverse map. */
        var FLOW_AR = {
            "Card colour": "لون الكارت",

            "Total": "الإجمالي",
            " + delivery": " + التوصيل",
            " incl. delivery": " شامل التوصيل",
            "Total —": "الإجمالي —",
            "We confirm the delivery cost with you before dispatch. Nothing is charged for delivery yet.": "بنأكد معاك تكلفة التوصيل قبل الشحن. لسه مفيش حاجة اتخصمت للتوصيل.",
            "Delivery is included above and arrives in": "التوصيل محسوب فوق وبيوصل في",
            "Your two cards are in the queue. One step left: send the transfer.": "الكارتين بتوعك في الطابور. فاضل خطوة واحدة: ابعت التحويل.",
            "Your two cards are in the queue. One step left: agree the total with us on WhatsApp.": "الكارتين بتوعك في الطابور. فاضل خطوة واحدة: اتفق معانا على الإجمالي على واتساب.",
            "Send the total to the number above.": "ابعت الإجمالي على الرقم اللي فوق.",
            "Message us to agree the total.": "كلمنا نتفق على الإجمالي.",
            "Send us the screenshot with your order number.": "ابعتلنا صورة التحويل ومعاها رقم طلبك.",
            "Send us your design picture with your order number.": "ابعتلنا صورة تصميمك ومعاها رقم طلبك.",
            "Send the screenshot": "ابعت صورة التحويل",
            "Message us": "كلمنا",
            "Pick one, send the total, then send us the screenshot. We start the same day.": "اختار طريقة، ابعت الإجمالي، وبعدها ابعتلنا صورة التحويل. بنبدأ في نفس اليوم.",
            "Pick one. We agree the total with you on WhatsApp, and we start the same day.": "اختار طريقة. بنتفق معاك على الإجمالي على واتساب، وبنبدأ في نفس اليوم.",

            "Review": "مراجعة",
            "Change": "غيّر",
            "Designing": "بتصمم",
            "Boyfriend card": "كارت الحبيب",
            "Girlfriend card": "كارت الحبيبة",

            "Who it's for": "الكارت لمين؟",
            "Their photo": "الصورة",
            "The name": "الاسم",
            "The date": "التاريخ",
            "The place": "المكان",
            "The look": "الشكل",
            "The back": "الضهر",
            "Finishing touches": "اللمسات الأخيرة",
            "Read it back": "شوفه تاني",
            "Continue": "كمّل",
            "Continue to checkout": "كمّل لإتمام الطلب",
            "Review": "مراجعة",
            "You are designing the boyfriend card.": "إنت بتصمم كارت الحبيب.",
            "You are designing the girlfriend card.": "إنت بتصمم كارت الحبيبة.",
            "His & hers pair · 2 cards": "طقم الاتنين · كارتين",
            "No photo yet": "مفيش صورة لسه",
            "Not set": "مش متحدد",
            "Default white card": "كارت أبيض",
            "Back of card": "ضهر الكارت",
            "Nothing added yet": "مفيش حاجة اتضافت",
            "Vodafone Cash": "فودافون كاش",
            "Transfer to": "حوّل على",
            "Pay with code": "ادفع بكود",
            "Placing order…": "بنسجّل الطلب…",
            "Place order": "أكّد الطلب",
            "Try again": "جرّب تاني",
            "Trying again…": "بنحاول تاني…",
            "Add a photo or a name before you check out.": "ضيف صورة أو اسم قبل ما تكمّل الطلب.",
            "Add the name the card is going to.": "اكتب الاسم اللي الكارت هيتكتب عليه.",
            "Set": "النوع",
            "Photo": "الصورة",
            "Name": "الاسم",
            "Date": "التاريخ",
            "Place": "المكان",
            "Look": "الشكل",
            "Added": "متحطّ",

            /* the checkout receipt and the note under it: written at runtime,
               so they ask the map for their Arabic like the rest of the flow */
            "Card": "الكارت",
            "Delivery": "التوصيل",
            "Zekra card, custom design": "كارت أثر بتصميمك",
            "Zekra Pairs edition": "إصدار الأزواج من أثر",
            "Confirmed before dispatch": "بيتأكد قبل الشحن",
            "Cost confirmed before dispatch": "التكلفة بتتأكد قبل الشحن",
            "Arrives in {w}": "بيوصل في {w}",
            "2-3 days": "يومين لتلاتة",
            "Delivery is added at checkout and confirmed before dispatch ({w}).": "التوصيل بيتحسب عند الطلب وبيتأكد قبل الشحن ({w}).",
            "Delivery ({f}) is added at checkout. Arrives in {w}.": "التوصيل ({f}) بيتحسب عند الطلب. بيوصل في {w}.",
            "Add a photo or a name so the card says who it is for.": "ضيف صورة أو اسم عشان الكارت يقول لمين.",
            "Use code {n} at any Fawry outlet, then send us the receipt.": "استخدم كود {n} من أي فرع فوري، وبعدين ابعتلنا الإيصال.",
            "We agree the total with you on WhatsApp, then you pay it to {n}. Your card goes into production as soon as it lands.": "بناتفق معاك على الإجمالي على واتساب، وبعدين تحوّله على {n}. الكارت بيدخل الإنتاج أول ما يوصل.",
            "Transfer the total to {n}, then send us the transfer screenshot. Your card goes into production as soon as it lands.": "حوّل الإجمالي على {n}، وبعدين ابعتلنا صورة التحويل. الكارت بيدخل الإنتاج أول ما يوصل.",
            "We agree the total with you on WhatsApp, then you pay it to Vodafone Cash {n}.": "بناتفق معاك على الإجمالي على واتساب، وبعدين تحوّله على فودافون كاش {n}.",
            "Transfer to Vodafone Cash {n}.": "حوّل على فودافون كاش {n}.",
            "Use Fawry code {n}.": "استخدم كود فوري {n}.",
            "Saving the picture is not available in this browser. Take a screenshot of the card instead.": "حفظ الصورة مش متاح في المتصفح ده. خد سكرين شوت للكارت بداله.",
            "Saving…": "بنحفظ…",
            "Save my design": "احفظ تصميمي",
            "Saved. Now send it to us and attach the picture.": "اتحفظت. دلوقتي ابعتهالنا وحط الصورة.",
            "We could not save the picture. Take a screenshot of the card instead.": "مقدرناش نحفظ الصورة. خد سكرين شوت للكارت بداله.",
            "Copied": "اتنسخ",
            "Copy": "انسخ"
};

        window.ZKToArabic = function (text) {
            if (text === null || text === undefined) return text;
            var lang = document.documentElement.getAttribute('data-lang') || 'ar';
            if (lang !== 'ar') return text;
            var key = String(text).replace(/\s+/g, ' ').trim();
            if (Object.prototype.hasOwnProperty.call(FLOW_AR, key)) return FLOW_AR[key];
            return Object.prototype.hasOwnProperty.call(AR_FROM_EN, key) ? AR_FROM_EN[key] : text;
        };

        var all = [], allLabels = [];

        function textNodes(root) {
            var out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
            while ((n = w.nextNode())) {
                var p = n.parentNode;
                if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') continue;
                if (p.closest && p.closest('#zk-form-pick')) continue;
                /* the face label in the flip pill says which side is showing,
                   not what the button does: it is written by the flip itself
                   and repainted on zk:lang, so the map must not own it or a
                   flip followed by a language switch would put the wrong
                   side's word back */
                if (p.closest && p.closest('#flip-side-label')) continue;
                out.push(n);
            }
            return out;
        }
        function collect() {
            all = [];
            /* The order summary and the success modal live outside the landing
               view, so they were never collected and never followed the
               language: the picture a customer sends on WhatsApp stayed English
               on an Arabic page. They are part of the page's copy too. */
            var SCOPE = ['home-view', 'global-header', 'checkout-summary-render', 'order-success-modal', 'checkout-view', 'save-loader'];
            SCOPE.forEach(function (id) {
                var el = document.getElementById(id);
                if (el) all = all.concat(textNodes(el));
            });
            /* the studio's own panels: the eight steps and the checkout sit in
               .zk-panel blocks outside the landing view, so the map never saw
               them and they stayed English in Arabic mode. The card's canvas is
               not a .zk-panel, so its printed artwork is never collected. */
            var panels = document.querySelectorAll('.zk-panel');
            for (var pi = 0; pi < panels.length; pi++) all = all.concat(textNodes(panels[pi]));
            /* the flip pill under the card and the ghost button at the foot of
               the flow sit beside the panels, not in one, so "اقلب لـ" and the
               button's "الضهر" stayed Arabic on an English screen */
            var beside = document.querySelectorAll('.zk-flip, #zk-back');
            for (var bi = 0; bi < beside.length; bi++) all = all.concat(textNodes(beside[bi]));
            var f = document.querySelector('body > footer');
            if (f) all = all.concat(textNodes(f));
            /* attributes carry copy too: a placeholder is the only text a
               field shows, and a title is what the browser prints on hover */
            var ATTRS = ['aria-label', 'placeholder', 'title'];
            SCOPE.forEach(function (id) {
                var el = document.getElementById(id);
                if (!el) return;
                ATTRS.forEach(function (attr) {
                    allLabels = allLabels.concat([].slice.call(el.querySelectorAll('[' + attr + ']')));
                });
            });
            var attrPanels = document.querySelectorAll('.zk-panel');
            for (var ai = 0; ai < attrPanels.length; ai++) {
                ATTRS.forEach(function (attr) {
                    allLabels = allLabels.concat([].slice.call(attrPanels[ai].querySelectorAll('[' + attr + ']')));
                });
            }
            allLabels.forEach(function (el) {
                if (el.__arLabel === undefined) el.__arLabel = el.getAttribute('aria-label') || '';
                if (el.__arPlaceholder === undefined) el.__arPlaceholder = el.getAttribute('placeholder');
                if (el.__arTitle === undefined) el.__arTitle = el.getAttribute('title');
            });
            all.forEach(function (n) { if (n.__ar === undefined) n.__ar = n.nodeValue; });
        }
        function apply(lang) {
            all.forEach(function (n) {
                var ar = n.__ar, key = ar.trim();
                if (!key) return;
                var en = EN[key];
                if (en === undefined) { n.nodeValue = ar; return; }
                n.nodeValue = (lang === 'en') ? ar.replace(key, en) : ar;
            });
            allLabels.forEach(function (el) {
                var ar = el.__arLabel, en = EN[ar];
                el.setAttribute('aria-label', (lang === 'en' && en !== undefined) ? en : ar);
                var ph = el.__arPlaceholder;
                if (ph !== null && ph !== undefined) {
                    var phKey = String(ph).replace(/\s+/g, ' ').trim();
                    var phEn = EN[phKey];
                    el.setAttribute('placeholder', (lang === 'en' && phEn !== undefined) ? phEn : ph);
                }
                var ti = el.__arTitle;
                if (ti !== null && ti !== undefined) {
                    var tiKey = String(ti).replace(/\s+/g, ' ').trim();
                    var tiEn = EN[tiKey];
                    el.setAttribute('title', (lang === 'en' && tiEn !== undefined) ? tiEn : ti);
                }
            });
            if (typeof window.ZKFormRepaint === 'function') window.ZKFormRepaint();
            /* anything that writes its own copy at runtime listens for this and
               writes it again in the new language */
            try {
                document.dispatchEvent(new CustomEvent('zk:lang', { detail: { lang: lang } }));
            } catch (e) { }
        }
        function setLang(lang, remember) {
            document.documentElement.setAttribute('data-lang', lang);
            document.documentElement.setAttribute('lang', lang);
            apply(lang);
            /* the signed-in door is written by the auth code, not by the page's
               own text, so switching language has to say it again */
            var door = document.getElementById('btn-login-redirect');
            if (door && door.getAttribute('href') === 'vault.html') {
                door.innerHTML = '<i class="ri-safe-2-line mr-2 text-[var(--color-accent)]"></i> ' +
                    (lang === 'en' ? 'MY VAULT' : 'بيننا');
            }
            if (remember) { try { localStorage.setItem('zk_lang', lang); } catch (e) { } }
        }
        function openGate() {
            var gate = document.getElementById('zk-lang-gate');
            if (!gate) return;
            gate.style.display = 'grid';
            document.body.style.overflow = 'hidden';
            var cur = document.documentElement.getAttribute('data-lang') || 'ar';
            var b = gate.querySelector('[data-lang-pick="' + cur + '"]');
            if (b) setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (e) { } }, 80);
        }
        function closeGate() {
            var gate = document.getElementById('zk-lang-gate');
            if (gate) gate.style.display = 'none';
            document.body.style.overflow = '';
        }
        window.ZKSetLang = setLang;
        window.ZKOpenLangGate = openGate;

        document.addEventListener('click', function (e) {
            var b = e.target && e.target.closest ? e.target.closest('[data-lang-pick]') : null;
            if (!b) return;
            setLang(b.getAttribute('data-lang-pick'), true);
            closeGate();
        });

        function boot() {
            collect();
            var saved = null;
            try { saved = localStorage.getItem('zk_lang'); } catch (e) { }
            var known = (saved === 'en' || saved === 'ar');
            setLang(saved === 'en' ? 'en' : 'ar', false);
            /* The gate is a first-visit question, not a toll gate. Once a
               language is stored, opening the site must not ask again. It used
               to stay up anyway: the gate's own stylesheet gives it display:grid
               and nothing ever closed it on a return visit, so the site asked
               every single time even though the choice was stored. */
            if (known) closeGate(); else openGate();
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
        else boot();
    })();
