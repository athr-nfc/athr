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
        "YOUR PARTNER'S VAULT CODE": 'كود صفحة شريكك',
        'Join their vault': 'ادخل صفحتهم',
        'Tell us what happened and we will look at it. If you cannot get into your account, leave the email you signed up with so we can reply.':
            'احكيلنا حصل إيه وإحنا هنشوفه. لو مش قادر تدخل حسابك، سيب الإيميل اللي سجلت بيه عشان نقدر نرد.',
        'Send': 'ابعت'
    };
    var PLACE = {
        'their gmail': 'الجيميل بتاعه',
        'your name': 'اسمك',
        'your password': 'كلمة السر',
        'Latin letters, if your name is written in Arabic': 'حروف لاتينية، لو اسمك مكتوب بالعربي',
        'the code they sent you': 'الكود اللي بعتهولك',
        'What happened?': 'حصل إيه؟',
        'Your email (optional)': 'إيميلك (اختياري)'
    };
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
