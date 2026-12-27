/* The account page speaks the site's language too.
 *
 * The landing, the sign-in page and the room follow the language the customer
 * chose; this page was the last one still in English, so an Arabic customer
 * who tapped through to their account landed in a different site. Same shape as
 * login-ar.js: the English stays in the markup and this file swaps it, and puts
 * it back when the page language is English.
 *
 * Only whole text nodes and whole attribute values are matched, so nothing the
 * customer wrote is ever touched. The page writes some of its own lines after
 * load ("Reading…", the device list), so the observer keeps watching.
 */
(function () {
    var DICT = {
        'Back to the room': 'رجوع للأوضة',
        'Account & security': 'الحساب والأمان',
        'Everything on this page is read from what the vault already records about you. Nothing here is a promise: if a control is missing, it says so below instead of pretending.':
            'كل حاجة في الصفحة دي مقروءة من اللي صفحتكم مسجلاه عنك. مفيش هنا وعود: لو فيه زرار مش موجود، بيقولك تحت بدل ما يدّعي إنه شغال.',
        'WHO YOU ARE': 'إنت مين',
        'Name': 'الاسم',
        'Vault': 'الصفحة',
        'Account status': 'حالة الحساب',
        'ACTIVE': 'شغّال',
        'HOW YOU SIGN IN': 'بتسجل دخول إزاي',
        'Email address': 'الإيميل',
        'This device': 'الجهاز ده',
        'This changes the password you sign in with. It is the only place that can: the vault keeps a verifier for its own checks, but the password itself lives in Firebase and only the account that owns it can change it. You need the current one.':
            'ده بيغيّر كلمة السر اللي بتدخل بيها. ومفيش مكان تاني يقدر: الصفحة بتحتفظ ببصمة للتحقق بتاعها، لكن كلمة السر نفسها في فايربيس، ومحدش يقدر يغيّرها غير الحساب صاحبها. لازم تكون عارف كلمة السر الحالية.',
        'CURRENT PASSWORD': 'كلمة السر الحالية',
        'NEW PASSWORD': 'كلمة السر الجديدة',
        'NEW PASSWORD AGAIN': 'كلمة السر الجديدة تاني',
        'Change my password': 'غيّر كلمة السر',
        'DEVICES': 'الأجهزة',
        'No device has been recorded on this vault yet.': 'مفيش جهاز اتسجل على الصفحة دي لسه.',
        'RECENT ACTIVITY': 'آخر نشاط',
        'Nothing recorded yet.': 'مفيش حاجة متسجلة لسه.',
        'RECOVERY': 'لو نسيت',
        'If you forget the password, nobody can reset it for you. This project sends no email, and no one, including the owner of the site, can set another account\'s password: Firebase only lets an account change its own. So change it above while you still know the current one, and if you and your partner use the same one, make sure you both know the new one before you change it.':
            'لو نسيت كلمة السر، مفيش حد يقدر يعملها لك من جديد. المشروع ده مش بيبعت إيميل، ومحدش، ولا صاحب الموقع نفسه، يقدر يحط كلمة سر لحساب تاني: فايربيس بتسمح للحساب يغيّر بتاعه هو بس. فغيّرها من فوق وانت لسه فاكر القديمة، ولو انت وشريكك على نفس الكلمة، اتأكدوا إنكم الاتنين عارفين الجديدة قبل ما تغيّرها.',
        'Miftah keeps its own recovery code on the device, in its settings. This page cannot see it, because Miftah never sends it anywhere.':
            'مفتاح بيحتفظ بكود الاسترجاع بتاعه على الجهاز، في إعداداته. الصفحة دي مش شايفاه، لأن مفتاح مش بيبعته لأي مكان.',
        'NOT HERE YET': 'لسه مش موجود',
        'Passkeys: they need a server to make and check the challenge, so they are not offered until that exists.':
            'مفاتيح الدخول (Passkeys): محتاجة سيرفر يعمل التحدي ويتأكد منه، فمش معروضة غير لما ده يبقى موجود.',
        'Signing a device out from this page: that needs server-side admin rights the project does not have.':
            'تسجيل خروج جهاز من الصفحة دي: محتاج صلاحيات إدارة على السيرفر، والمشروع مش عنده.',
        'Email password reset: no mail is sent by this project, so there is no reset link.':
            'إعادة تعيين كلمة السر بالإيميل: المشروع ده مش بيبعت إيميل، فمفيش لينك لإعادة التعيين.',
        'A history of every sign-in: only the first and last time on each device is recorded today.':
            'سجل بكل مرة دخول: دلوقتي بيتسجل أول وآخر وقت على كل جهاز بس.',
        'Reading your session…': 'بنقرا جلستك…',
        'Reading…': 'بنقرا…',
        'Not here yet': 'لسه مش موجود',
        'Change it': 'غيّرها',
        'Sign out': 'خروج',
        /* the section labels are written in the markup in sentence case and
           shown in capitals by CSS, so the key has to match the markup */
        'Who you are': 'إنت مين',
        'How you sign in': 'بتسجل دخول إزاي',
        'Devices': 'الأجهزة',
        'Recent activity': 'آخر نشاط',
        'Recovery': 'لو نسيت',
        'Current password': 'كلمة السر الحالية',
        'New password': 'كلمة السر الجديدة',
        'New password again': 'كلمة السر الجديدة تاني',
        'active': 'شغّال',
        'suspended': 'موقوف',
        'Signed in with': 'مسجل دخول بـ',
        'this device': 'الجهاز ده',
        'This vault does not name an email address yet, so only the name-and-password door works.':
            'الصفحة دي لسه مسمّتش إيميل، فالباب الشغال هو الاسم وكلمة السر بس.',
        'Signing a device out is not offered here: it needs server-side admin rights this project does not have. If a device is not yours, change the password.':
            'تسجيل خروج جهاز مش معروض هنا: محتاج صلاحيات إدارة على السيرفر، والمشروع مش عنده. لو فيه جهاز مش بتاعك، غيّر كلمة السر.',
        'The vault records when each device was first seen and when it was last here. It does not keep a list of every sign-in, so that is the whole history.':
            'الصفحة بتسجل أول مرة شافت فيها كل جهاز وآخر مرة كان فيها. مش بتحتفظ بقائمة بكل دخول، فده كل السجل.',
        'You are not signed in on this device.': 'انت مش مسجل دخول على الجهاز ده.',
        'Sign in': 'دخول',
        'Nothing to show until you sign in.': 'مفيش حاجة تتعرض غير لما تسجل دخول.',
        'Could not read the vault from here': 'مش قادرين نقرا الصفحة من هنا',
        '. The page will not guess what it cannot read.': '. والصفحة مش هتخمّن اللي مش قادرة تقراه.',
        'This account signs in with Google, so the way back is your Google account, not a password on this site.':
            'الحساب ده بيدخل بجوجل، فالرجوع بقى من حساب جوجل بتاعك، مش بكلمة سر على الموقع ده.',
        'never': 'ولا مرة',
        'just now': 'دلوقتي',
        'Type your current password and the new one.': 'اكتب كلمة السر الحالية والجديدة.',
        'Use at least 8 characters.': 'استخدم ٨ حروف على الأقل.',
        'The two new ones do not match.': 'الجديدتين مش زي بعض.',
        'That is the same as the current password.': 'دي نفس كلمة السر الحالية.',
        'Sign in again, then change it here.': 'سجّل دخول تاني، وبعدها غيّرها من هنا.',
        'Changing…': 'بنغيّر…',
        'Done. The new password is the one that works now.': 'تم. كلمة السر الجديدة هي اللي شغالة دلوقتي.',
        'That current password is not the one on this account.': 'كلمة السر الحالية مش بتاعة الحساب ده.',
        'That password is short. Use at least 8 characters.': 'كلمة السر قصيرة. استخدم ٨ حروف على الأقل.',
        'Sign out and back in, then change it here.': 'اعمل خروج وادخل تاني، وبعدها غيّرها من هنا.',
        'Too many tries. Wait a few minutes, then try again.': 'محاولات كتير. استنى كام دقيقة وجرّب تاني.',
        'Could not change it just now. Try again in a moment.': 'مش قادرين نغيّرها دلوقتي. جرّب تاني بعد لحظة.'
    };
    var PLACE = {
        'Current password': 'كلمة السر الحالية',
        'New password': 'كلمة السر الجديدة',
        'New password again': 'كلمة السر الجديدة تاني'
    };
    var TITLE = { ar: 'أثر · الحساب والأمان', en: 'Athr · Account & security' };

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
                    else if (key) { var made = patterned(key); if (made) n.nodeValue = made; }
                }
            }
            if (el.placeholder && PLACE[el.placeholder]) el.placeholder = PLACE[el.placeholder];
        }
    }
    function direction() {
        var ar = lang() === 'ar';
        document.documentElement.setAttribute('lang', ar ? 'ar' : 'en');
        document.documentElement.setAttribute('dir', ar ? 'rtl' : 'ltr');
    }
    function switchLink() {
        var old = document.getElementById('zk-account-lang');
        if (old) old.remove();
        var a = document.createElement('a');
        a.id = 'zk-account-lang';
        a.href = '#';
        a.textContent = lang() === 'ar' ? 'English' : 'عربي';
        a.setAttribute('dir', 'ltr');
        a.style.cssText = 'position:fixed;top:14px;left:14px;z-index:50;font-size:12px;font-weight:700;color:#6B5B52;' +
            'background:#FFF6EC;border:1.5px solid #E8CDB4;border-radius:999px;padding:6px 12px;text-decoration:none';
        a.onclick = function (e) {
            e.preventDefault();
            try { localStorage.setItem('zk_lang', lang() === 'ar' ? 'en' : 'ar'); } catch (err) { }
            location.reload();
        };
        document.body.appendChild(a);
    }
    /* one line is built as a sentence with three values inside it -
       "side A · first seen 12/26/2026 · last here 2 hr ago" - so it can never
       be an exact key. Patterned, and only when the English shape is there. */
    function patterned(text) {
        if (lang() !== 'ar') return null;
        var m = String(text).match(/^side\s+(A|B)\s*·\s*first seen\s+(.+?)\s*·\s*last here\s+(.+)$/);
        if (!m) return null;
        return 'ناحية ' + (m[1] === 'A' ? 'أ' : 'ب') + ' · أول مرة ' + m[2] + ' · آخر مرة ' + m[3];
    }
    function run() {
        direction();
        document.title = lang() === 'ar' ? TITLE.ar : TITLE.en;
        walk(document.body);
        switchLink();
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
