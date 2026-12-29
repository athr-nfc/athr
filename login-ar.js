/* The sign-in page speaks Arabic first.
 *
 * He said the landing is Arabic and this page was English, so a customer who
 * tapped LOGIN landed in a different site. The page keeps its English wording
 * in the markup; this file swaps it for the Arabic the landing uses, and puts
 * it back when the page language is English. A small switch at the top makes
 * the choice explicit, and the choice is remembered with the rest of the site
 * (zk_lang).
 */
(function () {
    var DICT = {
        'Back': 'رجوع',
        'Our little secret world': 'عالمكم الصغير',
        'Continue with Google': 'كمّل بحساب جوجل',
        'Signed in as': 'مسجل دخول باسم',
        'Your design, your cards and your orders are saved to this account. Sign in with the same Gmail on any phone and they are there.':
            'تصميمك وكروتك وطلباتك محفوظين على الحساب ده. سجّل بنفس الجيميل من أي موبايل وهتلاقيهم.',
        'Your vault code is': 'كود صفحتكم هو',
        '. Give it to your partner with their Gmail below.': '. ابعته لشريكك مع الجيميل بتاعه تحت.',
        'Open my vault': 'افتح صفحتكم',
        "PARTNER'S GMAIL": 'جيميل شريكك',
        'Add them to my vault': 'ضيفه لصفحتكم',
        'Send the code on WhatsApp': 'ابعت الكود على واتساب',
        'Sign out': 'خروج',
        'Sign in': 'دخول',
        'Create': 'حساب جديد',
        'This link opens a vault that belongs to two people. It opens by itself only in a browser that is already signed in to that vault. Sign in here to open it.':
            'اللينك ده بيفتح صفحة بتاعة شخصين. بيفتح لوحده بس في متصفح داخل بالفعل على الصفحة دي. سجّل دخول هنا عشان تفتحها.',
        'NAME': 'الاسم',
        'PASSWORD': 'كلمة السر',
        'Enter our world': 'ادخل عالمنا',
        'Signing in...': 'بنسجّل دخول...',
        'Terms': 'الشروط',
        'Privacy': 'الخصوصية',
        'Something wrong?': 'حاجة مش شغالة؟',
        'YOUR NAME': 'اسمك',
        "YOUR PARTNER'S NAME": 'اسم شريكك',
        'THE NAME OF YOUR VAULT': 'اسم صفحتكم',
        'THE NAME YOU SIGN IN WITH': 'الاسم اللي بتسجل بيه',
        '(optional)': '(اختياري)',
        'Leave it empty and you sign in with the name above. Fill it in and both spellings open this vault.':
            'سيبه فاضي وهتسجل بالاسم اللي فوق. اكتبه وهتقدر تسجل بالاتنين.',
        'Create our vault': 'اعمل صفحتكم',
        'YOUR PASSWORD': 'كلمة السر',
        "YOUR PARTNER'S PASSWORD": 'كلمة سر شريكك',
        'Not the same as yours. They choose their own the first time they come in, so this one only gets them to the door.':
            'مش زي بتاعتك. هو هيختار بتاعته أول مرة يدخل، فدي بس بتوصّله للباب.',
        'That name already opens a vault. If it is yours, sign in with it instead of making a second one. If it is not, use a name that is yours alone.':
            'الاسم ده بيفتح صفحة بالفعل. لو هي بتاعتك، سجّل بيه بدل ما تعمل صفحة تانية. ولو مش بتاعتك، استخدم اسم بتاعك لوحدك.',
        'That name already opens a vault. If it is yours, sign in with it instead of making a second one.':
            'الاسم ده بيفتح صفحة بالفعل. لو هي بتاعتك، سجّل بيه بدل ما تعمل صفحة تانية.',
        "YOUR PARTNER'S VAULT CODE": 'كود صفحة شريكك',
        'Join their vault': 'ادخل صفحتهم',
        'Tell us what happened and we will look at it. If you cannot get into your account, leave the email you signed up with so we can reply.':
            'احكيلنا حصل إيه وإحنا هنشوفه. لو مش قادر تدخل حسابك، سيب الإيميل اللي سجلت بيه عشان نقدر نرد.',
        'Send': 'ابعت',

        /* What the page says back to the person while they sign in, create a
           vault or ask for help. These are written by the script as it runs,
           not in the markup, so they were the English left on an Arabic page:
           the first thing a customer reads when something goes wrong. */
        "Card read. Type your password.":
            "قرينا الكارت. اكتب كلمة السر بتاعتك.",
        "Card read. Type the name you chose, and your password.":
            "قرينا الكارت. اكتب الاسم اللي اخترته، وكلمة السر.",
        "All four are needed.":
            "الأربعة لازم يتملّوا.",
        "Those are the same name. Two different people, please.":
            "الاسمين واحد. لازم شخصين مختلفين.",
        "Use at least 8 characters.":
            "استخدم ٨ حروف على الأقل.",
        "That name is taken. Pick another one, or sign in with it if it is yours.":
            "الاسم ده محجوز. اختار اسم تاني، أو سجّل بيه لو هو بتاعك.",
        "Creating...":
            "بنعمل الحساب...",
        "That name is taken. Pick another name, or sign in if it is yours.":
            "الاسم ده محجوز. اختار اسم تاني، أو سجّل دخول لو هو بتاعك.",
        "Vault created. Opening it...":
            "صفحتكم اتعملت. بنفتحها...",
        "Enter your name and password to continue.":
            "اكتب اسمك وكلمة السر عشان تكمّل.",
        "Enter your name to continue.":
            "اكتب اسمك عشان تكمّل.",
        "Enter your password to continue.":
            "اكتب كلمة السر عشان تكمّل.",
        "Still signing in…":
            "بنسجّل دخول لسه…",
        "This is slower than usual. Hold on a moment - do not tap again.":
            "النت بطيء شوية. استنى لحظة ومتدوسش تاني.",
        "Welcome back":
            "أهلاً بيك تاني",
        "This vault is suspended. Ask the owner to activate it again.":
            "الصفحة دي موقوفة. كلّم صاحبها يفعّلها تاني.",
        "This vault is closed.":
            "الصفحة دي مقفولة.",
        "Enter their Gmail first.":
            "اكتب الجيميل بتاعه الأول.",
        "Added. Now send them your vault code and they can join with that Gmail.":
            "اتضاف. ابعتله كود صفحتكم وهو هيدخل بالجيميل ده.",
        "Could not save that invite.":
            "الإضافة ما اتحفظتش. جرّب تاني.",
        "Enter the vault code you were sent.":
            "اكتب كود الصفحة اللي اتبعتلك.",
        "Could not join that vault.":
            "ما قدرناش ندخل الصفحة دي. جرّب تاني.",
        "Tell us what happened first.":
            "احكيلنا حصل إيه الأول.",
        "We are not connected right now. Try again in a moment.":
            "النت واقف دلوقتي. جرّب بعد لحظة.",
        "Sending...":
            "بنبعت...",
        "That name or password did not work. One of two things: the name may be spelled differently from the way the vault holds it - try the spelling you made it with - or this name has no account of its own, and the vault is under the other name. If neither is yours, tap Create above.":
            "الاسم أو كلمة السر مش صح. حاجتين ممكن: الاسم مكتوب بطريقة مختلفة عن اللي الصفحة محفوظة بيها - جرّب الكتابة اللي عملتها بيه - أو الاسم ده مالوش حساب لوحده، والصفحة متسجلة بالاسم التاني. لو الاتنين مش بتوعك، دوس حساب جديد فوق.",
        "That name or password didn't work. Check it and try again.":
            "الاسم أو كلمة السر مش صح. راجعهم وجرّب تاني.",
        "No vault with that name yet. Tap Create above.":
            "مفيش صفحة بالاسم ده لسه. دوس حساب جديد فوق.",
        "No vault with that name yet. Check the spelling, or tap Create above.":
            "مفيش صفحة بالاسم ده. راجع الكتابة، أو دوس حساب جديد فوق.",
        "That account is not on this vault. Sign in with the name you joined with, or ask for help.":
            "الحساب ده مش على الصفحة دي. سجّل بالاسم اللي دخلت بيه، أو اطلب مساعدة.",
        "That name and password did not work.":
            "الاسم وكلمة السر مش صح.",
        "Too many tries. Wait a few minutes and try again.":
            "محاولات كتير. استنى كام دقيقة وجرّب تاني.",
        "The connection dropped. Check it and try again.":
            "النت قطع. راجعه وجرّب تاني.",
        "That password is short. Use at least 8 characters.":
            "كلمة السر قصيرة. استخدم ٨ حروف على الأقل.",
        "That name cannot be used. Try letters and numbers.":
            "الاسم ده مش متاح. جرّب حروف وأرقام.",
        "That account is switched off.":
            "الحساب ده متقفل.",
        "Sign-in did not go through. Try again in a moment.":
            "الدخول ما تمّش. جرّب تاني بعد لحظة."
    };
    var PLACE = {
        'their gmail': 'الجيميل بتاعه',
        'your name': 'اسمك',
        'your password': 'كلمة السر',
        'Latin letters, if your name is written in Arabic': 'حروف لاتينية، لو اسمك مكتوب بالعربي',
        'your name in Latin letters': 'اسمك بحروف لاتينية',
        'the code they sent you': 'الكود اللي بعتهولك',
        'What happened?': 'حصل إيه؟',
        'Your email (optional)': 'إيميلك (اختياري)'
    };
    /* the tab is part of what the page says, and it stayed English in the
       Arabic mode because nothing walks the title */
    var TITLE = { ar: 'أثر · تسجيل الدخول', en: 'Athr · Sign in' };
    function lang() {
        try { return (localStorage.getItem('zk_lang') || 'ar') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
    }
    function walk(root) {
        if (lang() !== 'ar') return;
        var nodes = root.querySelectorAll ? root.querySelectorAll('*') : [];
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'SVG') continue;
            for (var j = 0; j < el.childNodes.length; j++) {
                var n = el.childNodes[j];
                if (n.nodeType === 3) {
                    var key = n.nodeValue.replace(/\s+/g, ' ').trim();
                    if (key && DICT[key]) n.nodeValue = n.nodeValue.replace(key, DICT[key]);
                }
            }
            if (el.placeholder && PLACE[el.placeholder]) el.placeholder = PLACE[el.placeholder];
            if (el.getAttribute && el.getAttribute('aria-label') === 'Back to the landing') el.setAttribute('aria-label', 'رجوع للصفحة الرئيسية');
        }
    }
    function direction() {
        var ar = lang() === 'ar';
        document.documentElement.setAttribute('lang', ar ? 'ar' : 'en');
        document.documentElement.setAttribute('dir', ar ? 'rtl' : 'ltr');
    }
    function switchLink() {
        var old = document.getElementById('zk-login-lang');
        if (old) old.remove();
        var a = document.createElement('a');
        a.id = 'zk-login-lang';
        a.href = '#';
        a.textContent = lang() === 'ar' ? 'English' : 'عربي';
        a.setAttribute('dir', 'ltr');
        a.style.cssText = 'position:fixed;top:14px;right:14px;z-index:50;font-size:12px;font-weight:700;color:#6B5B52;' +
            'background:#FFF6EC;border:1.5px solid #E8CDB4;border-radius:999px;padding:6px 12px;text-decoration:none';
        a.onclick = function (e) {
            e.preventDefault();
            try { localStorage.setItem('zk_lang', lang() === 'ar' ? 'en' : 'ar'); } catch (err) { }
            location.reload();
        };
        document.body.appendChild(a);
    }
    function run() {
        direction();
        document.title = lang() === 'ar' ? TITLE.ar : TITLE.en;
        /* in a right-to-left page the way back points the other way */
        var back = document.querySelector('.zk-back span[aria-hidden="true"]');
        if (back) back.textContent = lang() === 'ar' ? '\u2192' : '\u2190';
        walk(document.body);
        switchLink();
        /* the page writes its own strings as it goes (Signing in..., errors), so
           keep watching for new English text and translate it too */
        if (lang() === 'ar' && window.MutationObserver) {
            var mo = new MutationObserver(function (muts) {
                for (var i = 0; i < muts.length; i++) {
                    for (var k = 0; k < muts[i].addedNodes.length; k++) {
                        var n = muts[i].addedNodes[k];
                        if (n.nodeType === 3) {
                            var key = n.nodeValue.replace(/\s+/g, ' ').trim();
                            if (key && DICT[key]) n.nodeValue = n.nodeValue.replace(key, DICT[key]);
                        } else if (n.nodeType === 1) {
                            walk(n);
                        }
                    }
                }
            });
            mo.observe(document.body, { childList: true, subtree: true, characterData: true });
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
})();
