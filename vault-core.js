/* Extracted from vault.html, in place and in order: the room's global core.
   Same position in the page, same synchronous execution - only the bytes moved
   out of the page so a phone can cache them instead of re-reading 576KB of
   inline script on every open. */

            // --- ZEKRA GLOBAL CORE 🛡️ ---
            window.parseStoryText = function(text) {
                if (!text) return "";
                let html = String(text);
                
                // Clean up any broken attributes from corrupted historical edits
                html = html.replace(/weight:\s*normal;">/gi, '')
                           .replace(/style="">/gi, '');

                // 1. Stash all existing HTML tags to protect them from regex matching
                const tags = [];
                html = html.replace(/<[^>]+>/g, (m) => {
                    tags.push(m);
                    return `___ZKTAG_${tags.length - 1}___`;
                });

                // 2. Protect markdown tokens
                const tokens = [];
                const pt = (res) => {
                    tokens.push(res);
                    return `___ZKTKN_${tokens.length - 1}___`;
                };

                // Bold: *text*
                html = html.replace(/\*([^*\n\r]+)\*/g, (m, p1) => pt(`<span class="uppercase text-pink-500 font-black">${p1}</span>`));
                // Heart: (text)
                html = html.replace(/\(([^()\n\r]+)\)/g, (m, p1) => pt(`<span class="bg-pink-100 text-pink-600 px-3 py-1 rounded-full inline-flex items-center gap-1 mx-1 shadow-sm"><i class="ri-heart-fill"></i> ${p1}</span>`));
                // Highlight: ~text~
                html = html.replace(/~([^~\n\r]+)~/g, (m, p1) => pt(`<span class="bg-yellow-200/50 text-yellow-700 px-1 rounded shadow-[0_0_10px_rgba(253,224,71,0.5)] mx-1">${p1}</span>`));
                // Bounce: ^text^
                html = html.replace(/\^([^\^\n\r]+)\^/g, (m, p1) => pt(`<span class="inline-block animate-bounce text-purple-600 font-black mx-1">${p1}</span>`));
                // Hashtag: only words starting with a letter or arabic (not hex color codes like #fff or #5d2832)
                html = html.replace(/(?:^|\s)#([a-zA-Z\u0600-\u06FF][\w\u0600-\u06FF]*)/g, (m, p1) => {
                    return pt(` <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500 font-bold">#${p1}</span>`);
                });

                // Restore markdown tokens safely without regex $ substitution
                tokens.forEach((t, i) => {
                    html = html.split(`___ZKTKN_${i}___`).join(t);
                });

                // 3. Restore all original HTML tags intact safely
                tags.forEach((t, i) => {
                    html = html.split(`___ZKTAG_${i}___`).join(t);
                });

                // A newline is a line break in a story whether or not the text
                // carries markup. Only skip this when block-level tags are already
                // there, or every line would get a double break.
                const hasBlockTags = /<(br|div|p|li|ul|ol|h[1-6]|table)\b/i.test(String(text));
                if (!hasBlockTags) {
                    html = html.replace(/\r?\n/g, '<br>');
                }

                /* The editor's own markup is kept, everything else is not.
                   Before this, any tag already in the stored text went through
                   untouched, so a story written straight into the database - or
                   pasted into the editor - ran as code on the partner's page and
                   in the console. */
                return (typeof window.zkSanitizeHtml === 'function') ? window.zkSanitizeHtml(html) : html;
            };

            const ordersRef = (typeof firebase !== 'undefined' && firebase.apps.length) ? firebase.database().ref('orders') : null;
            
            // ADVANCED PRESENCE TRACKING (slower heartbeat on mobile saves battery + bandwidth)
            let zekraPresenceInit = false;
            const PRESENCE_INTERVAL = window.ZEKRA_IS_MOBILE ? 30000 : 5000;
            setInterval(() => {
                /* window.currentUser, not the bare name: the bare one is a let that is
                   declared further down, so on a page whose session guard bailed out it
                   is still in its dead zone and this tick threw every 30 seconds. */
                const me = window.currentUser;
                if (me && me !== 'guest' && typeof firebase !== 'undefined' && firebase.apps.length) {
                    firebase.database().ref(`presence/${me}/lastActive`).set(firebase.database.ServerValue.TIMESTAMP);
                    
                    if (!zekraPresenceInit) {
                        zekraPresenceInit = true;
                        const presenceRef = firebase.database().ref(`presence/${me}`);
                        firebase.database().ref('.info/connected').on('value', snap => {
                            if (snap.val() === true) {
                                const conRef = presenceRef.child('connections').push();
                                conRef.onDisconnect().remove();
                                conRef.set(true);
                                presenceRef.child('lastActive').set(firebase.database.ServerValue.TIMESTAMP);
                                presenceRef.child('lastActive').onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
                            }
                        });
                    }
                }
            }, PRESENCE_INTERVAL);

            // GLOBAL ERROR GUARDIAN (Diagnostics — log only, no blocking alerts)
            window.onerror = function (msg, url, line) {
                console.error("Zekra Vault Alert:", msg, "at line", line);
                return false;
            };

            // 🆕 كل مستخدم ليه localStorage بتاعه — عشان البيانات متتلخبطش
            const DB_ID = 'ZK_VX_' + (SanctuaryEngine.getCurrentUser()?.id || 'guest');
            const MISSIONS = [
                { t: "We Met", i: "heart-3-fill", c: "pink", xp: 0 }, { t: "First Message", i: "chat-3-fill", c: "blue", xp: 50 }, { t: "First Phone Call", i: "phone-fill", c: "green", xp: 80 }, { t: "First Video Call", i: "video-fill", c: "pink", xp: 100 }, { t: "Initial Spark", i: "sparkling-fill", c: "yellow", xp: 150 }, { t: "First Date", i: "cup-fill", c: "pink", xp: 200 }, { t: "Movie Night", i: "movie-2-fill", c: "purple", xp: 250 }, { t: "First Gift", i: "gift-fill", c: "red", xp: 300 }, { t: "Shared Playlist", i: "music-fill", c: "blue", xp: 350 }, { t: "Inside Joke", i: "emotion-laugh-fill", c: "yellow", xp: 400 },
                { t: "Sunset Walk", i: "sun-fill", c: "orange", xp: 450 }, { t: "Late Night Talk", i: "moon-fill", c: "purple", xp: 500 }, { t: "First Photo", i: "camera-fill", c: "pink", xp: 550 }, { t: "First Trip", i: "flight-takeoff-line", c: "orange", xp: 600 }, { t: "Meeting Friends", i: "group-fill", c: "blue", xp: 650 }, { t: "Cooking Together", i: "restaurant-fill", c: "green", xp: 700 }, { t: "Stargazing", i: "blaze-fill", c: "purple", xp: 750 }, { t: "Shared Secret", i: "lock-fill", c: "pink", xp: 800 }, { t: "First I Love You", i: "heart-pulse-fill", c: "red", xp: 850 }, { t: "Beach Day", i: "sun-cloudy-fill", c: "blue", xp: 900 },
                { t: "Picnic Date", i: "cake-fill", c: "pink", xp: 950 }, { t: "Shopping Spree", i: "shopping-bag-fill", c: "orange", xp: 1000 }, { t: "Gaming Session", i: "gamepad-fill", c: "purple", xp: 1050 }, { t: "Rainy Day Cuddles", i: "cloud-rain-fill", c: "blue", xp: 1100 }, { t: "Morning Text", i: "notification-3-fill", c: "pink", xp: 1150 }, { t: "Night Call", i: "customer-service-2-fill", c: "green", xp: 1200 }, { t: "First Anniversary", i: "medal-fill", c: "gold", xp: 1300 }, { t: "Surprise Flowers", i: "flower-fill", c: "red", xp: 1350 }, { t: "Deep Conversation", i: "brain-fill", c: "blue", xp: 1400 }, { t: "Silly Dancing", i: "music-2-fill", c: "pink", xp: 1450 },
                { t: "Road Trip", i: "car-fill", c: "orange", xp: 1500 }, { t: "Coffee Date", i: "cup-line", c: "black", xp: 1550 }, { t: "Library Study", i: "book-fill", c: "blue", xp: 1600 }, { t: "Park Walk", i: "leaf-fill", c: "green", xp: 1650 }, { t: "Museum Visit", i: "bank-fill", c: "gray", xp: 1700 }, { t: "Art Gallery", i: "palette-fill", c: "pink", xp: 1750 }, { t: "Concert Night", i: "mic-fill", c: "red", xp: 1800 }, { t: "Karaoke Fun", i: "volume-up-fill", c: "orange", xp: 1850 }, { t: "Theme Park", i: "ticket-fill", c: "purple", xp: 1900 }, { t: "Zoo Visit", i: "guide-fill", c: "green", xp: 1950 },
                { t: "Aquarium Trip", i: "anchor-fill", c: "blue", xp: 2000 }, { t: "Pizza Night", i: "fire-fill", c: "red", xp: 2050 }, { t: "Sushi Date", i: "instance-fill", c: "pink", xp: 2100 }, { t: "Fancy Dinner", i: "mickey-fill", c: "yellow", xp: 2150 }, { t: "Homemade Cake", i: "cake-3-fill", c: "pink", xp: 2200 }, { t: "Breakfast in Bed", i: "bread-fill", c: "orange", xp: 2250 }, { t: "Matching Outfits", i: "shirt-fill", c: "blue", xp: 2300 }, { t: "Photo Album", i: "book-2-fill", c: "pink", xp: 2350 }, { t: "Love Letter", i: "mail-open-fill", c: "red", xp: 2400 }, { t: "Hand-Holding", i: "shake-hands-fill", c: "pink", xp: 2450 },
                { t: "First Fight Fix", i: "shield-check-fill", c: "green", xp: 2500 }, { t: "Growing Stronger", i: "line-chart-fill", c: "blue", xp: 2550 }, { t: "Future Plans", i: "earth-fill", c: "blue", xp: 2600 }, { t: "Dreaming Together", i: "cloud-fill", c: "pink", xp: 2650 }, { t: "Building Trust", i: "hammer-fill", c: "blue", xp: 2700 }, { t: "Keeping Promises", i: "safe-2-fill", c: "pink", xp: 2750 }, { t: "Supporting Goals", i: "rocket-fill", c: "red", xp: 2800 }, { t: "Celebrating Wins", i: "trophy-fill", c: "gold", xp: 2850 }, { t: "Comforting Sadness", i: "hand-heart-fill", c: "pink", xp: 2900 }, { t: "First New Year", i: "calendar-check-fill", c: "blue", xp: 3000 },
                { t: "Valentine's Day", i: "heart-add-fill", c: "red", xp: 3100 }, { t: "Birthday Surprise", i: "balloon-fill", c: "pink", xp: 3200 }, { t: "Giving Strength", i: "flashlight-fill", c: "yellow", xp: 3300 }, { t: "Patient Love", i: "time-fill", c: "blue", xp: 3400 }, { t: "Endless Laughter", i: "emotion-happy-fill", c: "pink", xp: 3500 }, { t: "Best Friends", i: "user-heart-fill", c: "blue", xp: 3600 }, { t: "Soulmates", i: "infinity-fill", c: "purple", xp: 3700 }, { t: "Forever Vow", i: "shield-star-fill", c: "gold", xp: 3800 }, { t: "Morning Coffee", i: "cup-fill", c: "brown", xp: 3900 }, { t: "Evening Tea", i: "cup-line", c: "green", xp: 4000 },
                { t: "Watching Stars", i: "shining-2-fill", c: "blue", xp: 4100 }, { t: "Walking in Snow", i: "temp-cold-fill", c: "white", xp: 4200 }, { t: "Autumn Leaves", i: "leaf-fill", c: "orange", xp: 4300 }, { t: "Spring Flowers", i: "seedling-fill", c: "green", xp: 4400 }, { t: "Summer Breeze", i: "windy-fill", c: "blue", xp: 4500 }, { t: "Winter Warmth", i: "home-8-fill", c: "brown", xp: 4600 }, { t: "Shared Hoodie", i: "t-shirt-2-fill", c: "blue", xp: 4700 }, { t: "Sweet Dreams", i: "mickey-fill", c: "pink", xp: 4800 }, { t: "Waking Up to You", i: "sun-line", c: "yellow", xp: 4900 }, { t: "Every Second Counts", i: "timer-flash-fill", c: "red", xp: 5000 },
                { t: "Timeless Love", i: "history-fill", c: "blue", xp: 5100 }, { t: "Infinite Bonds", i: "link-m", c: "pink", xp: 5200 }, { t: "Golden Memories", i: "copper-coin-fill", c: "gold", xp: 5300 }, { t: "Diamond Soul", i: "vip-diamond-fill", c: "blue", xp: 5400 }, { t: "Platinum Heart", i: "medal-2-fill", c: "white", xp: 5500 }, { t: "Crystal Clear", i: "shapes-fill", c: "pink", xp: 5600 }, { t: "Pure Love", i: "water-flash-fill", c: "blue", xp: 5700 }, { t: "Unconditional", i: "shield-keyhole-fill", c: "green", xp: 5800 }, { t: "Beyond Words", i: "bubble-chart-fill", c: "pink", xp: 5900 }, { t: "Heartbeat Sync", i: "pulse-fill", c: "red", xp: 6000 },
                { t: "True Devotion", i: "star-fill", c: "yellow", xp: 6100 }, { t: "Sacred Union", i: "building-4-fill", c: "pink", xp: 6200 }, { t: "Eternal Flame", i: "fire-fill", c: "orange", xp: 6300 }, { t: "Galaxy of Dreams", i: "rocket-2-fill", c: "blue", xp: 6400 }, { t: "Universe of Us", i: "global-fill", c: "green", xp: 6500 }, { t: "Destiny Written", i: "ball-pen-fill", c: "pink", xp: 6600 }, { t: "Final Piece", i: "puzzle-fill", c: "red", xp: 6700 }, { t: "Complete Soul", i: "ghost-smile-fill", c: "pink", xp: 6800 }, { t: "Endless Journey", i: "road-map-fill", c: "green", xp: 6900 }, { t: "Our Forever", i: "heart-3-fill", c: "red", xp: 7000 }
            ];
            const DEF = {
                n: "", w: "Our Story", m: "Welcome to our sanctuary...",
                s: "", a: "",
                c: "",
                ig: "#", tk: "#", sp: "#", color: "#FF7096", float: "", bg: "#FCE4EC", dim: false, pixel: true,
                c1t: "Our First Date", c1s: "", c1b: "", c1f: "'Montserrat'",
                c2t: "Admin Card 2", c2s: "Coming soon... 🌸", c2b: "",
                userNameFont: "'Nunito'", longMessage: "", bigFont: "'Poppins'",
                moodImg: "", moodReasons: "", moodFont: "'Indie Flower'",
                lyrics: "", title: "", artist: "", art: "",
                spotifyStyle: "spot-style-1",
                d: "", dm: "You make my heart smile perfectly ❤️", sd: "",
                /* no photographs until a couple puts some there: a fake gallery
                   is a fake couple's life on a real couple's screen */
                g: [],
                o: { "msc": 1, "gal": 2, "stt": 3, "qts": 4, "map": 5, "emg": 6, "wal": 7 },
                sectionOrder: ['msc', 'gal', 'stt', 'qts', 'vibe', 'notes', 'memory', 'first_date'],
                y_nick: "",
                m_n: "Soulmate",
                m_img: "",
                m_nick: "",
                xp_yossif: 0,
                xp_marium: 0,
                anniversary: "",
                // ECONOMY UPDATE V1
                coins_marium: 100,
                galleryLimit: 5, // no longer enforced anywhere; kept so old vaults and the master reset still carry a value
                storyUnlocked: false,
                musicSwitches: 0,
                ownedItems: {},
                products: [
                    { id: 'music_switcher', name: 'Music Switcher', icon: '🎵', cost: 100, type: 'consumable', cat: 'Upgrades' },
                    { id: 'story_editor', name: 'Story Editor Access', icon: '✍️', cost: 200, type: 'unlock', cat: 'Upgrades' },
                    { id: 'msg_editor', name: 'Premium Message Edit', icon: '📝', cost: 100, type: 'action', cat: 'Upgrades' }
                ]
            };
            const PLCHLDR = [];   /* no stock photographs, ever: the brand mark or nothing */

            // REAL-TIME FIREBASE ENGINE (Activated)


            // HYBRID DATABASE & SYNC (Stability + Speed)
            var vaultState;
            try {
                const localData = JSON.parse(localStorage.getItem(DB_ID));
                vaultState = Object.assign({}, DEF, localData || {});
                /* the device's own name-font choice, captured before any room
                   record can overwrite the state - see the name render below */
                try { window.__zkNameFontFromDevice = (localData && localData.userNameFont) || ''; } catch (e) { }
                // (Merge logic moved to buildUI for Firebase stability)
                if (vaultState.ownedItems === undefined) vaultState.ownedItems = {};
                // ECONOMY FONTS vaultState
                if (vaultState.purchasedFonts === undefined) vaultState.purchasedFonts = {
                    marium: {},
                    yossif: {}
                };

                // Add fonts dynamically
                const fontProducts = [
                    { id: 'font_bodyText', name: 'Main Body Font', icon: '📝', cost: 25, type: 'font', cat: 'Fonts' },
                    { id: 'font_welcomeMessage', name: 'Welcome Message Font', icon: '✨', cost: 25, type: 'font', cat: 'Fonts' },
                    { id: 'font_storeWord', name: 'Store Title Font', icon: '🛒', cost: 25, type: 'font', cat: 'Fonts' },
                    { id: 'font_ourNames', name: 'Our Names Font', icon: '👨‍👩‍👧', cost: 25, type: 'font', cat: 'Fonts' },
                    { id: 'font_noteSection', name: 'Note Header Font', icon: '📓', cost: 25, type: 'font', cat: 'Fonts' },
                    { id: 'font_whyYouMad', name: 'Why You Mad Font', icon: '😡', cost: 25, type: 'font', cat: 'Fonts' }
                ];
                vaultState.products = vaultState.products.filter(p => p.cat !== 'Fonts').concat(fontProducts);
            } catch (e) { vaultState = Object.assign({}, DEF); }
            window.vaultState = vaultState;

            // Zokra Sanctuary Engine - Session Integration & Persistent Auth
            const currentUserSession = SanctuaryEngine.getCurrentUser();

            // GLOBAL SAFE HELPER (Prevent null.style errors)
            window.gs = function (id, prop, val) {
                const el = document.getElementById(id);
                if (el) {
                    if (prop === 'display') el.style.display = val;
                    else if (prop === 'opacity') el.style.opacity = val;
                    else if (prop === 'order') el.style.order = val;
                    else if (el.style[prop] !== undefined) el.style[prop] = val;
                }
            };

            // SESSION GUARD: Force redirect if no session
            if (!currentUserSession || !currentUserSession.id) {
                // Keep the card link (?v=, side=, n=) so it survives sign-in.
                window.location.href = 'login.html' + (window.location.search || '');
                throw new Error("Unauthorized Access Terminated.");
            }

            let currentUser = currentUserSession.id;
            window.currentUser = currentUser;
            let currentRole = SanctuaryEngine.getCurrentRole() || 'user';
            window.currentRole = currentRole;
            let currentSide = currentUserSession.side || localStorage.getItem('zekra_partner_side') || 'A';
            window.currentSide = currentSide;
            let currentPartnerName = currentUserSession.displayName || localStorage.getItem('zekra_partner_name') || currentUserSession.partnerName || '';
            window.currentPartnerName = currentPartnerName;
            window.gs = (id, prop, val) => { const e = document.getElementById(id); if (e) { if(val !== undefined) e.style[prop] = val; return e.style[prop]; } return null; };

            /* One implementation only. There used to be two with the same name:
               the first set display, the second toggled .show/.hide-fade classes
               that have no CSS rule at all. Whichever loaded last won, so an
               overlay the first one showed could never be closed by the second,
               and the room sat behind its spinner. */
            function triggerGlobalLoading(state) {
                const el = document.getElementById('global-loading');
                if (!el) return;
                el.classList.toggle('show', !!state);
                el.classList.remove('hide-fade');
                el.style.display = state ? 'flex' : 'none';
                el.style.opacity = state ? '1' : '0';
                el.style.pointerEvents = state ? 'auto' : 'none';
            }

            /* Every upload says what it is doing, in Arabic, in one place.
               He uploaded a photo and got nothing at all: no sign it had
               started, no "done", and on failure a bare English "Upload
               Failed" that names nothing. One small pill at the bottom of the
               room covers loading, done, and failed-with-a-reason for photos,
               videos, voice notes and the song. It never takes a tap: it is
               pointer-events:none, so nothing underneath it stops working. */
            window.zkUploadNotice = (function () {
                var el = null, hideTimer = null, goneTimer = null;
                function box() {
                    if (el && document.body && document.body.contains(el)) return el;
                    el = document.createElement('div');
                    el.id = 'zk-upload-note';
                    el.setAttribute('role', 'status');
                    el.setAttribute('aria-live', 'polite');
                    el.dir = 'rtl';
                    el.style.cssText = [
                        'position:fixed', 'left:50%', 'bottom:96px', 'z-index:2147483000',
                        'transform:translateX(-50%) translateY(8px)',
                        'display:none', 'align-items:center', 'gap:8px',
                        'max-width:min(86vw,340px)', 'padding:10px 16px', 'border-radius:999px',
                        "font:700 12px/1.6 'Cairo',system-ui,sans-serif", 'text-align:center',
                        'background:#FFF6EC', 'color:#5C4A3D', 'border:1.5px solid #E8CDB4',
                        'box-shadow:0 10px 24px rgba(77,23,39,.18)', 'pointer-events:none',
                        'opacity:0', 'transition:opacity .18s ease, transform .18s ease'
                    ].join(';');
                    document.body.appendChild(el);
                    return el;
                }
                return function (state, text) {
                    if (!document.body) return;
                    var b = box();
                    clearTimeout(hideTimer);
                    clearTimeout(goneTimer);
                    var icon = state === 'work' ? '⏳' : (state === 'ok' ? '✓' : '⚠');
                    b.textContent = icon + ' ' + String(text || '');
                    b.style.background = state === 'bad' ? '#FDEEE9' : (state === 'ok' ? '#F1F7EC' : '#FFF6EC');
                    b.style.borderColor = state === 'bad' ? '#E7B4A6' : (state === 'ok' ? '#C8DCC0' : '#E8CDB4');
                    b.style.display = 'flex';
                    requestAnimationFrame(function () {
                        b.style.opacity = '1';
                        b.style.transform = 'translateX(-50%) translateY(0)';
                    });
                    if (state !== 'work') {
                        hideTimer = setTimeout(function () {
                            b.style.opacity = '0';
                            b.style.transform = 'translateX(-50%) translateY(8px)';
                            goneTimer = setTimeout(function () { if (b.style.opacity === '0') b.style.display = 'none'; }, 240);
                        }, state === 'ok' ? 2600 : 7000);
                    }
                };
            })();

            /* One sentence a person can act on, from whatever the upload threw:
               no status codes, no English, no "Upload Failed". */
            window.zkUploadReason = function (err) {
                var msg = String((err && (err.message || err.error || err)) || '');
                var status = String((err && (err.status || err.code)) || '');
                if (/الحد هنا|too big/i.test(msg)) return msg;
                if (/allowed|format|صيغة/i.test(msg)) return 'الصيغة دي مش مسموحة هنا. جرّب صورة أو فيديو أو تسجيل عادي.';
                if (/413|too large|payload/i.test(msg)) return 'الملف أكبر من المسموح. جرّب ملف أصغر.';
                if (/401|403|permission|not authori/i.test(msg) || status === '401' || status === '403') return 'الرفع مش مسموح دلوقتي. جرّب تاني بعد شوية.';
                if (/Failed to fetch|NetworkError|network|offline/i.test(msg)) return 'النت قطع. راجع الاتصال وجرّب تاني.';
                if (/502|503|504|unavailable/i.test(msg)) return 'السيرفر مش مستجيب دلوقتي. جرّب تاني بعد لحظة.';
                return 'مش عارفة ترفع الملف دلوقتي. جرّب تاني.';
            };

            /* The two names on the cover are painted by the couple style with a
               face of its own, and that rule is !important, so the inline
               font-family this picker used to set on #ui-n never took effect:
               the face was saved and the names stayed in Cairo. The chosen
               face is handed to that rule as a custom property instead, and
               only when the couple actually chose one - a vault that never
               touched the picker keeps the default it has today. */
            window.zkNameFontChosen = function (value) {
                var v = String(value || '');
                var st = window.vaultState || null;
                if (!st) return false;
                return !!(st.userNameFontCustom || (v !== '' && v !== "'Nunito'"));
            };
            window.zkPaintNameFont = function () {
                try {
                    var st = window.vaultState || null;
                    var v = window.zkFontChoice ? window.zkFontChoice('userNameFont', st && st.userNameFont) : ((st && st.userNameFont) || '');
                    var root = document.documentElement;
                    if (window.zkNameFontChosen(v)) root.style.setProperty('--zk-name-font', v);
                    else root.style.removeProperty('--zk-name-font');
                } catch (e) { }
                /* the face the couple chose has to be on the elements that are
                   actually on screen, and it has to still be there after a
                   reload - the handler only ran while the sheet was open */
                if (window.zkPaintChosenFonts) window.zkPaintChosenFonts();
            };

            /* A chosen face is marked on the element it was chosen for, so the
               Arabic-run rule can put it first and keep the Arabic face right
               behind it: Latin text takes the choice, Arabic falls through to a
               face that can shape it. Without this the header font never
               reached #ui-msg, because its Arabic text is forced onto an Arabic
               face with !important and the choice lost every time. */
            /* The face this device last picked, kept here as well as in the
               vault. A session that cannot write - the master looking at
               someone else's room, a card preview - had its choice wiped by the
               next data echo, so picking a font looked like it did nothing.
               The device's own pick wins on this device; the vault is told on
               the next save that succeeds. */
            /* A room this session cannot write to (a master looking at someone
               else's vault, a card preview) echoes its stored fonts back over
               the pick a second or two after the choice is made, so a few
               one-off repaints are not enough - the echo always wins the last
               word. This keeps the device's own pick on the elements while the
               room is open, so the choice holds on screen and after a reload. */
            window.zkHoldFonts = function () {
                if (window.__zkHoldOn) return;
                window.__zkHoldOn = true;
                var started = Date.now();
                var tick = function () {
                    if (Date.now() - started > 180000) { try { clearInterval(window.__zkHoldT); } catch (e) { } return; }
                    var nf = '', mf = '';
                    try {
                        nf = localStorage.getItem(window.zkFontDeviceKey ? window.zkFontDeviceKey('userNameFont') : 'zk_font_userNameFont') || '';
                        mf = localStorage.getItem(window.zkFontDeviceKey ? window.zkFontDeviceKey('bigFont') : 'zk_font_bigFont') || '';
                    } catch (e) { }
                    if (nf) {
                        var n = document.getElementById('ui-n');
                        if (n) window.zkSetFace(n, nf);
                        var pl = document.querySelectorAll('.zk-name-a,.zk-name-b,#nf-a-name,#nf-b-name,#story-owner-name');
                        for (var i = 0; i < pl.length; i++) {
                            pl[i].setAttribute('data-zk-choice-font', '');
                            pl[i].style.setProperty('--zk-choice-font', nf);
                            window.zkSetFace(pl[i], nf);
                        }
                    }
                    if (mf) {
                        var m = document.getElementById('ui-msg');
                        if (m) {
                            window.zkSetFace(m, mf);
                        }
                    }
                };
                window.__zkHoldT = setInterval(tick, 800);
                tick();
            };

            window.addEventListener('load', function () {
                try { if (window.zkHoldFonts) window.zkHoldFonts(); } catch (e) { }
            });

            /* The device's copy of a pick belongs to one room, not to the whole
               device. It used to be a single key for every vault, so a face
               picked in one room followed the person into the next room they
               opened and beat that room's own saved face. That is the report:
               the picker was set, saved, reloaded, and the names came back in
               the other face - the reload was showing another room's pick.
               Now the key carries the room, and the room's own saved value is
               used when this device has nothing newer for this room. */
            window.zkFontDeviceKey = function (vaultKey) {
                var v = '';
                try {
                    v = String((window.SanctuaryEngine && SanctuaryEngine.getActiveUID && SanctuaryEngine.getActiveUID())
                        || window.currentUser || window.currentUserFolder || '');
                } catch (e) { v = ''; }
                if (!v || v === 'undefined' || v === 'null') v = 'room';
                return 'zk_font_' + v + '_' + vaultKey;
            };
            window.zkFontChoice = function (vaultKey, fallback) {
                var d = '';
                try { d = localStorage.getItem(window.zkFontDeviceKey(vaultKey)) || ''; } catch (e) { d = ''; }
                if (d) return d;
                var st = window.vaultState || null;
                var inVault = st ? String(st[vaultKey] || '') : '';
                return inVault || fallback || '';
            };
            window.zkPaintChosenFonts = function () {
                try {
                    var st = window.vaultState || null;
                    if (!st) return;
                    var mark = function (el, family) {
                        if (!el || !family) return;
                        el.setAttribute('data-zk-choice-font', '');
                        el.style.setProperty('--zk-choice-font', family);
                        /* the room's own class rules carry the default face; an
                           inline declaration without !important lost to them on
                           #ui-n, which is why the big names kept the old font */
                        window.zkSetFace(el, family);
                        /* the names at the top of the room are painted by the
                           two plate spans, not by #ui-n - they carried the
                           default face and ignored the pick */
                        var isNameEl = (el.id === 'ui-n') || (el.classList && el.classList.contains('f-nun'));
                        var plates = isNameEl ? document.querySelectorAll('.zk-name-a,.zk-name-b') : [];
                        for (var i = 0; i < plates.length; i++) {
                            plates[i].setAttribute('data-zk-choice-font', '');
                            plates[i].style.setProperty('--zk-choice-font', family);
                            window.zkSetFace(plates[i], family);
                        }
                    };
                    var nameFace = window.zkFontChoice('userNameFont', st.userNameFont);
                    var msgFace = window.zkFontChoice('bigFont', st.bigFont);
                    if (window.zkNameFontChosen && window.zkNameFontChosen(nameFace)) {
                        /* the name on the message: the chip above the message text
                           carries the same name, so it takes the same face */
                        mark(document.getElementById('story-owner-name'), nameFace);
                        mark(document.getElementById('ui-n'), nameFace);
                        mark(document.getElementById('nf-a-name'), nameFace);
                        mark(document.getElementById('nf-b-name'), nameFace);
                    }
                    if (st.bigFontCustom && msgFace) mark(document.getElementById('ui-msg'), msgFace);
                } catch (e) { }
            };

            // ★ FONT DROPDOWN FIX: Dynamically inject Google Font + apply to preview elements immediately
            /* The Arabic faces that go behind a chosen face.

               A face picked for a name or a story that is written in Arabic
               has to keep Arabic faces behind it: a display face picked for
               Latin letters has no Arabic of its own, and without a face
               behind it the Arabic words drop to whatever the phone calls its
               default - which is the "it comes out English" complaint.

               arabic-runs.js already builds that chain for anything it marks,
               but this handler wrote the bare face with !important, which beat
               the chain and left the Arabic with nothing behind it. Every
               write in this handler goes through here now, so a pick is always
               the face plus the Arabic faces behind it. */
            window.zkFaceStack = function (face) {
                var f = String(face || '').trim();
                if (!f) return '';
                return f + ', "IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, "Geeza Pro", sans-serif';
            };
            window.zkSetFace = function (el, face) {
                if (!el || !face) return;
                try {
                    el.style.setProperty('font-family', window.zkFaceStack(face), 'important');
                    el.setAttribute('data-zk-choice-font', '');
                    el.style.setProperty('--zk-choice-font', String(face).trim());
                } catch (e) { }
            };

            /* ONE WRITER. This handler used to paint the room itself, while
               admin-picks.js painted the same elements from its own pass; two
               painters on one property is why a fix in one place kept breaking
               the other. It now hands the pick to the one owner and does
               nothing else. */
            window.handleFontSelect = function(selectEl, vaultKey, targetElId) {
                var fontVal = (selectEl && selectEl.value) || '';
                if (!fontVal) return;
                if (window.ZKFontPicks && window.ZKFontPicks.pick) {
                    window.ZKFontPicks.pick(vaultKey, fontVal);
                    return;
                }
                /* no owner on the page (a stripped build): remember the pick
                   and let the room's own pass draw it */
                try { if (vaultKey && window.vaultState) window.vaultState[vaultKey] = fontVal; } catch (e) { }
                try { if (typeof window.svDB === 'function') window.svDB(); } catch (e) { }
            };

            // Global motion switcher for mobile performance
            window.handleMotionSelect = function(selectEl) {
                const styleVal = selectEl ? selectEl.value : (vaultState.motionStyle || 'fast');
                vaultState.motionStyle = styleVal;
                applyMotionProfile(styleVal);
                svDB();
                pushToCloud();
            };

            window.applyMotionProfile = function(style) {
                const s = style || vaultState.motionStyle || 'fast';
                const root = document.documentElement;
                if (s === 'fast') {
                    root.style.setProperty('--card-transition', 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)');
                    root.style.setProperty('--card-shadow', '0 10px 25px rgba(0,0,0,0.08)');
                } else if (s === 'smooth') {
                    root.style.setProperty('--card-transition', 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)');
                    root.style.setProperty('--card-shadow', '0 20px 35px rgba(0,0,0,0.1)');
                } else if (s === 'lite') {
                    root.style.setProperty('--card-transition', 'transform 0.22s cubic-bezier(0.25, 1, 0.5, 1)');
                    root.style.setProperty('--card-shadow', 'none');
                } else { // classic
                    root.style.setProperty('--card-transition', 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)');
                    root.style.setProperty('--card-shadow', '0 20px 40px rgba(0,0,0,0.1)');
                }
            };

                        // GESTURE & IDENTITY MASTER ENGINE 🏎️
            const ref = (db, path) => db.ref(path);
            const onValue = (r, cb) => r.on('value', cb);
            const push = (r, data) => r.push(data);
            const set = (r, data) => r.set(data);
            const update = (r, data) => r.update(data);
            const removeRef = (r) => r.remove();

            // HIGH-END SVG FALLBACKS
            const SVG_GOLD = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fbbf24'><path d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'/></svg>";
            const SVG_ROSE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23f9a8d4'><path d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'/></svg>";

            var chatMsgs, profileOverlay, sPane;
            let holdTimer, logoClickCount = 0;


            // ✅ CACHE ONLY: localStorage is a fallback cache, NOT the source of truth
                        let _svDbCloudTimer = null;
            const svDB = (skipCloud = false) => {
                try {
                    localStorage.setItem(DB_ID, JSON.stringify(vaultState));
                } catch (e) { /* ignore storage errors */ }

                /* What this device has changed and not yet written. The push
                   below is debounced, and a snapshot made before it lands still
                   carries the old value; the merge takes that snapshot, so a
                   photo deleted a moment ago came back. The keys are known from
                   the moment of the change, not from the moment of the write. */
                try {
                    if (window.__zkLastSent && typeof window.__zkDiffPayload === 'function') {
                        window.__zkInFlightKeys = Object.keys(window.__zkDiffPayload(window.__zkLastSent, vaultState));
                        /* A field can change and then change back before the
                           save runs - add a photo, delete it again in the same
                           second. Compared with what was last sent it looks
                           unchanged, so nothing was written, and the photo the
                           couple deleted stayed in the cloud. Remember every
                           field that moved, and send those too. */
                        const _d = window.__zkDirty || (window.__zkDirty = {});
                        const _t = Date.now();
                        window.__zkInFlightKeys.forEach(function (k) { _d[k] = _t; });
                        Object.keys(_d).forEach(function (k) { if (_t - _d[k] > 60000) delete _d[k]; });
                    }
                } catch (e) { }

                const syncEl = document.getElementById('sync-i');
                if (syncEl) {
                    syncEl.style.opacity = '1';
                    setTimeout(() => { if (syncEl) syncEl.style.opacity = '0'; }, 1500);
                }
                buildUI();

                /* The gallery screens are drawn on demand, so a photo that
                   arrives while one of them is open - the upload itself is the
                   usual case - left the screen showing the list it had before
                   the upload: an empty gallery with no Delete on it, while the
                   room held the photo. Redraw them after every change. */
                try {
                    if (typeof window.renderAdminGallery === 'function') window.renderAdminGallery();
                    var _pmOpen = document.getElementById('zk-photo-manager');
                    if (_pmOpen && !_pmOpen.hidden && typeof window.renderPhotoManager === 'function') window.renderPhotoManager();
                } catch (e) { }

                if (!skipCloud) {
                    /* A change always asks for a save, even while the room is
                       reading a snapshot. It used to skip the save entirely in
                       that moment, and nothing asked again: the delete made in
                       the second after an upload never reached the cloud. The
                       save itself now waits for the read to finish. */
                    if (_svDbCloudTimer) clearTimeout(_svDbCloudTimer);
                    _svDbCloudTimer = setTimeout(() => {
                        if (typeof pushToCloud === 'function') pushToCloud();
                    }, 400);
                }
            };
            window.svDB = svDB;

            // ✅ CLOUD PUSH: used after intentional edits (Save/Sync)
            const pushToCloud = async () => {
                if (window._syncingFromCloud) {
                    /* A save asked for while the room is reading a snapshot is
                       not dropped: it waits for the read and tries again, as
                       many times as it takes while the read is still going. */
                    try {
                        window.__zkSyncWaits = (window.__zkSyncWaits || 0) + 1;
                        if (window.__zkSyncWaits < 40 && !window.__zkSyncRetry) {
                            window.__zkSyncRetry = setTimeout(function () {
                                window.__zkSyncRetry = null;
                                try { window.pushToCloud(); } catch (e) { }
                            }, 700);
                        }
                    } catch (e) { }
                    return { ok: false, reason: 'syncing' };
                }
                window.__zkSyncWaits = 0;

                const vaultId = SanctuaryEngine.getActiveUID();
                if (!vaultId || vaultId === 'undefined' || vaultId === 'null') {
                    console.warn('ZEKRA: Cloud push skipped — no valid UID.');
                    return { ok: false, reason: 'no-vault' };
                }
                if (!firebase.apps || !firebase.apps.length || currentUser === 'guest') return { ok: false, reason: 'no-auth' };
                /* A room that has not read its vault yet has nothing true to
                   save. This is the check that stops a default room being
                   written over a real one. */
                if (!window.__zkVaultLoaded) {
                    console.warn('ZEKRA: Cloud push skipped - this page has not read the vault yet.');
                    return { ok: false, reason: 'not-loaded' };
                }

                let updates = null;
                try {
                    if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                        await SanctuaryEngine.ensureAuth(vaultId);
                    }
                    const payload = JSON.parse(JSON.stringify(window.vaultState || vaultState));
                    // The story's real home is stories/A and stories/B. The copies
                    // under data are mirrors for the screens that still read them, so
                    // take the newest text from the story cache and never let a device
                    // holding an old copy write it back over newer words.
                    try {
                        const storySnap = (typeof window.getStorySnapshot === 'function') ? window.getStorySnapshot() : null;
                        if (storySnap) {
                            const sideA = storySnap.A || {};
                            const sideAAt = Number(sideA.updatedAt || 0) || 0;
                            const mirrorAt = Number(payload.longMessageAt || 0) || 0;
                            if (typeof sideA.text === 'string' && sideA.text.trim() && sideAAt >= mirrorAt) {
                                payload.longMessage = sideA.text;
                                payload.dm_large = sideA.text;
                                payload.storyA = sideA.text;
                                payload.longMessageAt = sideAAt;
                                payload.dmLargeAt = sideAAt;
                            }
                            const sideB = storySnap.B || {};
                            if (typeof sideB.text === 'string' && sideB.text.trim()) payload.storyB = sideB.text;
                        }
                    } catch (storyErr) { console.warn('story mirror skipped:', storyErr && storyErr.message); }
                    /* ONE FIELD AT A TIME.
                       This used to write the whole document: every save replaced
                       users/<vault>/data with this device's copy of everything, so
                       when both partners were in the room at the same moment the
                       second save erased whatever the first had just written.
                       Now only the keys that changed on this device are written,
                       so two people editing different things both keep their work.
                       A key neither of us touched is never sent at all. */
                    updates = window.__zkDiffPayload(window.__zkLastSent || {}, payload);
                    /* a field that moved since the last save goes with it, even
                       when it has moved back to the value that was last sent */
                    try {
                        const _d = window.__zkDirty || {};
                        const _now = Date.now();
                        Object.keys(_d).forEach(function (k) {
                            if (_now - _d[k] > 60000) return;
                            if (!Object.prototype.hasOwnProperty.call(payload, k)) return;
                            if (JSON.stringify(updates[k]) === JSON.stringify(payload[k])) return;
                            updates[k] = payload[k];
                        });
                    } catch (e) { }
                    const changed = Object.keys(updates).length;
                    if (changed) {
                        /* Which fields this device is writing, held for as long as
                           the write is in the air. A snapshot that was made before
                           the write lands still carries the old value - a photo
                           the couple just deleted, for one - and the merge below
                           used to take it, so the deleted photo came back on the
                           next open and the next save put it back in the cloud.
                           These keys are put back on top of any snapshot that
                           arrives while the write is in flight. */
                        window.__zkInFlightKeys = Object.keys(updates);
                        await firebase.database().ref(`users/${vaultId}/data`).update(updates);
                        /* A snapshot made before this write can still arrive
                           after it - Firebase delivers them in its own time -
                           and it carries the old value. Remember when each key
                           was written so the merge can tell old news from a
                           real change by the other side. */
                        try {
                            const _w = window.__zkWrittenKeys || (window.__zkWrittenKeys = {});
                            const _t = Date.now();
                            Object.keys(updates).forEach(function (k) { _w[k] = _t; });
                            Object.keys(_w).forEach(function (k) { if (_t - _w[k] > 60000) delete _w[k]; });
                        } catch (e) { }
                        /* A field the guard held back is a field this device had
                           not read. Take the vault's own value for it, so the
                           screen never keeps showing something that was not
                           saved. */
                        try {
                            const decided = window.ZKSafety && ZKSafety.lastDecision && ZKSafety.lastDecision(`users/${vaultId}/data`);
                            if (decided && decided.held && decided.held.length) {
                                const srvData = (ZKSafety.value(vaultId) || {}).data || {};
                                let healed = 0;
                                decided.held.forEach(function (h) {
                                    if (Object.prototype.hasOwnProperty.call(srvData, h.k)) {
                                        vaultState[h.k] = srvData[h.k];
                                        payload[h.k] = srvData[h.k];
                                        healed++;
                                    }
                                });
                                if (healed) {
                                    try { buildUI(true); } catch (e) { }
                                    console.log('ZEKRA: kept the vault own value for ' + healed + ' field(s) this device had not read');
                                }
                            }
                        } catch (e) { }
                        console.log('✅ ZEKRA: ' + changed + ' field(s) written for vault:', vaultId);
                    } else {
                        console.log('ZEKRA: nothing changed, nothing written');
                    }
                    window.__zkLastSent = JSON.parse(JSON.stringify(payload));
                    window.__zkInFlightKeys = [];
                    /* Anything that moved while this write was in the air is
                       still owed to the cloud. Ask for another save instead of
                       clearing the mark that would have carried it. */
                    try {
                        const _rest = window.__zkDiffPayload(payload, vaultState);
                        const _restKeys = Object.keys(_rest);
                        if (_restKeys.length) {
                            const _d = window.__zkDirty || (window.__zkDirty = {});
                            const _t2 = Date.now();
                            _restKeys.forEach(function (k) { _d[k] = _t2; });
                            if (!window.__zkRestTimer) {
                                window.__zkRestTimer = setTimeout(function () {
                                    window.__zkRestTimer = null;
                                    try { window.pushToCloud(); } catch (e) { }
                                }, 400);
                            }
                        } else {
                            window.__zkDirty = {};
                        }
                    } catch (e) { window.__zkDirty = {}; }
                    /* the stamp is a courtesy: a refused stamp must not turn a
                       write that landed into "not saved" on the screen */
                    try { await firebase.database().ref(`users/${vaultId}/lastSeen`).set(firebase.database.ServerValue.TIMESTAMP); } catch (stampErr) { }
                    console.log('✅ ZEKRA: Cloud sync complete for vault:', vaultId);
                    /* the vault took it: nothing is waiting any more */
                    try { if (window.zkUnsaved) window.zkUnsaved.clear(vaultId); } catch (e2) { }
                    if (window.zkSaveState) window.zkSaveState.ok('');
                    return { ok: true, changed: changed };
                } catch (e) {
                    window.__zkInFlightKeys = [];
                    console.warn('Firebase cloud push failed:', e?.message || e);
                    /* keep what could not be written, and say so out loud */
                    try { if (window.zkUnsaved && updates && Object.keys(updates).length) window.zkUnsaved.save(vaultId, updates); } catch (e2) { }
                    if (window.zkSaveState) window.zkSaveState.fail('Not saved yet: ' + ((e && e.message) || 'the vault did not answer') + '. Your last change is still on this device and will be sent again.');
                    return { ok: false, reason: 'error', error: e };
                }
            };
            window.pushToCloud = pushToCloud;

            /* A write that failed is tried again: when the browser comes back
               online, and every 20 seconds while something is still waiting. */
            window.addEventListener('online', function () {
                try { if (window.zkSaveState && window.zkSaveState.pending) window.pushToCloud(); } catch (e) { }
            });
            setInterval(function () {
                try { if (window.zkSaveState && window.zkSaveState.pending) window.pushToCloud(); } catch (e) { }
            }, 20000);

            /* The difference between what this device last knew and what it holds
               now: the exact set of fields to write. A field that did not change
               here is left alone, whoever else may have changed it. */
            window.__zkDiffPayload = function (prev, next) {
                const out = {};
                const p = (prev && typeof prev === 'object') ? prev : {};
                const n = (next && typeof next === 'object') ? next : {};
                const keys = new Set(Object.keys(p).concat(Object.keys(n)));
                keys.forEach(function (k) {
                    if (k === 'undefined') return;
                    const a = p[k], b = n[k];
                    let same;
                    try { same = JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }
                    catch (e) { same = false; }
                    if (same) return;
                    out[k] = (b === undefined) ? null : b;
                });
                return out;
            };

            // INITIALIZE CLOUD SYNC
            try {
                const fbApp = !firebase.apps.length ? firebase.initializeApp(firebaseConfig) : firebase.app();
                window.firebaseData = fbApp.database();
                window.firebaseData.goOnline();
                /* Set only when this page has actually read its vault. */
                if (typeof window.__zkVaultLoaded === 'undefined') window.__zkVaultLoaded = false;

                /* A room whose vault does not exist yet is not a finished room.
                   Before this, the first of the two saw a complete-looking page
                   with a default name and no way to tell it was waiting. */
                /* A card is a verdict, so the page asks whether it is current
                   before it says anything. Three mechanical paths, no guessing:
                   a page restored from the back/forward cache is yesterday's
                   code in today's browser and is taken again; a new service
                   worker taking over reloads the page once, which is how a fix
                   reaches a phone that has not closed the tab; and the update
                   check runs on load so a deploy is noticed the same day. */
                (function () {
                    try {
                        if (navigator.serviceWorker) {
                            /* The very first install also claims the page, and
                               that is not an update: only a page that already
                               had a worker reloads, and only once per session. */
                            var hadController = !!navigator.serviceWorker.controller;
                            navigator.serviceWorker.addEventListener('controllerchange', function () {
                                if (!hadController) return;
                                try {
                                    if (sessionStorage.getItem('zk_sw_reload') === '1') return;
                                    sessionStorage.setItem('zk_sw_reload', '1');
                                } catch (e) { }
                                location.reload();
                            });
                            navigator.serviceWorker.getRegistration().then(function (reg) {
                                if (reg && reg.update) reg.update().catch(function () { });
                            }).catch(function () { });
                            /* A waiting worker is told when this page has nothing
                               in flight. Taking over mid-download kills the
                               request the old worker was answering, and a clip
                               restarts from zero - the still picture a customer
                               sees before the video plays. The worker waits for
                               this message, and takes over on its own after
                               twenty seconds if it never comes. */
                            var zkToldWorker = false;
                            var zkTellWorkerIdle = function () {
                                if (zkToldWorker) return;
                                try {
                                    navigator.serviceWorker.getRegistration().then(function (reg) {
                                        if (!reg) return;
                                        /* the first install is not a waiting worker
                                           yet, so the message goes to whichever of
                                           the two exists */
                                        var worker = reg.waiting || reg.installing;
                                        if (!worker) return;
                                        var busy = false;
                                        try {
                                            var vids = document.querySelectorAll('video');
                                            for (var i = 0; i < vids.length; i++) {
                                                var v = vids[i];
                                                if (v.networkState === 2 && !v.error && v.readyState < 3) { busy = true; break; }
                                            }
                                        } catch (e) { busy = false; }
                                        if (busy) return;
                                        zkToldWorker = true;
                                        try { worker.postMessage({ type: 'zk-activate-now' }); } catch (e) { }
                                    }).catch(function () { });
                                } catch (e) { }
                            };
                            var zkIdleTries = 0;
                            var zkIdleTimer = setInterval(function () {
                                zkIdleTries++;
                                zkTellWorkerIdle();
                                if (zkToldWorker || zkIdleTries > 18) clearInterval(zkIdleTimer);
                            }, 800);
                            window.addEventListener('load', function () { setTimeout(zkTellWorkerIdle, 1200); });
                        }
                    } catch (e) { }
                    window.__zkCheckStalePage = function () {
                        try {
                            if (!navigator.serviceWorker) return;
                            navigator.serviceWorker.getRegistration().then(function (reg) {
                                if (reg && reg.update) reg.update().catch(function () { });
                            }).catch(function () { });
                        } catch (e) { }
                    };
                    window.addEventListener('pageshow', function (e) {
                        if (e.persisted) { try { location.reload(); } catch (err) { } }
                    });
                })();

                const showVaultWaiting = () => {
                    /* ask for a fresh worker before accusing anybody */
                    try { if (window.__zkCheckStalePage) window.__zkCheckStalePage(); } catch (e) { }
                    /* One calm card, one way forward. The safety layer owns it
                       so a vault that is not ready and a vault that could not
                       be read look and behave the same: nothing is written,
                       and there is a button to try again. */
                    try {
                        if (window.ZKSafety && ZKSafety.showRetry) {
                            ZKSafety.showRetry({ reason: 'not-ready' });
                            return;
                        }
                        if (document.getElementById('zk-vault-waiting')) return;
                        const app = document.getElementById('app-v');
                        if (app) app.style.display = 'none';
                    } catch (e) { }
                };

                const startCloudSync = () => {
                    if (window.__zekraCloudListenersStarted) return;
                    window.__zekraCloudListenersStarted = true;

                    /* if the vault record is not there, say so instead of drawing
                       a finished-looking room over nothing */
                    if (currentRole !== 'master' && currentUser !== 'guest') {
                        /* One read, one id, taken the moment the page starts, used
                           to decide whether the couple's room exists. Both halves
                           can be wrong while the page is still waking up: the
                           local session may not have hydrated, so the id falls
                           back to the sign-in uid, which is never the room's own
                           path - and an offline client answers "nothing here"
                           without having asked anybody. Either way an established
                           room was told it was still waiting for its second
                           person. So: ask again, on a fresh id, and never call a
                           room empty on an answer we did not get. */
                        const zkRoomReady = (attempt) => {
                            try {
                                const vidNow = (window.SanctuaryEngine && SanctuaryEngine.getActiveUID)
                                    ? (SanctuaryEngine.getActiveUID() || currentUser) : currentUser;
                                const authUid = (window.firebase && firebase.auth && firebase.auth().currentUser)
                                    ? firebase.auth().currentUser.uid : null;
                                /* The demo writes its own session into this origin
                                   so the sample room can run. A visitor who tries
                                   the demo and then opens the room was treated as
                                   a room called demo, which has no record, and was
                                   told their vault was still being prepared. They
                                   have no room yet: the sign-in page is the honest
                                   answer, and the demo's session goes with it. */
                                if (/^demo([_-]|$)/i.test(String(vidNow || ''))) {
                                    try { localStorage.removeItem('zekra_session_id'); } catch (e) { }
                                    try { location.replace('login.html'); } catch (e) { }
                                    return;
                                }
                                if (!vidNow || vidNow === 'undefined' || vidNow === 'null' || (authUid && vidNow === authUid)) {
                                    if (attempt < 5) return setTimeout(function () { zkRoomReady(attempt + 1); }, 700);
                                    return;
                                }
                                window.firebaseData.ref('users/' + vidNow).once('value').then(function (snap) {
                                    if (snap && snap.exists()) return;
                                    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
                                    if (attempt < 4) return setTimeout(function () { zkRoomReady(attempt + 1); }, 900);
                                    showVaultWaiting();
                                }).catch(function () { /* a refused read is not proof of an empty vault */ });
                            } catch (e) { }
                        };
                        window.__zkVaultReadyCheck = zkRoomReady;
                        zkRoomReady(0);
                    }

                    if (currentUser !== 'guest') {
                        const vaultId = SanctuaryEngine.getActiveUID() || currentUser;

                        // 🛡️ VAULT LOCK WATCHDOG
                        if (currentRole !== 'master') {
                            window.firebaseData.ref(`users/${vaultId}/settings/locked`).on('value', snap => {
                                // Also check frozen status
                                window.firebaseData.ref(`users/${vaultId}/settings/frozen`).once('value', fSnap => {
                                    const isFrozen = fSnap.val();
                                    if (isFrozen) {
                                        const lockOverlay = document.getElementById('vault-locked-overlay');
                                        if (lockOverlay) {
                                            lockOverlay.innerHTML = '<div class="flex flex-col items-center justify-center gap-6 p-8 text-center"><i class="ri-snowy-fill text-6xl text-blue-400 animate-pulse"></i><h2 class="text-white font-black text-2xl">Account Frozen </h2><p class="text-gray-400 text-sm">This account has been frozen by the administrator.</p></div>';
                                            lockOverlay.style.display = 'flex';
                                        }
                                        const appV = document.getElementById('app-v');
                                        if (appV) appV.style.display = 'none';
                                        return;
                                    }
                                }).catch(() => {});

                                // 📅 EXPIRY DATE WATCHER
                                window.firebaseData.ref(`users/${vaultId}/settings/expiresAt`).once('value', expSnap => {
                                    const expiry = expSnap.val();
                                    if (expiry) {
                                        const expiryDate = new Date(expiry + 'T23:59:59');
                                        const now = new Date();
                                        if (expiryDate < now) {
                                            const lockOverlay = document.getElementById('vault-locked-overlay');
                                            if (lockOverlay) {
                                                lockOverlay.innerHTML = '<div class="flex flex-col items-center justify-center gap-6 p-8 text-center"><i class="ri-hourglass-fill text-6xl text-orange-400"></i><h2 class="text-white font-black text-2xl">Access Expired ⏳</h2><p class="text-gray-400 text-sm">Your access to this vault expired on ' + expiry + '.</p></div>';
                                                lockOverlay.style.display = 'flex';
                                            }
                                            const appV = document.getElementById('app-v');
                                            if (appV) appV.style.display = 'none';
                                        }
                                    }
                                }).catch(() => {});

                                const isLocked = snap.val();
                                const lockOverlay = document.getElementById('vault-locked-overlay');
                                if (isLocked) {
                                    if (lockOverlay) lockOverlay.style.display = 'flex';
                                    const appV = document.getElementById('app-v');
                                    if (appV) appV.style.display = 'none';
                                } else {
                                    if (lockOverlay) lockOverlay.style.display = 'none';
                                    const appV = document.getElementById('app-v');
                                    if (appV) appV.style.display = 'flex';
                                }
                            }, err => console.warn('Lock watchdog error:', err && err.message));
                        }

                        // Trigger Activation for first-time users
                        if (currentRole === 'user') {
                            SanctuaryEngine.markActivated(vaultId);
                        }

                        SanctuaryEngine.listenToVault(vaultId, (vaultData, meta) => {
                            /* A read that failed, or came back with no vault in
                               it, is not an empty vault. The room says so calmly
                               and writes nothing at all. */
                            if (meta && meta.error) {
                                window.__zkVaultLoaded = false;
                                if (currentRole !== 'master' && window.ZKSafety) {
                                    /* Which card depends on why: with no sign-in
                                       at all, "try again" is advice that cannot
                                       work, so the card asks for the sign-in
                                       that will. */
                                    var signedInNow = false;
                                    try { signedInNow = !!(window.firebase && firebase.auth && firebase.auth().currentUser); } catch (e) { }
                                    ZKSafety.showRetry({ reason: signedInNow ? 'unreadable' : 'signed-out' });
                                }
                                return;
                            }
                            if (!vaultData || !vaultData.data) {
                                /* nothing is stored for this account yet: say it
                                   is waiting instead of drawing a finished room */
                                window.__zkVaultLoaded = false;
                                if (currentRole !== 'master') showVaultWaiting();
                                return;
                            }
                            window.__zkVaultLoaded = true;
                            if (window.ZKSafety) ZKSafety.hideRetry();
                            window.__latestVaultMeta = vaultData;
                            /* A snapshot that carries exactly what this device
                               already applied is not news. The room rebuilt
                               itself on it - names, song and story - and a
                               phone reads that as the page flickering. */
                            try {
                                const _snapSig = JSON.stringify(vaultData);
                                if (_snapSig === window.__zkSnapSig) return;
                                window.__zkSnapSig = _snapSig;
                            } catch (e) { }
                            /* the vault keeps the language per person; it decides the
                               page and the settings panel, both ways */
                            try {
                                const _sideLang = (vaultData.settings && vaultData.settings.lang)
                                    ? (vaultData.settings.lang[String(window.currentSide || 'A').toUpperCase()] || vaultData.settings.lang.A || vaultData.settings.lang.B)
                                    : null;
                                if (_sideLang && window.zkApplySiteLang) window.zkApplySiteLang(_sideLang);
                            } catch (e) { }
                            if (typeof window.applySmartPartnerNames === 'function') {
                                window.applySmartPartnerNames(vaultData);
                            }
                            const data = vaultData.data;
                            if (data) {
                                window._syncingFromCloud = true;
                                /* the first copy of the document this device sees is
                                   the baseline every later save is compared with */
                                if (!window.__zkLastSent) {
                                    try { window.__zkLastSent = JSON.parse(JSON.stringify(data)); } catch (e) { window.__zkLastSent = {}; }
                                }
                                try {
                                    // Source of Truth: Merge Cloud data into Local State in-place to preserve Proxy & window.vaultState
                                    const merged = Object.assign({}, DEF, data);
                                    const target = (window.vaultState && typeof window.vaultState === 'object') ? window.vaultState : vaultState;
                                    /* a field this device is writing right now is
                                       not taken from a snapshot that was made
                                       before that write: the snapshot is older
                                       news, and taking it undid the write on
                                       screen until the next save put it back */
                                    const _inFlight = (window.__zkInFlightKeys || []).slice();
                                    /* keys written in the last few seconds, and
                                       therefore newer than a snapshot that was
                                       already on its way when they were written */
                                    try {
                                        const _w = window.__zkWrittenKeys || {};
                                        const _now = Date.now();
                                        Object.keys(_w).forEach(function (k) {
                                            if (_now - _w[k] < 10000 && _inFlight.indexOf(k) === -1) _inFlight.push(k);
                                        });
                                        const _dd = window.__zkDirty || {};
                                        Object.keys(_dd).forEach(function (k) {
                                            if (_now - _dd[k] < 10000 && _inFlight.indexOf(k) === -1) _inFlight.push(k);
                                        });
                                    } catch (e) { }
                                    const _held = {};
                                    _inFlight.forEach(function (k) { if (k in target) _held[k] = target[k]; });
                                    Object.keys(target).forEach(k => { if (!(k in merged)) delete target[k]; });
                                    Object.assign(target, merged);
                                    Object.keys(_held).forEach(function (k) { target[k] = _held[k]; });
                                    /* The snapshot changed the room's own data
                                       without a save, so nothing redrew the
                                       gallery screens: an open photo manager kept
                                       showing "no photos" over a room that had
                                       one. */
                                    try {
                                        if (typeof window.renderAdminGallery === 'function') window.renderAdminGallery();
                                        var _pmNow = document.getElementById('zk-photo-manager');
                                        if (_pmNow && !_pmNow.hidden && typeof window.renderPhotoManager === 'function') window.renderPhotoManager();
                                    } catch (e) { }
                                    vaultState = target;
                                    window.vaultState = target;
                                    /* A save that failed is still this person's work.
                                       Before this, the next open replaced it with the
                                       older cloud copy and the edit was gone with
                                       nothing said. The unsaved fields are kept on
                                       this device, put back on top of the copy that
                                       just arrived, and sent again. */
                                    try {
                                        const _pending = window.zkUnsaved && window.zkUnsaved.read(vaultId);
                                        if (_pending && typeof _pending === 'object' && Object.keys(_pending).length) {
                                            Object.keys(_pending).forEach(function (k) { if (k !== 'undefined') target[k] = _pending[k]; });
                                            if (window.zkSaveState) window.zkSaveState.fail('Not saved yet. This device still has your last change and will send it again.');
                                            setTimeout(function () { try { window.pushToCloud(); } catch (e) { } }, 1500);
                                        }
                                    } catch (e) { }
                                    /* the couple's own face outlives a reload: this
                                       device remembers the pick, so a room record
                                       that never stored it cannot reset the names */
                                    try {
                                        var _devFont = window.__zkNameFontFromDevice || '';
                                        var _stFont = String(target.userNameFont || '');
                                        if (_devFont && _devFont !== "'Nunito'" && _devFont !== '"Nunito"'
                                            && (!target.userNameFontCustom || _stFont === "'Nunito'" || _stFont === '"Nunito"')) {
                                            target.userNameFont = _devFont;
                                            target.userNameFontCustom = true;
                                        }
                                    } catch (e) { }

                                    // Sync identity / mainTitle / settings.sd if present
                                    const idData = vaultData.identity || {};
                                    const configData = vaultData.config || {};
                                    const newTitle = idData.mainTitle || configData.mainTitle || data.n;
                                    if (newTitle) {
                                        vaultState.n = newTitle;
                                    }
                                    if (!data.sd && vaultData.settings && vaultData.settings.sd) {
                                        vaultState.sd = vaultData.settings.sd;
                                    }

                                    try { localStorage.setItem(DB_ID, JSON.stringify(vaultState)); } catch (e) {}

                                    const admStartInp = document.getElementById('admin-start-date-input');
                                    if (admStartInp && document.activeElement !== admStartInp) admStartInp.value = vaultState.sd || '';
                                    const tabStartInp = document.getElementById('vaultState-sd');
                                    if (tabStartInp && document.activeElement !== tabStartInp) tabStartInp.value = vaultState.sd || '';

                                    buildUI(true);
                                    if (typeof window.paintCoinBalance === 'function') window.paintCoinBalance();
                                    /* the shop sits open on the room page, so it is
                                       filled here rather than when a tab is pressed:
                                       until now nothing called this on load and the
                                       shop was an empty box with its coins beside it */
                                    if (typeof renderShopProducts === 'function') { try { renderShopProducts(); } catch (e) { } }
                                    if (typeof syncUI === 'function') syncUI();
                                    if (typeof updateSoulUI === 'function') updateSoulUI();
                                    if (typeof window.renderFirstDateExtra === 'function') window.renderFirstDateExtra();
                                    if (typeof window.renderDualStory === 'function') window.renderDualStory();
                                    if (vaultState.c && typeof updateGlobalBranding === 'function') {
                                        updateGlobalBranding(vaultState.c);
                                    }
                                } finally {
                                    setTimeout(() => {
                                        window._syncingFromCloud = false;
                                    }, 200);
                                }
                            } else {
                                buildUI(true);
                                if (typeof window.paintCoinBalance === 'function') window.paintCoinBalance();
                                if (typeof renderShopProducts === 'function') { try { renderShopProducts(); } catch (e) { } }
                                if (typeof syncUI === 'function') syncUI();
                            }
                        });
                    }
                };

                // 🔐 GUARANTEED AUTHENTICATION: Ensure auth != null BEFORE attaching RTDB listeners
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                    const authFallbackTimer = setTimeout(startCloudSync, 2500);
                    SanctuaryEngine.ensureAuth(currentUser).then(() => {
                        clearTimeout(authFallbackTimer);
                        console.log('✅ ZEKRA: Auth session verified (auth != null).');
                        startCloudSync();
                    }).catch(e => {
                        clearTimeout(authFallbackTimer);
                        console.warn('Auth handshake note:', e);
                        startCloudSync();
                    });
                } else {
                    startCloudSync();
                }
            } catch (e) {
                console.error("Cloud Sync init issue:", e);
            }

                        // --- SMART MUSIC & VINYL ENGINE ---
            let isPlayerPlaying = false;
            let vAudio = new Audio();

            /* The song card we draw ourselves: artwork, the song, one way in.
               Nothing here depends on Spotify answering, so it is the same card
               whether the embed loads or not. The title and the artist come
               from the room when the couple filled them in, and otherwise from
               Spotify's own public oEmbed - which only ever improves the card,
               never blocks it. */
            function songCardHtml(embedUrl, trackUrl) {
                const fallbackArt = 'plant/7-full.webp';
                const t = String(vaultState.title || '').trim();
                const a = String(vaultState.artist || '').trim();
                const art = String(vaultState.art || '').trim() || fallbackArt;
                const title = (t && t !== 'Memory Song') ? t : 'Our song';
                const artist = (a && a !== 'Our Track') ? a : 'On Spotify';
                const href = trackUrl || embedUrl.replace('/embed/', '/');
                const html = '<a class="zk-song-card" href="' + href + '" target="_blank" rel="noopener">' +
                    '<img class="zk-song-card-art" src="' + art + '" alt="" onerror="this.onerror=null;this.src=\'' + fallbackArt + '\'">' +
                    '<span class="zk-song-card-copy">' +
                    '<span class="zk-song-card-eyebrow">Our song</span>' +
                    '<b class="zk-song-card-title" id="zk-song-card-title" dir="auto">' + title.replace(/[<&]/g, c => ({ '<': '&lt;', '&': '&amp;' }[c])) + '</b>' +
                    '<small class="zk-song-card-artist" id="zk-song-card-artist" dir="auto">' + artist.replace(/[<&]/g, c => ({ '<': '&lt;', '&': '&amp;' }[c])) + '</small>' +
                    '</span>' +
                    '<span class="zk-song-card-go"><i class="ri-spotify-fill"></i>Open</span>' +
                    '</a>';
                if (!t || !a) songCardLookup(href);
                return html;
            }

            /* one quiet lookup, and only to fill in what the room does not know */
            function songCardLookup(href) {
                try {
                    if (!/spotify\.com/i.test(href)) return;
                    fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(href))
                        .then(r => r.ok ? r.json() : null)
                        .then(d => {
                            if (!d) return;
                            const titleEl = document.getElementById('zk-song-card-title');
                            const artistEl = document.getElementById('zk-song-card-artist');
                            const artEl = document.querySelector('.zk-song-card-art');
                            if (titleEl && d.title) titleEl.textContent = String(d.title);
                            if (artistEl && d.author_name) artistEl.textContent = String(d.author_name);
                            if (artEl && d.thumbnail_url) artEl.src = String(d.thumbnail_url);
                        })
                        .catch(() => { });
                } catch (e) { }
            }

            async function renderSmartPlayer(url, lytics) {
                const spr = document.getElementById('spotify-container');
                const vpl = document.getElementById('vinyl-player');
                const lyBox = document.getElementById('lyrics-display');

                if (!spr || !vpl || !url || url === 'undefined' || url === 'null' || url === '') {
                    if (spr) spr.classList.add('hidden');
                    if (vpl) vpl.classList.add('hidden');
                    if (window.zkSyncIpod) window.zkSyncIpod();
                    return;
                }

                if (url.includes('spotify.link')) {
                    spr.classList.remove('hidden'); vpl.classList.add('hidden');
                    spr.innerHTML = `<div class="bg-black/60 backdrop-blur-sm md:backdrop-blur-md text-white p-6 rounded-2xl text-center text-sm font-medium border border-white/20">
                        <i class="ri-error-warning-line text-2xl mb-2 block text-pink-400"></i>
                        Shortened links are not supported.<br>
                        <span class="text-[10px] opacity-70">Please use 'Share > Copy Song Link' in the Spotify app.</span>
                    </div>`;
                    if (window.zkSyncIpod) window.zkSyncIpod();
                    return;
                }

                const isSpotify = url.includes('spotify.com') && (url.includes('/track/') || url.includes('/playlist/') || url.includes('/album/') || url.includes('/artist/') || url.includes('/embed/'));

                if (isSpotify) {
                    // A real Spotify id is 22 characters. A half-copied link, or the
                    // placeholder a new room is seeded with, is not - and Spotify
                    // answers those inside the card with "Page not available" and a
                    // Home button, which reads as the site being broken. Nothing to
                    // play is the honest answer, so the card stays quiet.
                    const spotId = (url.split('?')[0].match(/\/(track|playlist|album|artist)\/([A-Za-z0-9]+)/) || [])[2];
                    if (!spotId || spotId.length !== 22) {
                        spr.classList.add('hidden');
                        vpl.classList.add('hidden');
                        if (window.zkSyncIpod) window.zkSyncIpod();
                        return;
                    }
                    /* The card can drive a Spotify song through Spotify's own
                       embed API, so the song gets the same player as a file:
                       play, pause, seek and the real position, with the frame
                       kept out of sight underneath. */
                    if (vaultState.spotifyStyle === 'spot-nowplaying' && zkSpotifyUri(url)) {
                        spr.classList.add('hidden');
                        vpl.classList.add('hidden');
                        zkSpotify.active = true;
                        zkSpotifyMount(zkSpotifyUri(url));
                        if (window.zkSyncIpod) window.zkSyncIpod();
                        return;
                    }
                    zkSpotify.active = false;
                    spr.classList.remove('hidden'); vpl.classList.add('hidden');
                    let embedUrl = url.split('?')[0].split('&')[0].replace(/open\.spotify\.com\/intl-[a-z]+\//i, 'open.spotify.com/');
                    if (embedUrl.includes('spotify.com') && !embedUrl.includes('/embed/')) {
                        if (embedUrl.includes('/track/')) embedUrl = embedUrl.replace('/track/', '/embed/track/');
                        else if (embedUrl.includes('/playlist/')) embedUrl = embedUrl.replace('/playlist/', '/embed/playlist/');
                        else if (embedUrl.includes('/album/')) embedUrl = embedUrl.replace('/album/', '/embed/album/');
                        else if (embedUrl.includes('/artist/')) embedUrl = embedUrl.replace('/artist/', '/embed/artist/');
                    }
                    /* A track player is 152 tall. A playlist, album or artist page needs
                       352, or Spotify clips its own list inside the frame. The
                       player takes the card's width either way. */
                    const embedHeight = /\/(playlist|album|artist)\//.test(embedUrl) ? 352 : 152;

                    /* On a phone, Spotify's own player is the fragment: under a
                       phone's pixel ratio it lays itself out about a fifth
                       narrower than the frame it is given and clips its own
                       controls - the Preview pill lands on the artwork, inside
                       a wide white card with a large empty area under it.
                       Measured, not guessed: the same frame at dpr 1 is
                       perfect, at dpr 2 it is that fragment, and a phone is 2
                       or 3. So the phone gets a card of our own, and the embed
                       keeps the screens where it renders properly. If the
                       embed does not arrive within four seconds there, the
                       same card takes its place - the card looks deliberate
                       whether or not the embed loads. */
                    /* He reported the song had stopped working on his phone: the
                       card of our own replaced the player, and the player was
                       what he was using. The embed is back on every screen until
                       the card can carry a player too. */
                    const phoneWidth = false;
                    const cardFor = (u) => songCardHtml(u, url);
                    const host = document.getElementById('smart-player-container');
                    if (phoneWidth) {
                        if (host) host.style.minHeight = '0';
                        spr.innerHTML = cardFor(embedUrl);
                        if (lyBox) lyBox.classList.add('hidden');
                        return;
                    }
                    if (host) host.style.minHeight = '';
                    spr.innerHTML = `<div class="zk-song-frame"><iframe style="border-radius:12px;width:100%;max-width:100%;display:block" src="${embedUrl}?utm_source=generator&theme=0" width="100%" height="${embedHeight}" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe></div>`;
                    if (lyBox) lyBox.classList.add('hidden');
                    /* No timer here on purpose: an iframe that is still
                       arriving must not be swapped for a card that says less,
                       and the frame is lazy, so "not loaded yet" is normal.
                       The phone never takes this path at all. */
                    if (window.zkSyncIpod) window.zkSyncIpod();
                } else {
                    zkSpotify.active = false;
                    spr.classList.add('hidden'); vpl.classList.remove('hidden');
                    const vTitle = document.getElementById('v-title');
                    const vArtist = document.getElementById('v-artist');
                    if (vTitle) vTitle.innerText = vaultState.title || "Memory Song";
                    if (vArtist) vArtist.innerText = vaultState.artist || "Our Track";

                    const vArt = document.getElementById('v-art');
                    if (vArt) {
                        const fallbackArt = "plant/7-full.webp";
                        vArt.src = vaultState.art || fallbackArt;
                        vArt.onerror = () => { vArt.src = fallbackArt; vArt.onerror = null; };
                    }

                    const isAudioFile = url.match(/\.(mp3|wav|ogg|m4a|aac)$/i) || url.includes('stream') || url.includes('audio');
                    if (vAudio.src !== url && (isAudioFile || !url.includes('http'))) {
                        vAudio.pause(); vAudio = new Audio(url);
                        isPlayerPlaying = false;
                        updateVinylUI();
                    }

                    if (lyBox) {
                        if (lytics && lytics.trim() !== "") {
                            lyBox.classList.remove('hidden');
                            const lyP = lyBox.querySelector('p');
                            if (lyP) lyP.innerText = lytics;
                        } else { lyBox.classList.add('hidden'); }
                    }
                    if (window.zkSyncIpod) window.zkSyncIpod();
                }
            }
            window.renderSmartPlayer = renderSmartPlayer;

            function updateVinylUI() {
                const box = document.getElementById('vinyl-box');
                const icon = document.getElementById('v-play-icon');
                if (box && icon) {
                    if (isPlayerPlaying) {
                        box.classList.add('spinning');
                        icon.className = 'ri-pause-fill text-2xl';
                    } else {
                        box.classList.remove('spinning');
                        icon.className = 'ri-play-fill text-2xl';
                    }
                }
                if (window.zkIpodPaint) window.zkIpodPaint();
            }

            const vPlayBtn = document.getElementById('v-play-btn');
            if (vPlayBtn) {
                vPlayBtn.onclick = () => {
                    if (isPlayerPlaying) {
                        vAudio.pause();
                    } else {
                        const p = vAudio.play();
                        if (p) p.catch(() => alert("Click again to play!"));
                    }
                    isPlayerPlaying = !isPlayerPlaying;
                    updateVinylUI();
                };
            }

            vAudio.onended = () => {
                isPlayerPlaying = false;
                updateVinylUI();
            };

            /* A link is enough to name the song. The couple pastes a YouTube or
               Spotify address and presses "Save & fetch music"; before this,
               nothing was fetched at all unless they also typed the title and
               the artist by hand, and the button looked broken. oEmbed answers
               with both, and the service is public and needs no key. */
            /* ---- phone player theme ---------------------------------------
               One card, two shapes. Standing up it is the tall now-playing
               card; tapped, the same card turns on its side and the artwork
               moves left. Everything on it drives the room's own audio, so no
               control here is decoration:
                 - the bar is vAudio.currentTime / duration, and dragging it
                   seeks;
                 - the volume bar is vAudio.volume, and dragging it sets it;
                 - the small round button is vAudio.loop;
                 - the two arrows move fifteen seconds each way, because a room
                   holds one song: there is no next track to change to, and a
                   button that pretends otherwise would be a lie.
               The card is a real toggle: tap or click anywhere that is not a
               control, or press Enter/Space while it has focus. The little
               grey bar at the bottom of the open card puts it back. */
            var zkIpodBoundAudio = null;
            function zkIpodFmt(sec) {
                if (!isFinite(sec) || sec < 0) sec = 0;
                var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
                return m + ':' + (s < 10 ? '0' : '') + s;
            }
            /* What Spotify itself says the song is. A page may read exactly one
               part of Spotify without a key - its public oEmbed - and that
               answers with the song's own name and its own cover. So a room
               whose fields were never filled still shows the real song on the
               card instead of a plant and a placeholder. It never blocks the
               card: until it answers, and if it never answers, the card draws
               what the room knows. */
            var zkSpotifyInfo = { uri: '', title: '', art: '', asked: '' };
            function zkSpotifyInfoFor(link) {
                var uri = zkSpotifyUri(link);
                return (uri && zkSpotifyInfo.uri === uri) ? zkSpotifyInfo : null;
            }
            function zkSpotifyLookup(link) {
                var href = String(link || '').trim();
                var uri = zkSpotifyUri(href);
                if (!uri || zkSpotifyInfo.asked === uri) return;
                zkSpotifyInfo.asked = uri;
                try {
                    fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(href))
                        .then(function (r) { return r.ok ? r.json() : null; })
                        .then(function (d) {
                            if (!d) return;
                            zkSpotifyInfo.uri = uri;
                            zkSpotifyInfo.title = String(d.title || '');
                            zkSpotifyInfo.art = String(d.thumbnail_url || '');
                            zkIpodPaint();
                        })
                        .catch(function () { });
                } catch (e) { }
            }

            function zkIpodPaint() {
                var card = document.getElementById('zk-ipod');
                if (!card) return;
                var link = String(vaultState.a || '').trim();
                var tRoom = String(vaultState.title || '').trim();
                var aRoom = String(vaultState.artist || '').trim();
                var artRoom = String(vaultState.art || '').trim();
                if (link && (!tRoom || !artRoom)) zkSpotifyLookup(link);
                var info = zkSpotifyInfoFor(link);
                var title = document.getElementById('zk-ipod-title');
                var artist = document.getElementById('zk-ipod-artist');
                /* The card names the song that is playing. When Spotify answers,
                   its name is the song's, even if the room still carries the
                   name of a link it used to hold; when it does not answer, the
                   room's own name is what the card has. */
                if (title) title.textContent = (info && info.title) ? info.title : ((tRoom && tRoom !== 'Memory Song') ? tRoom : 'Memory Song');
                if (artist) {
                    var by = (aRoom && aRoom !== 'Artist Name' && aRoom !== 'Our Track') ? aRoom : '';
                    artist.textContent = by;
                    artist.style.display = by ? '' : 'none';
                }
                var art = document.getElementById('zk-ipod-art');
                if (art) {
                    var want = artRoom || (info && info.art) || 'plant/7-full.webp';
                    if (art.getAttribute('src') !== want) {
                        art.onerror = function () { this.onerror = null; this.src = 'plant/7-full.webp'; };
                        art.src = want;
                    }
                }
                var playing = zkSpotify.active ? !zkSpotify.paused : isPlayerPlaying;
                var icon = document.getElementById('zk-ipod-play-icon');
                if (icon) icon.className = playing ? 'ri-pause-fill' : 'ri-play-fill';
                var playBtn = document.getElementById('zk-ipod-play');
                if (playBtn) playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
                var sp = !!zkSpotify.active;
                var dur = sp ? zkSpotify.dur : ((vAudio && isFinite(vAudio.duration)) ? vAudio.duration : 0);
                var pos = sp ? zkSpotify.pos : ((vAudio && isFinite(vAudio.currentTime)) ? vAudio.currentTime : 0);
                var pct = dur > 0 ? Math.min(100, (pos / dur) * 100) : 0;
                var fill = document.getElementById('zk-ipod-fill');
                if (fill) fill.style.width = pct + '%';
                var elapsed = document.getElementById('zk-ipod-elapsed');
                if (elapsed) elapsed.textContent = zkIpodFmt(pos);
                var left = document.getElementById('zk-ipod-left');
                if (left) left.textContent = '-' + zkIpodFmt(dur > 0 ? dur - pos : 0);
                var seek = document.getElementById('zk-ipod-seek');
                if (seek) seek.setAttribute('aria-valuenow', String(Math.round(pct)));
                var vol = (vAudio && !vAudio.muted) ? vAudio.volume : 0;
                var vpct = Math.round(vol * 100);
                ['zk-ipod-vol-fill', 'zk-ipod-vol2-fill'].forEach(function (id) {
                    var f = document.getElementById(id); if (f) f.style.width = vpct + '%';
                });
                ['zk-ipod-vol', 'zk-ipod-vol2'].forEach(function (id) {
                    var s = document.getElementById(id); if (s) s.setAttribute('aria-valuenow', String(vpct));
                });
                ['zk-ipod-repeat', 'zk-ipod-repeat2'].forEach(function (id) {
                    var b = document.getElementById(id); if (b) b.setAttribute('aria-pressed', vAudio && vAudio.loop ? 'true' : 'false');
                });
            }
            window.zkIpodPaint = zkIpodPaint;

            function zkIpodBind() {
                if (!vAudio) return;
                if (zkIpodBoundAudio === vAudio) { zkIpodPaint(); return; }
                zkIpodBoundAudio = vAudio;
                ['timeupdate', 'loadedmetadata', 'durationchange', 'play', 'pause', 'volumechange', 'ended'].forEach(function (ev) {
                    vAudio.addEventListener(ev, zkIpodPaint);
                });
                zkIpodPaint();
            }

            /* Which element is the player right now decides whether the card can
               stand in: the vinyl is the room playing its own file, and that is
               the only case where every control on the card is real. */
            function zkSyncIpod() {
                var host = document.getElementById('smart-player-container');
                var card = document.getElementById('zk-ipod');
                if (!host || !card) return;
                var on = (vaultState.spotifyStyle === 'spot-nowplaying');
                host.classList.toggle('zk-ipod-on', on);
                var vinyl = document.getElementById('vinyl-player');
                var ownAudio = !!(vinyl && !vinyl.classList.contains('hidden'));
                var live = on && (ownAudio || !!zkSpotify.active);
                card.classList.toggle('zk-ipod-sp', !!zkSpotify.active);
                host.classList.toggle('zk-ipod-live', live);
                card.setAttribute('aria-hidden', live ? 'false' : 'true');
                if (live) { zkIpodBind(); zkIpodPaint(); }
            }
            window.zkSyncIpod = zkSyncIpod;

            /* ---- Spotify, driven by the card ------------------------------
               A Spotify link used to leave the player entirely to Spotify's own
               frame, so the card could not stand in for it. Spotify's embed API
               gives us the three things that matter - play/pause, seek and the
               real position - so a Spotify song now gets the same card, with
               the controls that exist for it. What does not exist there is
               volume and loop, so the card does not draw them: no dead buttons.
               The frame itself stays in the page, one pixel and out of reach, so
               the audio keeps playing while the card carries the controls. */
            var zkSpotify = { api: null, ctrl: null, uri: '', pos: 0, dur: 0, paused: true, active: false, pending: '' };

            function zkSpotifyApiReady(api) {
                zkSpotify.api = api;
                if (zkSpotify.pending) { var u = zkSpotify.pending; zkSpotify.pending = ''; zkSpotifyMount(u); }
            }
            window.zkSpotifyApiReady = zkSpotifyApiReady;
            /* the API may already have arrived before this block ran */
            if (window.__zkSpotifyApi) zkSpotifyApiReady(window.__zkSpotifyApi);

            function zkSpotifyUri(url) {
                var m = String(url || '').split('?')[0].match(/\/(track|playlist|album|artist)\/([A-Za-z0-9]+)/);
                return m ? 'spotify:' + m[1] + ':' + m[2] : '';
            }

            function zkSpotifyMount(uri) {
                if (!uri) return;
                if (!zkSpotify.api) { zkSpotify.pending = uri; return; }
                if (zkSpotify.ctrl) {
                    if (zkSpotify.uri !== uri) { try { zkSpotify.ctrl.loadUri(uri); } catch (e) { } zkSpotify.uri = uri; }
                    return;
                }
                /* Spotify replaces the element it is given with its frame, so
                   the element it is given is a slot inside a holder that stays
                   put: the holder is what keeps the frame out of sight. */
                var host = document.getElementById('zk-sp-slot');
                if (!host) return;
                zkSpotify.uri = uri;
                zkSpotify.api.createController(host, { uri: uri, width: '100%', height: '80' }, function (controller) {
                    zkSpotify.ctrl = controller;
                    controller.addListener('playback_update', function (e) {
                        var d = (e && e.data) ? e.data : {};
                        zkSpotify.pos = (d.position || 0) / 1000;
                        zkSpotify.dur = (d.duration || 0) / 1000;
                        zkSpotify.paused = (d.isPaused !== false);
                        if (zkSpotify.active) { isPlayerPlaying = !zkSpotify.paused; updateVinylUI(); }
                        zkIpodPaint();
                    });
                });
            }

            function zkSpotifyPause() {
                try { if (zkSpotify.ctrl) zkSpotify.ctrl.pause(); } catch (e) { }
                zkSpotify.paused = true;
            }

            function zkSpotifySeek(sec) {
                if (!zkSpotify.ctrl) return;
                var d = zkSpotify.dur > 0 ? zkSpotify.dur : 0;
                var t = Math.max(0, Math.min(d > 0 ? d : sec, sec));
                try { zkSpotify.ctrl.seek(t); } catch (e) { }
            }

            function zkSpotifyToggle() {
                if (!zkSpotify.ctrl) return;
                try { zkSpotify.ctrl.togglePlay(); } catch (e) { }
            }

            /* Picking a style shows it at once. The setting used to take effect
               only when the whole tab was saved, so a couple tapping through the
               five styles watched nothing move - which reads as broken rather
               than as "not saved yet". Nothing is written here: the room keeps
               the choice when the tab is saved, exactly as before. */
            function zkApplyMusicStyle(style) {
                var s = String(style || '') || 'spot-style-1';
                var mSec = document.getElementById('smart-player-container');
                if (!mSec) return;
                vaultState.spotifyStyle = s;
                mSec.className = 'w-full relative z-10 p-6 shadow-xl overflow-hidden min-h-[160px] ' + s;
                if (s !== 'spot-nowplaying') zkSpotifyPause();
                if (typeof renderSmartPlayer === 'function') renderSmartPlayer(vaultState.a, vaultState.lyrics);
                else if (window.zkSyncIpod) window.zkSyncIpod();
            }
            window.zkApplyMusicStyle = zkApplyMusicStyle;
            (function zkMusicStyleLive() {
                var sel = document.getElementById('spotify-widget-style');
                if (!sel) return;
                sel.addEventListener('change', function () { zkApplyMusicStyle(sel.value); });
            })();

            (function zkIpodWire() {
                var card = document.getElementById('zk-ipod');
                if (!card) return;
                var fromControl = function (t) { return !!(t && t.closest && t.closest('.zk-ipod-ctl')); };
                var setOpen = function (open) {
                    card.classList.toggle('is-open', !!open);
                    card.setAttribute('aria-expanded', open ? 'true' : 'false');
                    card.setAttribute('aria-label', open ? 'Our song player, on its side. Tap to put it back' : 'Our song player. Tap to open');
                };
                card.addEventListener('click', function (e) {
                    if (fromControl(e.target)) return;
                    setOpen(!card.classList.contains('is-open'));
                });
                card.addEventListener('keydown', function (e) {
                    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
                    if (fromControl(e.target)) return;
                    e.preventDefault();
                    setOpen(!card.classList.contains('is-open'));
                });
                var play = document.getElementById('zk-ipod-play');
                if (play) play.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (zkSpotify.active) { zkSpotifyToggle(); zkIpodPaint(); return; }
                    if (isPlayerPlaying) { vAudio.pause(); }
                    else { var p = vAudio.play(); if (p && p.catch) p.catch(function () { }); }
                    isPlayerPlaying = !isPlayerPlaying;
                    updateVinylUI();
                    zkIpodPaint();
                });
                var back = document.getElementById('zk-ipod-back');
                if (back) back.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (zkSpotify.active) { zkSpotifySeek(Math.max(0, zkSpotify.pos - 15)); return; }
                    vAudio.currentTime = Math.max(0, (vAudio.currentTime || 0) - 15);
                    zkIpodPaint();
                });
                var fwd = document.getElementById('zk-ipod-fwd');
                if (fwd) fwd.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (zkSpotify.active) { zkSpotifySeek(zkSpotify.pos + 15); return; }
                    var d = isFinite(vAudio.duration) ? vAudio.duration : 0;
                    vAudio.currentTime = Math.min(d > 0 ? d : 1e9, (vAudio.currentTime || 0) + 15);
                    zkIpodPaint();
                });
                ['zk-ipod-repeat', 'zk-ipod-repeat2'].forEach(function (id) {
                    var b = document.getElementById(id);
                    if (!b) return;
                    b.addEventListener('click', function (e) {
                        e.stopPropagation();
                        if (zkSpotify.active) return;
                        vAudio.loop = !vAudio.loop;
                        zkIpodPaint();
                    });
                });
                var grab = document.getElementById('zk-ipod-grab');
                if (grab) grab.addEventListener('click', function (e) { e.stopPropagation(); setOpen(false); });

                /* one drag handler for both bars: the song's position and the
                   volume. touch-action:none on the track keeps a phone from
                   scrolling the room while a thumb drags it. */
                function bindBar(trackId, apply) {
                    var t = document.getElementById(trackId);
                    if (!t) return;
                    var at = function (clientX) {
                        var r = t.getBoundingClientRect();
                        var ratio = Math.min(1, Math.max(0, (clientX - r.left) / (r.width || 1)));
                        apply(ratio);
                    };
                    t.addEventListener('pointerdown', function (e) {
                        e.stopPropagation(); e.preventDefault();
                        try { t.setPointerCapture(e.pointerId); } catch (err) { }
                        at(e.clientX);
                        var move = function (ev) { at(ev.clientX); };
                        var up = function () {
                            t.removeEventListener('pointermove', move);
                            t.removeEventListener('pointerup', up);
                            t.removeEventListener('pointercancel', up);
                        };
                        t.addEventListener('pointermove', move);
                        t.addEventListener('pointerup', up);
                        t.addEventListener('pointercancel', up);
                    });
                    t.addEventListener('click', function (e) { e.stopPropagation(); });
                }
                bindBar('zk-ipod-seek', function (r) {
                    if (zkSpotify.active) { if (zkSpotify.dur > 0) zkSpotifySeek(r * zkSpotify.dur); return; }
                    var d = isFinite(vAudio.duration) ? vAudio.duration : 0;
                    if (d > 0) { vAudio.currentTime = r * d; zkIpodPaint(); }
                });
                var setVol = function (r) {
                    if (zkSpotify.active) return;
                    vAudio.muted = false;
                    vAudio.volume = Math.min(1, Math.max(0, r));
                    zkIpodPaint();
                };
                bindBar('zk-ipod-vol', setVol);
                bindBar('zk-ipod-vol2', setVol);
            })();

            async function resolveSongFromLink(link) {
                const url = String(link || '').trim();
                if (!url) return null;
                const endpoints = [];
                if (/youtu\.?be|youtube\.com/i.test(url)) endpoints.push('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url));
                if (/spotify\.com/i.test(url)) endpoints.push('https://open.spotify.com/oembed?url=' + encodeURIComponent(url));
                for (const endpoint of endpoints) {
                    try {
                        const res = await fetch(endpoint);
                        if (!res.ok) continue;
                        const data = await res.json();
                        const title = String(data.title || '').trim();
                        const artist = String(data.author_name || '').trim();
                        if (title) return { title: title, artist: artist };
                    } catch (e) { /* try the next service, then give up quietly */ }
                }
                return null;
            }

            async function fetchSmartDetails() {
                const titleEl = document.getElementById('vaultState-at');
                const artistEl = document.getElementById('vaultState-aa');
                const linkEl = document.getElementById('vaultState-a');
                let t = titleEl?.value?.trim() || "";
                let a = artistEl?.value?.trim() || "";
                const placeholderTitle = !t || t === "Memory Song";
                const placeholderArtist = !a || a === "Artist";
                /* the link names the song: fill what the couple left blank, and
                   show it in the fields so they can see what was read */
                if (placeholderTitle || placeholderArtist) {
                    const found = await resolveSongFromLink(linkEl ? linkEl.value : '');
                    if (found) {
                        if (placeholderTitle && found.title) { t = found.title; if (titleEl) titleEl.value = t; }
                        if (placeholderArtist && found.artist) { a = found.artist; if (artistEl) artistEl.value = a; }
                    }
                }
                if (!t || !a || t === "Memory Song" || a === "Artist") return;
                try {
                    const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(a)}/${encodeURIComponent(t)}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.lyrics) {
                            vaultState.lyrics = data.lyrics;
                            const lyIn = document.getElementById('music-lyrics-input');
                            if (lyIn) lyIn.value = data.lyrics;
                        }
                    }
                } catch (e) { console.warn("Lyrics fetch service unreachable."); }

                try {
                    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(a + ' ' + t)}&entity=song&limit=1`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.results && data.results[0] && data.results[0].artworkUrl100) {
                            vaultState.art = data.results[0].artworkUrl100.replace('100x100', '400x400');
                        }
                    }
                } catch (e) { /* silent */ }
            }
            window.fetchSmartDetails = fetchSmartDetails;

            // BUILD RENDERING CORE (Fixed Sync Logic)
            let _journeyRendered = false;
            let _buildUITimer = null;
            const _bgAttach = () => window.ZEKRA_IS_MOBILE ? 'scroll' : 'fixed';

            /* The room's title is the two names with his plant between them. That
               only happens when the title is written as "A & B": the ampersand is
               what the plant is placed in front of, and what the plant replaces.
               A vault made by an invite carries its own name string - "Omar Hassan
               and Sara Adel" - so the invite's room printed that sentence instead
               of the title the couple sees when they sign in. One normaliser, both
               paths. */
            window.zkCoupleTitle = function (raw) {
                var t = String(raw == null ? '' : raw).trim();
                if (!t) return '';
                /* the room title is painted early, so this must not depend on a
                   later script block having run yet */
                var one = function (v) { return (typeof window.zkShownName === 'function') ? window.zkShownName(v) : v; };
                if (t.indexOf('&') !== -1) {
                    const sides = t.split(/\s*&\s*/).filter(Boolean);
                    if (sides.length === 2) return one(sides[0]) + ' & ' + one(sides[1]);
                    return t.replace(/\s*&\s*/g, ' & ');
                }
                var m = t.match(/^(.*?)\s+and\s+(.*)$/i);
                if (!m) m = t.match(/^(.*?)\s+و\s+(.*)$/);
                if (!m) return t;
                var a = m[1].trim(), b = m[2].trim();
                if (!a || !b) return t;
                /* one person cannot stand on both sides, but a vault built before
                   the invitation refused that carries the same name twice: show
                   the name once rather than the same name on both sides of the
                   plant */
                if (a.toLowerCase() === b.toLowerCase()) return one(a);
                return one(a) + ' & ' + one(b);
            };
            function _buildUICore() {
                try {
                    const uiN = document.getElementById('ui-n');
                    if (uiN) {
                        const sessionID = (SanctuaryEngine.getCurrentUser() && SanctuaryEngine.getCurrentUser().id) || 'Vault';
                        /* the room's name has to survive a cold open with no
                           connection: whatever name the room last resolved for
                           this vault is kept beside the rest of the local state,
                           so the header never greets a couple as strangers. */
                        const zkNameKey = 'zk_room_name:' + String(sessionID || 'Vault');
                        let displayName = vaultState.n;
                        const isPlaceholderTitle = !displayName || /^(Parent\s*A\s*&\s*Parent\s*B|Partner\s*A\s*&\s*Partner\s*B|Vault)$/i.test(String(displayName).trim());
                        if (isPlaceholderTitle) {
                            const extracted = (typeof SanctuaryEngine.extractPartnerNames === 'function' && window.__latestVaultMeta)
                                ? SanctuaryEngine.extractPartnerNames(window.__latestVaultMeta, sessionID)
                                : null;
                            if (extracted && extracted.p1 && extracted.p2 && !(extracted.p1 === 'حبيبي' && extracted.p2 === 'توأم الروح')) {
                                displayName = `${extracted.p1} & ${extracted.p2}`;
                            } else if (vaultState.parentA_name && vaultState.parentB_name && !/parent|partner/i.test(vaultState.parentA_name + vaultState.parentB_name)) {
                                displayName = `${vaultState.parentA_name} & ${vaultState.parentB_name}`;
                            } else {
                                /* a vault id is not a title. It used to be printed here at
                   68px when no name could be resolved. Before falling back to a
                   generic name, use the name the vault itself carries: an invite
                   writes the couple's two names into u and into data.n, and a
                   room that ignores them greets two real people as strangers. */
                const vaultOwnName = String((window.__latestVaultMeta && (window.__latestVaultMeta.u || (window.__latestVaultMeta.data && window.__latestVaultMeta.data.n))) || vaultState.u || '').trim();
                if (vaultOwnName && !/^v?[A-Za-z0-9]{20,}$/.test(vaultOwnName)) {
                    displayName = vaultOwnName;
                } else {
                    /* nothing came with this open - offline, or the record has
                       not arrived yet. The last name this room resolved is
                       already on the phone, so use it before a generic one. */
                    let keptName = '';
                    try { keptName = localStorage.getItem(zkNameKey) || ''; } catch (e) { }
                    if (keptName && !/^v?[A-Za-z0-9]{20,}$/.test(String(keptName).trim())) {
                        displayName = keptName;
                    } else {
                        displayName = 'Our Sanctuary 🌸';
                    }
                }
                            }
                        }
                        /* and never let an id through, whatever path produced it */
                if (/^v?[A-Za-z0-9]{20,}$/.test(String(displayName).trim())) displayName = 'Our Sanctuary 🌸';
                /* The generic name is the last resort, not the first. Every path
                   through this render ends here, so if the page already knows the
                   couple's two names the title is their names - never the generic
                   one - and that holds whichever arrives first, the paint or the
                   vault record. */
                if (displayName === 'Our Sanctuary 🌸') {
                    try {
                        const pn = window.__zkPartnerNames || (typeof resolveSmartPartnerNames === 'function' ? resolveSmartPartnerNames(window.__latestVaultMeta) : null);
                        if (pn && pn.a && pn.b && pn.a !== 'My Love' && pn.b !== 'Beloved') {
                            displayName = pn.a + ' & ' + pn.b;
                        }
                    } catch (e) { }
                }
                /* While the vault document is still on its way, the header says
                   nothing. It used to say the generic name, which is the one string
                   nobody asked to read: the couple's own names arrive a moment later
                   and replace it, and until then the room shows the names it has.
                   A blank line keeps the header's height exactly as it was. */
                /* A cold open used to print nothing here while the vault
                   document was still on its way, so a customer's first paint
                   was an empty line where their names go. The room already
                   keeps the last name it resolved for this vault; show that
                   until the real one arrives and swap it in. */
                let _keptName = '';
                try { _keptName = localStorage.getItem(zkNameKey) || ''; } catch (e) { }
                /* Only when the name actually changed. This line ran on every
                   redraw, and setting innerText throws the heading's children
                   away and puts a plain string back - so the rose and the two
                   split names were rebuilt on every snapshot, which on a phone
                   reads as the name flashing, and left it blank for a moment
                   in between. */
                const _nameText = (displayName === 'Our Sanctuary 🌸')
                    ? (window.zkCoupleTitle(_keptName) || _keptName || '\u00A0')
                    : (window.zkCoupleTitle(displayName) || displayName);
                /* the ampersand and the spaces around it are the room's
                   decoration, not the name: the heading reads "Adam &Nour"
                   once the rose is in it, and comparing that to "Adam & Nour"
                   rewrote it on every pass - the wipe this guard exists to
                   stop */
                const _nameNow = String(uiN.innerText || '').replace(/[\s&]+/g, '');
                const _nameWant = String(_nameText || '').replace(/[\s&]+/g, '');
                if (_nameNow !== _nameWant) uiN.innerText = _nameText;
                /* keep the name for the next cold open, whatever produced it */
                try {
                    const shownName = String(displayName || '').trim();
                    if (shownName && shownName !== 'Our Sanctuary 🌸' && !/^v?[A-Za-z0-9]{20,}$/.test(shownName)) {
                        localStorage.setItem(zkNameKey, shownName);
                    }
                } catch (e) { }
                        /* The name font the couple picked is a device choice as
                           much as a room one: the record they load from can be
                           older than the pick (a write still in flight, or a
                           stand-in that does not keep it), and the names then
                           came back in Cairo and the control looked dead. The
                           device's own saved choice wins here, and the room is
                           told about it on the next save. */
                        try {
                            var _lf = window.__zkNameFontFromDevice || '';
                            if (_lf && _lf !== "'Nunito'" && _lf !== '"Nunito"') {
                                vaultState.userNameFont = _lf;
                                vaultState.userNameFontCustom = true;
                            }
                        } catch (e) { }
                        uiN.style.fontFamily = vaultState.userNameFont || "'Nunito'";
                        if (window.zkPaintNameFont) window.zkPaintNameFont();
                        if (typeof window.applySmartPartnerNames === 'function') {
                            window.applySmartPartnerNames(window.__latestVaultMeta || { data: vaultState });
                        }
                    }

                    const uiMsg = document.querySelector('header p');
                    if (uiMsg) {
                        /* the same text, written again, is a new text node: the
                           line blinked on every redraw, and a half-typed story
                           was cut back to the saved one under the fingers */
                        /* compared against the source, not against the page:
                           the room's language pass rewrites the line in Arabic,
                           so comparing the page to the saved English text said
                           "different" every time and the line was rewritten
                           again on every pass */
                        const _storyHtml = vaultState.w || "Our Story";
                        if (window.__zkStorySrc !== _storyHtml) {
                            window.__zkStorySrc = _storyHtml;
                            uiMsg.innerHTML = _storyHtml;
                        }
                        /* The face the couple picked for the message, not a
                           fixed one. This pass runs on every redraw, so a fixed
                           face here put the pick back to the default the moment
                           anything repainted - a cloud snapshot, a language
                           pass, the clock. The default stays Poppins, which is
                           what the room has always shown. */
                        const msgPick = window.zkFontChoice ? window.zkFontChoice('bigFont', vaultState.bigFont) : vaultState.bigFont;
                        const msgPicked = msgPick && (vaultState.bigFontCustom || msgPick !== "'Nunito'");
                        uiMsg.style.fontFamily = msgPicked ? msgPick : "'Poppins', sans-serif";
                    }

                    const uiCat = document.getElementById('ui-cat');
                    const defaultFloat = "plant/7-full.webp";
                    if (uiCat) {
                        const floatUrl = (vaultState.float && vaultState.float.trim() !== "") ? vaultState.float.trim() : defaultFloat;
                        uiCat.src = floatUrl;
                        uiCat.onerror = () => { uiCat.src = defaultFloat; uiCat.onerror = null; };
                    }

                    // Update Chat/Profile Avatars dynamically
                    SanctuaryEngine.getPartnerData().then(pair => {
                        const activeSide = String(window.currentSide || currentSide || (SanctuaryEngine.getCurrentUser()?.side) || 'A').toUpperCase();
                        const meIdent = (activeSide === 'A' || currentUser === 'yossif') ? 'y' : 'm';
                        const soIdent = meIdent === 'y' ? 'm' : 'y';

                        const msgName = document.getElementById('msg-name');
                        if (msgName) msgName.innerText = pair.partner;

                        const mpIdent = document.getElementById('my-pre');
                        const spIdent = document.getElementById('so-pre');
                        const maIdent = document.getElementById('msg-avatar');
                        const defaultAvatar = "assets/athar-avatar-maroon.svg";
                        
                        if (mpIdent) {
                            mpIdent.src = vaultState[meIdent + '_img'] || defaultAvatar;
                            mpIdent.onerror = () => { mpIdent.src = defaultAvatar; mpIdent.onerror = null; };
                        }
                        if (spIdent) {
                            spIdent.src = vaultState[soIdent + '_img'] || defaultAvatar;
                            spIdent.onerror = () => { spIdent.src = defaultAvatar; spIdent.onerror = null; };
                        }
                        if (maIdent) {
                            maIdent.src = vaultState[soIdent + '_img'] || defaultAvatar;
                            maIdent.onerror = () => { maIdent.src = defaultAvatar; maIdent.onerror = null; };
                        }
                    });

                    const uiDm = document.getElementById('ui-dm');
                    if (uiDm) {
                        if (!vaultState.dm || vaultState.dm.trim() === "") {
                            uiDm.innerHTML = '<span class="animated-placeholder">Write your daily message... ✍️</span>';
                        } else {
                            uiDm.innerText = vaultState.dm;
                        }
                    }

                    const uiBigMsg = document.getElementById('ui-msg');
                    if (uiBigMsg) {
                        uiBigMsg.setAttribute('aria-label', 'Sanctuary Main Message');
                        if (typeof window.renderDualStory === 'function') {
                            window.renderDualStory();
                        } else {
                            const content = vaultState.longMessage || vaultState.dm_large || "";
                            if (content.trim() === "") {
                                uiBigMsg.innerHTML = '<div class="animated-placeholder opacity-60 text-2xl py-10 cursor-pointer" onclick="openAdminSheet()">Write your first big message here... ❤️</div>';
                            } else {
                                uiBigMsg.innerHTML = window.parseStoryText(content);
                                uiBigMsg.onclick = () => openAdminSheet();
                                uiBigMsg.classList.add('cursor-pointer');
                            }
                        }
                    }

                    if (typeof applyMotionProfile === 'function') {
                        applyMotionProfile(vaultState.motionStyle || 'fast');
                    }

                    // Live Music Style
                    const mSec = document.getElementById('smart-player-container');
                    if (mSec) {
                        mSec.className = `w-full relative z-10 p-6 shadow-xl overflow-hidden min-h-[160px] ${vaultState.spotifyStyle || 'spot-style-1'}`;
                    }

                    renderJourney(!window.ZEKRA_IS_MOBILE);
                    /* the player is an iframe: rebuilding it on every redraw
                       made the song appear and disappear. It is rebuilt when
                       the song or its words change, and not otherwise. */
                    const _songSig = String(vaultState.a || '') + '|' + String(vaultState.lyrics || '');
                    if (_songSig !== window.__zkSongSig) {
                        window.__zkSongSig = _songSig;
                        renderSmartPlayer(vaultState.a, vaultState.lyrics);
                    }

                    const shopOverlay = document.getElementById('shop-overlay');
                    if (shopOverlay) {
                        shopOverlay.classList.remove('theme-glass', 'theme-dark', 'theme-pink');
                        shopOverlay.classList.add(`theme-${vaultState.storeTheme || 'glass'}`);
                    }

                    // Live Mood Logic
                    const moodModal = document.getElementById('o-emg');
                    if (moodModal) {
                        const ig = moodModal.querySelector('img'); 
                        if (ig) {
                            const defaultMood = "plant/7-full.webp";
                            ig.src = vaultState.moodImg || defaultMood;
                            ig.onerror = () => { ig.src = defaultMood; ig.onerror = null; };
                        }
                        const rz = moodModal.querySelector('.space-y-3');
                        const tMsg = moodModal.querySelector('h2');
                        if (tMsg) tMsg.style.fontFamily = vaultState.moodFont || "'Indie Flower'";
                        if (rz && vaultState.moodReasons) {
                            rz.innerHTML = vaultState.moodReasons.split(/\||\r?\n/).filter(r => r.trim()).map(r => `<div class="bg-blue-50 rounded-[45px] p-4 text-center text-lg font-bold text-blue-600 f-cur" style="font-family:${zkEscAttr(vaultState.moodFont || "'Indie Flower'")}">${zkEsc(r.trim())}</div>`).join('');
                        }
                    }

                    // Live Branding Style
                    const colorBox = document.getElementById('vaultState-color-p');
                    if (colorBox) colorBox.style.background = vaultState.color;
                    if (!window.ZEKRA_IS_MOBILE || vaultState.color !== window._lastBrandingColor) {
                        document.querySelectorAll('.text-pink-600, .text-pink-500, .text-pink-400').forEach(e => e.style.color = vaultState.color);
                        document.querySelectorAll('.bg-pink-400, .bg-pink-500').forEach(e => e.style.background = vaultState.color);
                        window._lastBrandingColor = vaultState.color;
                    }

                    // Live Design Overlay
                    const bWrap = document.getElementById('b-wrap') || document.body;
                    if (vaultState.bg) {
                        if (vaultState.bg.includes('http') || vaultState.bg.includes('base64')) {
                            bWrap.style.backgroundImage = `url(${vaultState.bg})`;
                            bWrap.style.backgroundColor = 'transparent';
                            /* the blur layer paints this same photo, blurred */
                            try { document.documentElement.style.setProperty('--zk-wall', 'url("' + vaultState.bg + '")'); } catch (e) { }
                            /* and the body says out loud that it is wearing a
                               wallpaper, so a theme can leave the ground to it */
                            try {
                                bWrap.classList.add('zk-has-wall');
                                document.documentElement.style.removeProperty('--zk-wall-color');
                            } catch (e) { }
                        } else {
                            bWrap.style.backgroundImage = 'none';
                            bWrap.style.backgroundColor = vaultState.bg;
                            bWrap.style.background = vaultState.bg;
                            try { document.documentElement.style.removeProperty('--zk-wall'); } catch (e) { }
                            try {
                                /* the page's own default pink is not a wallpaper
                                   they picked, so a theme keeps its ground on it */
                                const isDefaultPink = String(vaultState.bg).toUpperCase() === '#FCE4EC';
                                bWrap.classList.toggle('zk-has-wall', !isDefaultPink);
                                if (isDefaultPink) document.documentElement.style.removeProperty('--zk-wall-color');
                                else document.documentElement.style.setProperty('--zk-wall-color', vaultState.bg);
                            } catch (e) { }
                        }
                        bWrap.style.backgroundSize = 'cover';
                        bWrap.style.backgroundAttachment = _bgAttach();
                        bWrap.style.backgroundPosition = 'center';
                        const spot = document.getElementById('spotify-widget');
                        if (spot && vaultState.spotifyStyle) {
                            spot.className = 'w-full mb-6 relative z-10 transition-all ' + vaultState.spotifyStyle;
                            if (vaultState.spotifyStyle === 'spot-minimal') spot.style.padding = '15px';
                        }
                    } else {
                        /* nothing set: the page keeps whatever ground it has,
                           and no theme has to make room for a wallpaper */
                        try {
                            bWrap.classList.remove('zk-has-wall');
                            document.documentElement.style.removeProperty('--zk-wall-color');
                            document.documentElement.classList.remove('zk-wall-fixed');
                        } catch (e) { }
                    }
                    /* a photo behind the story needs a surface of its own: the text
                       was drawn straight onto the picture and its lines collided */
                    try {
                        const isPhoto = !!(vaultState.bg && (String(vaultState.bg).indexOf('http') === 0 || String(vaultState.bg).indexOf('https') === 0 || String(vaultState.bg).indexOf('data:image') === 0 || String(vaultState.bg).indexOf('base64') > -1));
                        document.body.classList.toggle('zk-photo-bg', isPhoto);
                        /* a photo gets the fixed layer above as well: the page
                           box is one screen tall, so on its own the photo ends
                           where the first screen does */
                        document.documentElement.classList.toggle('zk-wall-fixed', isPhoto);
                    } catch (e) { }
                    if (vaultState.dim) bWrap.classList.add('brightness-75', 'backdrop-blur-sm', 'md:backdrop-blur-sm'); else bWrap.classList.remove('brightness-75', 'backdrop-blur-sm', 'md:backdrop-blur-sm');
                    // the blur control in the control panel is stored in
                    // settings/globalControls/fx but nothing ever read it here,
                    // so the slider moved and the room never changed
                    try { applyRoomFx(); } catch (e) { }
                    const isMob = window.innerWidth <= 768;
                    document.querySelectorAll('.bg-heart').forEach(h => h.style.display = (!isMob && vaultState.pixel) ? 'block' : 'none');

                    // Digital Wallet & Our First Date Styling
                    const wFont = vaultState.c1f || "'Montserrat'";
                    const walC1 = document.getElementById('wal-c1');
                    if (walC1) {
                        walC1.style.fontFamily = wFont;
                        if (vaultState.c1b) {
                            walC1.style.backgroundImage = `url('${vaultState.c1b}')`;
                            walC1.style.backgroundSize = 'cover';
                            walC1.style.backgroundPosition = 'center';
                        }
                        const titleEl = walC1.querySelector('h4');
                        if (titleEl && vaultState.c1t) titleEl.innerText = vaultState.c1t;
                        const subEl = walC1.querySelector('p');
                        if (subEl && vaultState.c1s) subEl.innerText = vaultState.c1s;
                        if (typeof window.renderFirstDateExtra === 'function') {
                            window.renderFirstDateExtra();
                        }
                    }

                    // Dynamically apply custom section order to #d-zone
                    if (typeof applySectionOrder === 'function') {
                        applySectionOrder();
                    }

                    // --- INSTANT EDIT MODE (Live Preview) ---
                    const liveMsgInput = document.getElementById('m-big-story');
                    const liveMsgRich = document.getElementById('welcome-msg-input');
                    const liveStoryBRich = document.getElementById('story-b-input');
                    const liveUiDisplay = document.getElementById('ui-msg');
                    
                    if (liveMsgInput && liveUiDisplay) {
                        liveMsgInput.oninput = (e) => {
                            liveUiDisplay.innerHTML = window.parseStoryText(e.target.value) || '<div class="animated-placeholder">Write your first big message...</div>';
                            localStorage.setItem('zekra_instant_msg', e.target.value);
                        };
                    }
                    if (liveMsgRich && liveUiDisplay) {
                        liveMsgRich.oninput = () => {
                            const ownSide = (typeof window.getMyStorySide === 'function') ? window.getMyStorySide() : 'A';
                            if (typeof window.getActiveStorySide === 'function' && window.getActiveStorySide() !== ownSide) return;
                            liveUiDisplay.innerHTML = window.parseStoryText(liveMsgRich.innerHTML) || '<span class="opacity-60 italic">Write your story in Admin Settings... ✨</span>';
                        };
                    }
                    if (liveStoryBRich && liveUiDisplay) {
                        liveStoryBRich.oninput = () => {
                            if (typeof window.getActiveStorySide === 'function' && window.getActiveStorySide() !== 'B') return;
                            liveUiDisplay.innerHTML = window.parseStoryText(liveStoryBRich.innerHTML) || '<span class="opacity-60 italic">Write your story in Admin Settings... ✨</span>';
                        };
                    }

                    const liveSpotInput = document.getElementById('m-spotify-url');
                    if (liveSpotInput) {
                        liveSpotInput.oninput = (e) => {
                            const val = e.target.value.trim();
                            localStorage.setItem('zekra_instant_spot', val);
                            // Decoupled: Update preview instantly without database write
                            if (window.renderSmartPlayer) window.renderSmartPlayer(val, vaultState.lyrics);
                        };
                    }

                    // SMART LIVE COUNTER
                    if (typeof window.updateDaysTogetherCounter === 'function') {
                        window.updateDaysTogetherCounter(vaultState.sd);
                    } else {
                        const sDt = new Date(vaultState.sd + 'T00:00:00');
                        const nDt = new Date();
                        const todayLocal = new Date(nDt.getFullYear(), nDt.getMonth(), nDt.getDate());
                        const dfc = Math.max(0, Math.round((todayLocal - sDt) / 86400000));
                        const uiDay = document.getElementById('ui-day');
                        if (uiDay) uiDay.innerText = isNaN(dfc) ? 0 : dfc;
                        const uiDayVal = document.getElementById('ui-day-val');
                        if (uiDayVal) uiDayVal.innerText = isNaN(dfc) ? 0 : dfc;
                    }

                    const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
                    setTimeout(buildUI, midnight - new Date() + 1000);

                    // Reordering
                    if (typeof window.applySectionOrder === 'function') {
                        window.applySectionOrder(vaultState.sectionOrder);
                    } else if (vaultState.o) {
                        Object.keys(vaultState.o).forEach(k => { const s = document.getElementById('sec-' + k); if (s) s.style.order = vaultState.o[k]; });
                    }

                    // Swipe Flush (avoid unnecessary DOM teardown if gallery items haven't changed)
                    const sc = document.getElementById('swipe-c');
                    if (sc) {
                        const items = vaultState.g || [];
                        const galSig = JSON.stringify(items);
                        const existingCards = sc.querySelectorAll('.scard').length;
                        if (sc.dataset.galSig !== galSig || (items.length > 0 && existingCards !== items.length) || (items.length === 0 && sc.children.length === 0)) {
                            sc.dataset.galSig = galSig;
                            sc.innerHTML = '';
                            if (items.length === 0) {
                                const placeholder = document.createElement('div');
                                placeholder.className = 'media-placeholder w-full h-[300px] cursor-pointer';
                                placeholder.style.height = '300px'; placeholder.style.maxHeight = '320px';
                                /* the whole box was tappable and said nothing
                                   about it: the same dark pill as the song's
                                   empty card now says where photos go. The box
                                   keeps its own tap, so either one works. */
                                placeholder.innerHTML = `<i class="ri-image-add-line text-4xl mb-2"></i><p class="text-base f-ser">Add your first memory</p><p class="text-[10px] opacity-70 mt-1 f-qs">Upload a photo or video from Settings</p>`
                                    + (window.ATHAR_PREVIEW ? '' : `<button type="button" class="zk-empty-cta" style="margin-top:16px">Add photos</button>`);
                                placeholder.onclick = () => {
                                    // openAdmin('gal') was the old call; the function is
                                    // openAdminSheet and the gallery is pane 4, so the tap
                                    // threw a ReferenceError and opened nothing.
                                    if (typeof openAdminSheet !== 'function') return;
                                    openAdminSheet();
                                    const galBtn = document.querySelector('.t-btn[data-t="4"]');
                                    if (galBtn) galBtn.click();
                                };
                                sc.appendChild(placeholder);
                            } else {
                                const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                                items.forEach((s, idx) => {
                                    const obj = (typeof s === 'string') ? { url: s } : (s || {});
                                    const rawUrl = obj.url;
                                    const url = (rawUrl && rawUrl !== 'undefined' && rawUrl !== 'null') ? rawUrl : '';
                                    const isVideo = url && (url.toLowerCase().endsWith('.mp4') || url.includes('/video/upload/'));
                                    const media = isVideo
                                        ? `<video src="${esc(zkPlayableVideo(url))}" poster="${esc(zkVideoPoster(url))}" onerror="zkVideoRetry(this)" class="w-full h-full object-cover rounded-[20px]" autoplay loop muted playsinline crossorigin="anonymous"></video>`
                                        : `<img src="${esc(url)}" border="0" class="w-full h-full object-cover rounded-[20px]" crossorigin="anonymous" onerror="this.onerror=null;">`;

                                    const capText = esc(obj.cap || 'Saved Memory');
                                    const placeText = esc(obj.place || 'Our Special Place');
                                    const dateText = esc(obj.date || (obj.at ? new Date(obj.at).toLocaleDateString(window.zkAr && window.zkAr() ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (window.zkAr && window.zkAr() ? 'ذكرى' : 'Timeless')));

                                    const card = document.createElement('div');
                                    card.className = 'scard';
                                    card.innerHTML = `
                                        <div class="scard-inner">
                                            <div class="scard-face scard-front">
                                                ${media}
                                                <div class="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                                                    <span dir="auto" class="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm text-white text-[10px] font-semibold f-qs truncate max-w-[68%]">${capText}</span>
                                                    <span class="px-2 py-1 rounded-full bg-white/85 text-rose-500 text-[9px] font-bold f-nun uppercase tracking-wider" data-zk-count>${idx + 1}/${items.length}</span>
                                                </div>
                                            </div>
                                            <div class="scard-face scard-back">
                                                <div class="flex items-center justify-between border-b border-rose-100 pb-3">
                                                    <span class="f-nun text-[10px] font-extrabold text-[#d46a8c] uppercase tracking-[0.16em]">Memory Details</span>
                                                    <span class="text-[10px] font-bold text-gray-400 f-qs">${idx + 1} of ${items.length}</span>
                                                </div>
                                                <div class="my-auto py-3 space-y-3">
                                                    <p dir="auto" class="f-ser text-[20px] font-bold text-[#2b2427] leading-snug break-words">${capText}</p>
                                                    <div class="space-y-1.5 pt-2">
                                                        <div class="flex items-center gap-2 text-xs text-gray-600 f-qs">
                                                            <i class="ri-calendar-line text-rose-400"></i>
                                                            <span class="font-semibold">${dateText}</span>
                                                        </div>
                                                        <div class="flex items-center gap-2 text-xs text-gray-600 f-qs">
                                                            <i class="ri-map-pin-line text-rose-400"></i>
                                                            <span dir="auto" class="font-semibold">${placeText}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div class="flex items-center justify-between pt-3 border-t border-rose-100 text-[10px] text-gray-400 f-qs font-semibold">
                                                    <span>Tap card to flip back</span>
                                                    <i class="ri-refresh-line text-rose-400"></i>
                                                </div>
                                            </div>
                                        </div>`;
                                    sc.appendChild(card);
                                });
                            }
                            bSwp();
                        }
                    }
                    if (typeof window.updateFirstDatePairEmblem === 'function') {
                        window.updateFirstDatePairEmblem();
                    }
                } catch (e) {
                    console.error("Extended buildUI encountered an issue, but core UI should be intact.", e);
                }
            }

            function buildUI(immediate) {
                /* Nothing changed, nothing to redraw. The room rebuilds itself
                   on every cloud snapshot and on every timer that asks for a
                   paint, and every rebuild wrote the two names, the story line
                   and the player again even when the data was the same as the
                   last paint - which on a phone is the page flickering, the
                   name going blank between the wipe and the rebuild, and a
                   half-typed line cut back to the saved one. The signature is
                   the whole of the room's data: if it is the same as the last
                   paint, this paint has nothing to do. */
                try {
                    const _buildSig = JSON.stringify(window.vaultState || {});
                    if (_buildSig === window.__zkBuildSig) return;
                    window.__zkBuildSig = _buildSig;
                } catch (e) { }
                if (immediate) {
                    if (_buildUITimer) { clearTimeout(_buildUITimer); _buildUITimer = null; }
                    _buildUICore();
                    return;
                }
                if (_buildUITimer) clearTimeout(_buildUITimer);
                _buildUITimer = setTimeout(() => {
                    _buildUITimer = null;
                    _buildUICore();
                }, window.ZEKRA_IS_MOBILE ? 400 : 120);
            }

            window.buildUI = buildUI;
            // Reads the FX block the control panel writes and paints it.
            // Blur: 0 means the calmer theme's no-glass look stays exactly as
            // it is; anything above 0 frosts the cards over the wallpaper.
            /* How strong the slider's number really is. The old mapping was a
               straight 0.24px per point, so 14 - a middle setting - already
               softened the photo heavily and anything past 20 was a smear.
               This curve starts soft and eases off towards the top: 5 and 10
               read as a light veil, 14 as a pleasant background blur, and 100
               still leaves the photo readable instead of washing it out. The
               slider, its 0-100 range and every saved wallBlur value stay
               exactly as they are; only this number-to-pixels step changed. */
            function zkWallBlurPx(pct) {
                const p = Math.max(0, Math.min(100, Number(pct) || 0));
                return Math.round(10 * Math.pow(p / 100, 0.8) * 10) / 10;
            }

            function applyRoomFx() {
                const fx = (vaultState && vaultState.globalControls && vaultState.globalControls.fx)
                    || (vaultState && vaultState.settings && vaultState.settings.globalControls && vaultState.settings.globalControls.fx)
                    || null;
                /* A real blur on the wallpaper itself. The old slider frosted the
                   cards instead and never touched the photo, so it read as "the
                   dim only dims". The dim overlay is a separate control. */
                /* the room's own wallpaper tab sets this; the master console can
                   still set it remotely, so the room wins when it has a value */
                const roomHas = !!(vaultState && (vaultState.wallBlur !== undefined && vaultState.wallBlur !== null && vaultState.wallBlur !== ''));
                let pct = roomHas ? parseInt(vaultState.wallBlur, 10) : (fx ? parseInt(fx.wallBlur, 10) : 0);
                if (isNaN(pct) || pct < 0) pct = 0;
                if (pct > 100) pct = 100;
                /* The switch is the switch. It used to be ORed with the
                   strength, so a vault holding strength 50 stayed blurred with
                   the switch off, the badge read 0%, and the only way to
                   unblur was to drag the strength to zero. An explicit off now
                   means off; a vault saved before this switch existed carries
                   no wallBlurOn key at all, and for those the strength alone
                   still means on, so nothing that is blurred today changes. */
                const onRaw = roomHas ? (vaultState ? vaultState.wallBlurOn : undefined) : (fx ? fx.wallBlurOn : undefined);
                const onKnown = !(onRaw === undefined || onRaw === null || onRaw === '');
                const wants = onKnown ? (onRaw === true || onRaw === 'true') : (pct > 0);
                /* nothing to blur unless the wallpaper is a photo */
                let hasWall = '';
                try { hasWall = String(getComputedStyle(document.documentElement).getPropertyValue('--zk-wall') || '').trim(); } catch (e) { hasWall = ''; }
                document.documentElement.style.setProperty('--zk-wall-blur', zkWallBlurPx(pct) + 'px');
                document.documentElement.classList.toggle('zk-wall-blur', !!(wants && pct > 0 && hasWall));
                /* the frosted box is its own switch; on unless it was turned off */
                document.body.classList.toggle('zk-text-surface', !(vaultState && vaultState.textSurface === false));
            }
            window.applyRoomFx = applyRoomFx;

            /* Reads the two controls under the wallpaper picker and paints at once,
               so the blur is visible while the wallpaper is being chosen. */
            /* On: the text sits on a frosted box. Off: it sits on the photo itself,
               with a halo on the letters so it stays readable and no box shows. */
            window.applyTextSurfaceFromPanel = function () {
                const el = document.getElementById('vaultState-textsurface');
                if (!el) return;
                vaultState.textSurface = !!el.checked;
                document.body.classList.toggle('zk-text-surface', !!el.checked);
            };

            window.applyWallBlurFromPanel = function () {
                const on = document.getElementById('vaultState-wallblur');
                const pctEl = document.getElementById('vaultState-wallblur-pct');
                const out = document.getElementById('vaultState-wallblur-val');
                if (!on || !pctEl) return;
                const pct = Math.max(0, Math.min(100, parseInt(pctEl.value, 10) || 0));
                /* dragging the strength is asking for blur: with the switch off
                   a strength does nothing, so the switch follows the slider */
                const before = Math.max(0, Math.min(100, parseInt(vaultState.wallBlur, 10) || 0));
                if (!on.checked && pct !== before) on.checked = true;
                vaultState.wallBlurOn = !!on.checked;
                vaultState.wallBlur = pct;
                /* the badge says what is in force: "Off" when the switch is
                   off, the strength when it is on. It used to print the slider
                   either way, so a switch that was off read as 0% while the
                   photo was still blurred. */
                if (out) out.textContent = on.checked ? pct + '%' : 'Off';
                applyRoomFx();
            };

            /* The sheet shows what is in force, not what the controls were left
               at: the switch, the strength and the badge all come from the vault
               when the sheet opens. */
            window.zkSyncWallBlurPanel = function () {
                const on = document.getElementById('vaultState-wallblur');
                const pctEl = document.getElementById('vaultState-wallblur-pct');
                const out = document.getElementById('vaultState-wallblur-val');
                if (!on || !pctEl) return;
                const pct = Math.max(0, Math.min(100, parseInt(vaultState && vaultState.wallBlur, 10) || 0));
                const raw = vaultState ? vaultState.wallBlurOn : undefined;
                const known = !(raw === undefined || raw === null || raw === '');
                const rawOn = (raw === true || raw === 'true' || raw === 1 || raw === '1');
                const rawOff = (raw === false || raw === 'false' || raw === 0 || raw === '0');
                /* the switch has to read the room, not a stale flag: a vault can
                   hold a strength and a blur that is really on while the saved
                   switch value says otherwise (an old save, or a switch that was
                   rendered before the vault loaded). The photo on the page is the
                   truth, so an explicit off wins, and otherwise an applied blur
                   means on. */
                let inForce = false;
                try { inForce = document.documentElement.classList.contains('zk-wall-blur'); } catch (e) { inForce = false; }
                pctEl.value = String(pct);
                on.checked = rawOff ? false : (rawOn || inForce || (!known && pct > 0));
                if (out) out.textContent = on.checked ? pct + '%' : 'Off';
            };

            /* Back to the page as it was. The wallpaper, its blur and its dim
               belong to the photo, so they go together: leaving the blur on
               would soften a page that has no photo left to soften. */
            window.zkResetWallpaper = function () {
                const had = !!(vaultState && vaultState.bg);
                try {
                    /* the pink a vault opens with, not "no background at all":
                       that is what "the original" looks like on the page */
                    vaultState.bg = '#FCE4EC';
                    vaultState.wallBlurOn = false;
                    vaultState.wallBlur = 0;
                    vaultState.dim = false;
                } catch (e) { }
                /* the photo is painted as an inline style on the page, so it has
                   to be taken off here as well or it stays until the next reload */
                try {
                    const bWrap = document.getElementById('b-wrap') || document.body;
                    bWrap.style.backgroundImage = '';
                    bWrap.style.backgroundColor = '';
                    bWrap.style.background = '';
                    bWrap.classList.remove('brightness-75', 'backdrop-blur-sm', 'md:backdrop-blur-sm', 'zk-has-wall');
                    const root = document.documentElement;
                    root.style.removeProperty('--zk-wall');
                    root.style.removeProperty('--zk-wall-color');
                    root.style.removeProperty('--zk-wall-blur');
                    root.classList.remove('zk-wall-blur');
                } catch (e) { }
                /* and the tab's own controls follow, or the next Save would put
                   the wallpaper he just removed straight back */
                try {
                    const blurOn = document.getElementById('vaultState-wallblur');
                    if (blurOn) blurOn.checked = false;
                    const blurPct = document.getElementById('vaultState-wallblur-pct');
                    if (blurPct) blurPct.value = '0';
                    const blurOut = document.getElementById('vaultState-wallblur-val');
                    if (blurOut) blurOut.textContent = '0%';
                    const dimEl = document.getElementById('vaultState-dim');
                    if (dimEl) dimEl.checked = false;
                    const mirror = document.getElementById('vaultState-bg');
                    if (mirror) mirror.value = '#FCE4EC';
                    const nameEl = document.getElementById('bg-file-name');
                    if (nameEl) nameEl.textContent = 'Upload New Background';
                    const fileEl = document.getElementById('bg-file');
                    if (fileEl) fileEl.value = '';
                } catch (e) { }
                if (typeof svDB === 'function') svDB(true);
                if (typeof pushToCloud === 'function') pushToCloud();
                try {
                    if (window.ZekraCompanion && window.ZekraCompanion.applyRoomWallpaper) window.ZekraCompanion.applyRoomWallpaper();
                } catch (e) { }
                const state = document.getElementById('zk-wall-reset-state');
                if (state) {
                    state.textContent = had ? 'Back to the original page.' : 'This is already the original page.';
                    state.style.display = 'block';
                    clearTimeout(window.__zkWallResetTimer);
                    window.__zkWallResetTimer = setTimeout(() => { state.style.display = 'none'; }, 2800);
                }
            };

            window.buildUINow = () => buildUI(true);

            function renderJourney(force) {
                if (!force && window.ZEKRA_IS_MOBILE && !_journeyRendered) return;
                const list = document.getElementById('jn-list');
                if (!list) return;
                _journeyRendered = true;
                list.innerHTML = `
                    <div class="absolute top-8 bottom-0 left-1/2 transform -translate-x-1/2 w-2 bg-gray-200 rounded-full z-0 opacity-50"></div>
                    <div id="jn-progress-bar" class="absolute top-8 left-1/2 transform -translate-x-1/2 w-2 bg-gradient-to-b from-pink-400 via-orange-400 to-purple-400 rounded-full z-0"></div>`;

                const missions = window.ZEKRA_IS_MOBILE ? MISSIONS.slice(0, 30) : MISSIONS;
                missions.forEach((m, i) => {
                    const isLeft = i % 2 !== 0;
                    const isCompleted = i < 3;
                    const level = document.createElement('div');
                    level.className = `mission-item relative z-10 w-full flex flex-col items-center mb-[70px] ${!isCompleted ? 'grayscale opacity-60' : ''}`;
                    level.style.animationDelay = `${i * 0.15}s`;

                    if (i === 0) {
                        level.innerHTML = `
                            <div class="flex flex-col items-center gap-2">
                                <div class="w-[75px] h-[75px] rounded-full flex items-center justify-center text-[34px] text-white shadow-[0_0_20px_rgba(236,72,153,0.4)] bg-pink-400 border-[2px] border-white/80">
                                    <i class="ri-${m.i} drop-shadow-md"></i>
                                </div>
                                <h3 class="f-nun font-black tracking-tighter text-gray-800 text-[20px] mb-0 bg-white/70 backdrop-blur-sm md:backdrop-blur-md px-5 py-1.5 rounded-full shadow-sm border-[1px] border-white/50 mt-1">${m.t}</h3>
                        </div>`;
                    } else {
                        level.className = `mission-item relative z-10 w-full flex flex-row items-center ${isLeft ? 'pl-6' : 'pr-6'} mb-[70px] ${!isCompleted ? 'grayscale opacity-60' : ''}`;
                        level.style.animationDelay = `${i * 0.15}s`;
                        level.innerHTML = `
                            <div class="flex items-center gap-4 w-full ${isLeft ? '' : 'flex-row-reverse'}">
                                <div class="w-[75px] h-[75px] rounded-full flex items-center justify-center text-[34px] text-white shadow-[0_0_20px_rgba(236,72,153,0.4)] bg-pink-400 border-[2px] border-white/80 flex-shrink-0">
                                    <i class="ri-${m.i} drop-shadow-md"></i>
                                </div>
                                <div class="bg-white/70 p-4 rounded-[25px] backdrop-blur-sm md:backdrop-blur-md shadow-sm border-[1px] border-white/50 flex-1 ${isLeft ? 'relative' : 'text-right relative'}">
                                    <div class="absolute ${isLeft ? '-left-2' : '-right-2'} top-1/2 transform -translate-y-1/2 w-3 h-3 bg-white/70 backdrop-blur-sm md:backdrop-blur-md transform rotate-45 border-${isLeft ? 'l-[1px] border-b' : 't-[1px] border-r'}-[1px] border-white/50"></div>
                                    <h3 class="f-nun font-black tracking-tighter text-gray-800 text-[18px] mb-1 font-playfair">${m.t}</h3>
                                    <p class="text-[10px] font-bold text-pink-500 uppercase flex ${isLeft ? '' : 'justify-end'} items-center gap-1"><i class="ri-star-fill"></i> +${m.xp || 50} XP</p>
                                </div>
                            </div>`;
                    }
                    list.appendChild(level);
                });
                const progress = document.getElementById('jn-progress-bar');
                if (progress) progress.style.height = '240px';

                const cc = document.getElementById('jn-curr-count'), tc = document.getElementById('jn-total-count');
                if (cc) cc.innerText = "3";
                if (tc) tc.innerText = MISSIONS.length;
            }

            function renderAdminGallery() {
                const list = document.getElementById('adm-gal-list'); if (!list) return;
                const curr = (vaultState.g || []).length;
                const badge = document.getElementById('zk-pm-badge');
                if (badge) badge.innerText = String(curr);
                list.innerHTML = `
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-[10px] font-black text-pink-400 uppercase tracking-widest">Vault Media</h3>
                        <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Items: ${curr}</span>
                    </div>`;
                vaultState.g.forEach((p, i) => {
                    const rawUrl = p.url;
                    const url = (rawUrl && rawUrl !== 'undefined' && rawUrl !== 'null') ? rawUrl : '';
                    const isVideo = url && (url.toLowerCase().endsWith('.mp4') || url.includes('/video/upload/'));
                    const mediaTag = isVideo
                        ? `<video src="${zkEscAttr(zkPlayableVideo(url))}" poster="${zkEscAttr(zkVideoPoster(url))}" onerror="zkVideoRetry(this)" class="w-12 h-12 rounded-xl object-cover shadow-sm bg-black" playsinline muted loop crossorigin="anonymous"></video>`
                        : `<img src="${zkEscAttr(url)}" loading="lazy" class="w-12 h-12 rounded-xl object-cover shadow-sm" crossorigin="anonymous">`;

                    list.innerHTML += `
                    <div class="bg-[#1C1821] rounded-2xl p-3 flex items-center gap-4 border border-white/5 group hover:border-[#FF7096]/30 transition-all">
                        <div class="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                            ${mediaTag}
                        </div>
                        <div class="flex-1 min-w-0">
                            <p dir="auto" class="text-[11px] font-bold text-white truncate">${zkEsc(p.cap || "Saved Memory")}</p>
                            <p dir="auto" class="text-[9px] text-[#9E9AA4] font-semibold truncate">${zkEsc([p.place, p.date, (isVideo ? 'Video' : 'Image')].filter(Boolean).join(' · '))}</p>
                        </div>
                        <button onclick="delPhoto(${i})" class="text-red-400 p-2 hover:bg-red-400/10 rounded-xl transition-all"><i class="ri-delete-bin-line"></i></button>
                    </div>`;
                });
            }
            function delPhoto(i) { vaultState.g.splice(i, 1); svDB(); renderAdminGallery(); if (typeof renderPhotoManager === 'function') renderPhotoManager(); }

            /* ---------------- the photo manager ----------------
               The same vault gallery, given the whole screen: every photo with
               its caption, one delete on each, and the copies called out. The
               couple deletes; nothing is removed here on its own. */

            /* which photos are copies of another: the same picture kept twice
               carries the same address, so the first one seen is the original
               and every later match is a copy */
            function zkPhotoCopies() {
                const seen = {};
                const copies = [];
                (vaultState.g || []).forEach((p, i) => {
                    const url = String((p && p.url) || '').trim();
                    if (!url) return;
                    if (seen[url] === undefined) { seen[url] = i; return; }
                    copies.push(i);
                });
                return copies;
            }

            window.renderPhotoManager = function () {
                const grid = document.getElementById('zk-pm-grid');
                const countEl = document.getElementById('zk-pm-count');
                const copiesBox = document.getElementById('zk-pm-copies');
                const copiesText = document.getElementById('zk-pm-copies-text');
                if (!grid) return;

                const items = vaultState.g || [];
                const copies = zkPhotoCopies();
                const copySet = new Set(copies);

                if (countEl) countEl.innerText = items.length === 1 ? '1 photo' : items.length + ' photos';

                if (copiesBox && copiesText) {
                    if (copies.length) {
                        copiesBox.hidden = false;
                        copiesText.innerText = copies.length === 1
                            ? 'One photo is kept twice. The copy is marked below.'
                            : copies.length + ' photos are kept more than once. The copies are marked below.';
                    } else {
                        copiesBox.hidden = true;
                    }
                }

                if (!items.length) {
                    grid.innerHTML = '<p class="zk-pm-empty">No photos yet. Add the first one from this screen.</p>';
                    return;
                }

                const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                grid.innerHTML = items.map((p, i) => {
                    const obj = (typeof p === 'string') ? { url: p } : (p || {});
                    const rawUrl = obj.url;
                    const url = (rawUrl && rawUrl !== 'undefined' && rawUrl !== 'null') ? rawUrl : '';
                    const isVideo = url && (url.toLowerCase().endsWith('.mp4') || url.includes('/video/upload/'));
                    const media = isVideo
                        ? `<video src="${esc(typeof zkPlayableVideo === 'function' ? zkPlayableVideo(url) : url)}" poster="${esc(typeof zkVideoPoster === 'function' ? zkVideoPoster(url) : '')}" muted playsinline preload="metadata"></video>`
                        : `<img src="${esc(url)}" loading="lazy" alt="">`;
                    const cap = esc(obj.cap || 'Saved Memory');
                    const meta = esc([obj.place, obj.date || (obj.at ? new Date(obj.at).toLocaleDateString(window.zkAr && window.zkAr() ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '')].filter(Boolean).join(' · '));
                    const isCopy = copySet.has(i);
                    return `<div class="zk-pm-item${isCopy ? ' is-copy' : ''}">
                        <div class="zk-pm-thumb">
                            ${media}
                            <span class="zk-pm-num">${i + 1}</span>
                            ${isCopy ? '<span class="zk-pm-copy-flag">copy</span>' : ''}
                        </div>
                        <p class="zk-pm-cap" dir="auto">${cap}</p>
                        ${meta ? `<p class="zk-pm-meta" dir="auto">${meta}</p>` : ''}
                        <button type="button" class="zk-pm-del" onclick="zkPmDelete(${i})">
                            <i class="ri-delete-bin-line"></i> Delete
                        </button>
                    </div>`;
                }).join('');
            };

            window.openPhotoManager = function () {
                const el = document.getElementById('zk-photo-manager');
                if (!el) return;
                window.renderPhotoManager();
                el.hidden = false;
                document.body.style.overflow = 'hidden';
            };

            window.closePhotoManager = function () {
                const el = document.getElementById('zk-photo-manager');
                if (!el) return;
                el.hidden = true;
                document.body.style.overflow = '';
                if (typeof renderAdminGallery === 'function') renderAdminGallery();
            };

            window.zkPmDelete = function (i) {
                const items = vaultState.g || [];
                const item = items[i];
                if (!item) return;
                const cap = (item && item.cap) ? ('"' + item.cap + '"') : 'this photo';
                if (!(window.zkAsk||function(e){return confirm(e)})('Delete ' + cap + ' from the vault?\n\nThis removes it from the room for both of you. The file stays in the media library.', 'نحذف ' + cap + ' من الخزنة؟\n\nهتتشال من الأوضة للاتنين، والملف بيفضل في مكتبة الميديا.')) return;
                vaultState.g.splice(i, 1);
                svDB();
                window.renderPhotoManager();
                renderAdminGallery();
            };

            window.zkPmDeleteCopies = function () {
                const copies = zkPhotoCopies();
                if (!copies.length) return;
                const label = copies.length === 1 ? 'the 1 extra copy' : ('the ' + copies.length + ' extra copies');
                const labelAr = copies.length === 1 ? 'النسخة الزيادة' : ('النسخ الزيادة (' + copies.length + ')');
                if (!(window.zkAsk||function(e){return confirm(e)})('Delete ' + label + '?\n\nThe first copy of each photo stays in the vault.', 'نحذف ' + labelAr + '؟\n\nأول نسخة من كل صورة بتفضل في الخزنة.')) return;
                /* highest index first, so the earlier indexes stay valid */
                copies.sort((a, b) => b - a).forEach(i => vaultState.g.splice(i, 1));
                svDB();
                window.renderPhotoManager();
                renderAdminGallery();
            };

            window.zkPmAdd = function () {
                window.closePhotoManager();
                if (typeof openAdminSheet === 'function') openAdminSheet();
                const galBtn = document.querySelector('.t-btn[data-t="4"]');
                if (galBtn) galBtn.click();
                const input = document.getElementById('gal-file');
                if (input) setTimeout(function () { try { input.click(); } catch (e) { } }, 300);
            };

            // GLOBAL LOADING HELPER: the same function, defined once above. This
            // second copy is what made the opening cover impossible to close.
            function triggerGlobalLoadingLegacy(show) {
                const overlay = document.getElementById('global-loading');
                if (!overlay) return;
                triggerGlobalLoading(show);
            }

            // COMPRESSION & BASE64 BYPASS UTILS (Client-Side)
            function compressToBase64(file, maxW = 800, qual = 0.6) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = (e) => {
                        const img = new Image();
                        img.src = e.target.result;
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            let w = img.width, h = img.height;
                            if (w > maxW) { h = (maxW / w) * h; w = maxW; }
                            canvas.width = w; canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            /* white first: a transparent picture turns black in JPEG */
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, w, h);
                            ctx.drawImage(img, 0, 0, w, h);
                            const base64 = canvas.toDataURL('image/jpeg', qual);
                            if (!base64) return reject("Compression failed");
                            resolve(base64);
                        };
                        img.onerror = () => reject("Image load error");
                    };
                    reader.onerror = () => reject("File read error");
                });
            }
            window.compressToBase64 = compressToBase64;

            // CLOUDINARY UPLOADER 🛡️ (Replaces Firebase Storage)
            // Photos are compressed before they leave the browser, so they are
            // never too big. Video and audio are sent exactly as they are, so
            // they are the only uploads that need a ceiling, and the only ones
            // that used to fail with a message about the connection.
            /* The upload is unsigned, and an upload preset cannot carry a size
               limit: Cloudinary has no such setting, so the only place a size
               can be refused is here, before the request. Images were the gap -
               they had no cap at all, while a phone photo picked on a path that
               does not compress first can be 10-15 MB. The numbers are set well
               above a real photo or a short recording: a picture at 15 MB, a
               video at 50 MB, a recording at 20 MB, and anything else at 25 MB. */
            var MEDIA_LIMITS = {
                image: 15 * 1024 * 1024,
                video: 50 * 1024 * 1024,
                audio: 20 * 1024 * 1024,
                other: 25 * 1024 * 1024
            };

            function mediaLimitFor(file) {
                var t = (file && file.type) ? String(file.type) : '';
                if (t.indexOf('video/') === 0) return MEDIA_LIMITS.video;
                if (t.indexOf('audio/') === 0) return MEDIA_LIMITS.audio;
                if (t.indexOf('image/') === 0) return MEDIA_LIMITS.image;
                return MEDIA_LIMITS.other;
            }

            function mediaMb(bytes) {
                return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
            }

            function mediaTooBig(file) {
                var limit = mediaLimitFor(file);
                if (!limit || !file || !file.size || file.size <= limit) return false;
                var kind = String(file.type).indexOf('audio/') === 0 ? 'التسجيل'
                    : (String(file.type).indexOf('image/') === 0 ? 'الصورة' : 'الفيديو');
                var said = kind + ' ده ' + mediaMb(file.size) + ' والحد هنا ' + mediaMb(limit) + '. جرّب ملف أصغر.';
                if (window.zkUploadNotice) window.zkUploadNotice('bad', said);
                else alert(said);
                return true;
            }

            /* ---- signing an upload ----------------------------------------
               The upload preset is not a secret and cannot be one: it sits in
               this page, so anyone who reads the page can upload into the
               account under his name. The preset is signed from now on, and the
               signature is asked for per upload, with the customer's own
               Firebase token as the proof that a signed-in person is uploading.

               There is no unsigned fallback on purpose. A fallback would reopen
               exactly the hole this closes and would make a broken signer
               invisible - the upload would keep working while the door stood
               open. A signer that fails fails loudly, in the room's own notice. */
            var ZK_SIGNER = 'https://athr-upload-signer.pages.dev/sign';
            var ZK_UPLOAD_PRESET = 'zekra_vault_media';
            async function zkSignUpload() {
                if (!window.firebase || !firebase.auth || !firebase.auth().currentUser) {
                    throw new Error('Sign-in is needed before an upload.');
                }
                var token = await firebase.auth().currentUser.getIdToken();
                var ask = async function () {
                    var ctrl = null, timer = null;
                    try {
                        if (typeof AbortController === 'function') {
                            ctrl = new AbortController();
                            /* a hung signer must not hang the upload screen */
                            timer = setTimeout(function () { ctrl.abort(); }, 10000);
                        }
                        return await fetch(ZK_SIGNER, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                            body: JSON.stringify({ params: { upload_preset: ZK_UPLOAD_PRESET } }),
                            signal: ctrl ? ctrl.signal : undefined
                        });
                    } finally { if (timer) clearTimeout(timer); }
                };
                var res;
                try {
                    res = await ask();
                } catch (netErr) {
                    /* one more try, and only when nothing answered: a signer
                       that replied is never asked twice */
                    await new Promise(function (r) { setTimeout(r, 600); });
                    res = await ask();
                }
                if (!res || !res.ok) throw new Error('Signer refused the upload (' + (res ? res.status : 'no response') + ').');
                var s = await res.json();
                if (!s || !s.signature || !s.timestamp || !s.api_key) throw new Error('Signer returned no signature.');
                return s;
            }

            async function uploadToStorage(file, path, resourceType = null) {
                try {
                    /* One gate for every upload in the room. The screens that
                       already check call mediaTooBig first and show their own
                       sentence; this catches the rest, so no path can send a
                       file past the limit just because nobody remembered. */
                    var kindWord = String(file && file.type || '').indexOf('audio/') === 0 ? 'التسجيل'
                        : (String(file && file.type || '').indexOf('video/') === 0 ? 'الفيديو'
                            : (String(file && file.type || '').indexOf('image/') === 0 ? 'الصورة' : 'الملف'));
                    var limit = mediaLimitFor(file);
                    if (file && limit && file.size && file.size > limit) {
                        var tooBig = kindWord + ' ده ' + mediaMb(file.size) + ' والحد هنا ' + mediaMb(limit) + '. جرّب ملف أصغر.';
                        if (window.zkUploadNotice) window.zkUploadNotice('bad', tooBig);
                        throw new Error(tooBig);
                    }
                    if (window.zkUploadNotice) window.zkUploadNotice('work', 'بنرفع ' + kindWord + '…');
                    console.log("🚀 Starting Cloudinary Upload...");
                    const formData = new FormData();
                    const fileName = (path && String(path).split('/').pop()) || (file && file.name) || 'upload.bin';
                    formData.append('file', file, fileName);
                    /* the signature comes before anything is sent: without it
                       the upload does not leave the page. Only these fields are
                       signed, so nothing else may be added to this form without
                       going into the signer's params too. */
                    const signedUpload = await zkSignUpload();
                    formData.append('upload_preset', signedUpload.upload_preset || ZK_UPLOAD_PRESET);
                    formData.append('timestamp', signedUpload.timestamp);
                    formData.append('api_key', signedUpload.api_key);
                    formData.append('signature', signedUpload.signature);

                    // ★ DYNAMIC ENDPOINT: Use /video/upload for video & audio files, /image/upload for images
                    const mime = (file && file.type ? file.type : '').toLowerCase();
                    const pathLower = String(path || '').toLowerCase();
                    const isAudioOrVideo = resourceType === 'video'
                        || resourceType === 'audio'
                        || mime.startsWith('video/')
                        || mime.startsWith('audio/')
                        || /\.(mp4|webm|mov|m4v|ogg|mp3|wav|m4a|aac|opus)(\?|$)/i.test(pathLower);

                    const endpoint = resourceType === 'auto'
                        ? 'https://api.cloudinary.com/v1_1/dtxzjtlju/auto/upload'
                        : (isAudioOrVideo
                            ? 'https://api.cloudinary.com/v1_1/dtxzjtlju/video/upload'
                            : 'https://api.cloudinary.com/v1_1/dtxzjtlju/image/upload');

                    const response = await fetch(endpoint, {
                        method: 'POST',
                        body: formData
                    });

                    if (!response.ok) {
                        const errText = await response.text().catch(() => '');
                        throw new Error(`Cloudinary Upload Failed (${response.status}): ${errText}`);
                    }

                    const data = await response.json();
                    const url = data.secure_url;
                    /* An unsigned upload refuses an eager transformation, so the
                       H.264 copy is asked for once, right here, while the upload
                       screen is still open: whoever opens the vault next finds
                       it already built instead of waiting on a transcode. */
                    if (isAudioOrVideo && typeof zkPlayableVideo === 'function') {
                        try { fetch(zkPlayableVideo(url), {mode:'cors'}).catch(function(){}); } catch (e) {}
                    }
                    console.log(`✅ Cloudinary ${isAudioOrVideo ? 'Audio/Video' : 'Image'} Upload Success:`, url);
                    if (window.zkUploadNotice) window.zkUploadNotice('ok', 'تم رفع ' + kindWord);
                    return url;
                } catch (e) {
                    console.error("Cloudinary upload failed:", e);
                    if (window.zkUploadNotice) window.zkUploadNotice('bad', window.zkUploadReason(e));
                    throw e;
                }
            }
            window.uploadToStorage = uploadToStorage;

            // Rich Text Helpers
            window.execRich = function(cmd, val = null, targetId = 'welcome-msg-input') {
                const input = document.getElementById(targetId) || document.getElementById('welcome-msg-input');
                if (input) input.focus();
                document.execCommand(cmd, false, val);
                if (input) {
                    input.dispatchEvent(new Event('input'));
                }
            };
            /* ---- one strip for a selected word ----
               Select a word or a phrase in the story and one small strip comes
               up beside it: bold, and five colours. Nothing to open first, no
               panel, no menu inside a menu. The selection is kept while the
               strip is used, because touching anything else takes the focus out
               of the field and the browser forgets what was selected. */
            (function () {
                var FIELD = 'welcome-msg-input';
                var INK = '#46362F';
                var COLORS = [INK, '#D2698F', '#C0392B', '#B7791F', '#2F6FB5'];
                var strip = null, savedRange = null, showTimer = null;

                function field() { return document.getElementById(FIELD); }
                function inside(node) {
                    var f = field();
                    return !!(f && node && (node === f || f.contains(node)));
                }
                /* the field's own Bold/Italic row steps back while the strip is
                   up: two sets of buttons for the same word read as clutter,
                   and the strip is the one that is about this selection */
                function setToolsBack(back) {
                    var tb = document.querySelector('#admin-panel .adm-tools');
                    if (tb) tb.style.visibility = back ? 'hidden' : '';
                }
                function hide() {
                    if (strip) strip.style.display = 'none';
                    setToolsBack(false);
                }

                function build() {
                    if (strip) return strip;
                    strip = document.createElement('div');
                    strip.id = 'zk-story-strip';
                    strip.setAttribute('role', 'toolbar');
                    strip.setAttribute('aria-label', 'Selected words');
                    var html = '<button type="button" class="zk-strip-b" data-cmd="bold" aria-label="Bold" title="Bold"><b>B</b></button><span class="zk-strip-sep"></span>';
                    COLORS.forEach(function (c, i) {
                        html += '<button type="button" class="zk-strip-c" data-color="' + c + '" aria-label="' + (i === 0 ? 'Ink' : 'Colour') + '" title="' + (i === 0 ? 'Ink' : '') + '" style="background:' + c + '"></button>';
                    });
                    strip.innerHTML = html;
                    document.body.appendChild(strip);
                    strip.addEventListener('pointerdown', function (e) {
                        var b = e.target.closest('button');
                        if (!b) return;
                        e.preventDefault();
                        apply(b);
                    }, true);
                    return strip;
                }

                function show() {
                    var f = field();
                    if (!f) return;
                    var sel = window.getSelection();
                    if (!sel || !sel.rangeCount || sel.isCollapsed || !inside(sel.anchorNode)) return hide();
                    savedRange = sel.getRangeAt(0).cloneRange();
                    /* the strip stands just outside the field, above it when
                       there is room and below it when there is not: over the
                       words it would cover the line being worked on */
                    var r = f.getBoundingClientRect();
                    if (!r || !r.height) return;
                    var s = build();
                    s.style.display = 'flex';
                    var w = s.offsetWidth || 250, h = s.offsetHeight || 44;
                    var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
                    var y = r.top - h - 8;
                    if (y < 8) y = Math.min(r.bottom + 8, window.innerHeight - h - 8);
                    s.style.left = Math.round(x) + 'px';
                    s.style.top = Math.round(y) + 'px';
                    setToolsBack(true);
                    var bb = s.querySelector('[data-cmd="bold"]');
                    if (bb) { try { bb.classList.toggle('on', document.queryCommandState('bold')); } catch (e) { } }
                }

                function apply(btn) {
                    var f = field();
                    if (!f || !savedRange) return;
                    try { f.focus(); } catch (e) { }
                    try {
                        var sel = window.getSelection();
                        sel.removeAllRanges();
                        sel.addRange(savedRange);
                    } catch (e) { return; }
                    try {
                        if (btn.getAttribute('data-cmd') === 'bold') document.execCommand('bold', false, null);
                        else document.execCommand('foreColor', false, btn.getAttribute('data-color') || INK);
                    } catch (e) { }
                    f.dispatchEvent(new Event('input', { bubbles: true }));
                    try { savedRange = window.getSelection().getRangeAt(0).cloneRange(); } catch (e) { }
                    show();
                }

                document.addEventListener('selectionchange', function () {
                    clearTimeout(showTimer);
                    showTimer = setTimeout(show, 120);
                });
                document.addEventListener('pointerdown', function (e) {
                    if (strip && strip.contains(e.target)) return;
                    hide();
                }, true);
                document.addEventListener('scroll', function () { hide(); }, true);
            })();

            window.promptRichColor = function(targetId = 'welcome-msg-input') {
                const inp = document.createElement('input');
                inp.type = 'color';
                inp.value = '#ff4d6d';
                inp.onchange = (e) => execRich('foreColor', e.target.value, targetId);
                inp.click();
            };

            window.changeChatBackground = function () {
                const inp = document.createElement('input');
                inp.type = 'file';
                inp.accept = 'image/*';
                inp.onchange = async (e) => {
                    const f = e.target.files[0]; if(!f) return;
                    triggerGlobalLoading(true);
                    try {
                        const blob = await compressToBlob(f, 1200, 0.7);
                        const path = `chat_bg/${currentUser}/${Date.now()}.jpg`;
                        const url = await uploadToStorage(blob, path);
                        vaultState.chatBg = url;
                        try { localStorage.setItem('zk_chat_bg', url); } catch (err) {}
                        svDB();
                        const chatBody = document.getElementById('soul-chat-msgs');
                        if (chatBody) {
                            chatBody.style.backgroundImage = `url(${url})`;
                            chatBody.style.backgroundSize = 'cover';
                            chatBody.style.backgroundPosition = 'center';
                        }
                    } catch(e) { alert("Background upload failed"); }
                    finally { triggerGlobalLoading(false); }
                };
                inp.click();
            };

            window.clearChatBackground = function () {
                delete vaultState.chatBg;
                try { localStorage.removeItem('zk_chat_bg'); } catch (err) {}
                svDB();
                const chatBody = document.getElementById('soul-chat-msgs');
                if (chatBody) chatBody.style.backgroundImage = 'none';
            };

            async function compressToBlob(file, maxW = 800, qual = 0.7) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onerror = () => reject(new Error("File read error"));
                    reader.readAsDataURL(file);
                    reader.onload = (e) => {
                        const img = new Image();
                        img.onerror = () => reject(new Error("Image load error"));
                        img.src = e.target.result;
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            let w = img.width, h = img.height;
                            if (w > maxW) { h = (maxW / w) * h; w = maxW; }
                            canvas.width = w; canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            /* white first: a transparent picture turns black in JPEG */
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, w, h);
                            ctx.drawImage(img, 0, 0, w, h);
                            canvas.toBlob((blob) => {
                                if (blob) resolve(blob);
                                else reject(new Error("Blob creation failed"));
                            }, 'image/jpeg', qual);
                        };
                    };
                });
            }
            window.compressToBlob = compressToBlob;

            // GENERIC FILE BINDER (Refactored for Storage & Monetization)
            /* One balance per room, and its field names came from the room this
               code was first written in: side A read coins_yossif, side B read
               coins_marium. Every room made since keeps its coins in one of
               those and leaves the other absent - so a side-A customer holding
               100 coins was told they had none, and the floating trigger image
               and the cover could not be set at all. The side's own field still
               wins when it holds a number; the fallback is the room's real
               balance, and the spend takes from the same field the check read. */
            function coinFieldFor() {
                const sideKey = (currentUser === 'yossif' || currentSide === 'A') ? 'coins_yossif' : 'coins_marium';
                if (typeof vaultState[sideKey] === 'number') return sideKey;
                const fields = ['coins_yossif', 'coins_marium', 'coins'];
                for (let i = 0; i < fields.length; i++) {
                    if (typeof vaultState[fields[i]] === 'number') return fields[i];
                }
                return sideKey;
            }

            function bindFile(inputId, fileNameId, dbField, maxW, qual) {
                const inp = document.getElementById(inputId);
                const txt = document.getElementById(fileNameId);
                if (!inp) return;
                inp.onchange = async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;

                    // ★ Bypass Coins for Background, Mood, and Wallet images (free uploads)
                    const isFreeField = (dbField === 'bg' || dbField === 'moodImg' || dbField === 'c1b' || dbField === 'c2b' || dbField === 'chatBg');
                    if (!isFreeField) {
                        // Monetization Check for Branding/Images
                        const currentCoins = vaultState[coinFieldFor()] || 0;
                        if (!vaultState.firsts?.img && currentCoins < 50) {
                            alert("🔒 LOCKED! 50 Coins required for Branding Update 💰");
                            inp.value = '';
                            return;
                        }
                    }

                    if (txt) txt.innerText = file.name;
                    triggerGlobalLoading(true);
                    try {
                        const blob = await compressToBlob(file, maxW, qual);
                        const storagePath = `assets/${currentUser}/${dbField}_${Date.now()}.jpg`;
                        const url = await uploadToStorage(blob, storagePath);

                        // Consume First-Time or Coins (only for branding fields)
                        if (!isFreeField) {
                            if ((dbField === 'c' || dbField === 'float') && vaultState.firsts?.img) {
                                vaultState.firsts.img = false;
                            } else if (dbField === 'c' || dbField === 'float') {
                                const coinsKey = coinFieldFor();
                                vaultState[coinsKey] = Math.max(0, (vaultState[coinsKey] || 0) - 50);
                            }
                        }

                        vaultState[dbField] = url;
                        // the URL field that the Save buttons read has to carry the
                        // new image too, or the next Save writes an empty value over
                        // it and the wallpaper he just added disappears
                        const mirrorId = (dbField === 'moodImg') ? 'vaultState-emg' : ('vaultState-' + dbField);
                        const mirror = document.getElementById(mirrorId);
                        if (mirror) mirror.value = url;
                        // and the page repaints now: before this, the file name
                        // changed and nothing else did until a reload
                        try { if (window.buildUINow) window.buildUINow(); } catch (e) { /* paint on the next render */ }
                        svDB(); // Save & Sync
                    } catch (err) {
                        console.error("Upload error:", err);
                        alert("Secure Sync Failed. Please check connection.");
                    }
                    finally { triggerGlobalLoading(false); }
                };
            }

            // Branding (1000px, 0.7)
            bindFile('logo-file', 'logo-file-name', 'c', 1000, 0.7);
            bindFile('float-file', 'float-file-name', 'float', 1000, 0.7);

            // Wallet (800px, 0.7)
            bindFile('c1-file', 'c1-file-name', 'c1b', 800, 0.7);
            bindFile('c2-file', 'c2-file-name', 'c2b', 800, 0.7);

            // Design (1000px, 0.7)
            bindFile('bg-file', 'bg-file-name', 'bg', 1000, 0.7);

            // Mood (800px, 0.6)
            bindFile('mood-file', 'mood-file-name', 'moodImg', 800, 0.6);

            // GALLERY (Specific Logic)
            const btnAddGal = document.getElementById('btn-add-gal');
            const galFile = document.getElementById('gal-file');
            const galFileName = document.getElementById('gal-file-name');

            if (galFile) {
                galFile.onchange = (e) => {
                    if (e.target.files[0]) galFileName.innerText = e.target.files[0].name;
                };
            }

            if (btnAddGal) {
                btnAddGal.onclick = async () => {
                    const galUrlEl = document.getElementById('gal-url');
                    const urlVal = galUrlEl ? galUrlEl.value.trim() : "";
                    const file = galFile ? galFile.files[0] : null;
                    const capEl = document.getElementById('gal-cap');
                    const cap = capEl ? capEl.value.trim() : "";
                    const placeEl = document.getElementById('gal-place');
                    const place = placeEl ? placeEl.value.trim() : "";
                    const dateEl = document.getElementById('gal-date');
                    const date = dateEl ? dateEl.value.trim() : "";

                    if (!file && !urlVal) return alert("Please select a file or enter a URL!");
                    if (file && mediaTooBig(file)) return;

                    triggerGlobalLoading(true);
                    try {
                        let finalUrl = urlVal;
                        if (file) {
                            // Detect if video
                            if (file.type.startsWith('video/')) {
                                const path = `gallery/${currentUser}/vid_${Date.now()}.mp4`;
                                finalUrl = await uploadToStorage(file, path);
                            } else {
                                const blob = await compressToBlob(file, 800, 0.6);
                                const path = `gallery/${currentUser}/mem_${Date.now()}.jpg`;
                                finalUrl = await uploadToStorage(blob, path);
                            }
                        }

                        const itemObj = { url: finalUrl, cap: cap || "Saved Memory", at: Date.now() };
                        if (place) itemObj.place = place;
                        if (date) itemObj.date = date;
                        vaultState.g.push(itemObj);
                        if (capEl) capEl.value = '';
                        if (placeEl) placeEl.value = '';
                        if (dateEl) dateEl.value = '';
                        if (galUrlEl) galUrlEl.value = '';
                        if (galFile) galFile.value = '';
                        if (galFileName) galFileName.innerText = 'Click to Choose Media';
                        svDB();
                        renderAdminGallery();
                        buildUI();
                    } catch (e) {
                        console.error(e);
                        if (window.zkUploadNotice) window.zkUploadNotice('bad', window.zkUploadReason(e));
                        else alert('Upload Failed');
                    }
                    finally { triggerGlobalLoading(false); }
                };
            }


            // TINDER MATH SCRIPT (Ultra-Smooth 60-120fps Spring Swipe Engine)
            let _swpCleanup = null;
            function bSwp() {
                if (typeof _swpCleanup === 'function') {
                    _swpCleanup();
                    _swpCleanup = null;
                }
                let cx = 0, cy = 0, rawDy = 0, tk = null, nextCard = null, sx = 0, sy = 0, startTime = 0, lastX = 0, lastTime = 0, vx = 0, raf = null, isDragging = false, axisLocked = null, isAnimatingOut = false;
                const pc = document.getElementById('swipe-c');
                const cs = pc ? Array.from(pc.querySelectorAll('.scard')) : Array.from(document.querySelectorAll('.scard'));

                const layoutDeck = (animateBackCard = true) => {
                    const total = cs.length;
                    cs.forEach((el, i) => {
                        const r = (i % 2 === 0 ? 1 : -1) * ((i * 2) % 4 + 1.5);
                        el.dataset.r = r;
                        el.style.zIndex = i + 1;
                        if (!animateBackCard && i === 0) {
                            el.style.transition = 'none';
                        } else {
                            el.style.transition = '';
                        }
                        if (i === total - 1) {
                            el.style.transform = `translate3d(0, 0, 0) scale(1) rotate(${r}deg)`;
                            el.style.opacity = '1';
                        } else if (i === total - 2) {
                            el.style.transform = `translate3d(0, -16px, 0) scale(0.955) rotate(${r}deg)`;
                            el.style.opacity = '0.92';
                        } else {
                            el.style.transform = `translate3d(0, -32px, 0) scale(0.91) rotate(${r}deg)`;
                            el.style.opacity = '0.72';
                        }
                        if (!animateBackCard && i === 0) {
                            void el.offsetWidth;
                            requestAnimationFrame(() => { el.style.transition = ''; });
                        }
                    });
                };

                layoutDeck(true);

                cs.forEach((el, i) => {
                    el.onpointerdown = e => {
                        if (isAnimatingOut || i !== cs.length - 1) return;
                        if (e.button !== undefined && e.button !== 0) return;
                        tk = el;
                        nextCard = cs.length >= 2 ? cs[cs.length - 2] : null;
                        isDragging = true;
                        axisLocked = null;
                        cx = 0;
                        cy = 0;
                        rawDy = 0;
                        vx = 0;
                        sx = e.clientX || 0;
                        sy = e.clientY || 0;
                        lastX = sx;
                        startTime = performance.now();
                        lastTime = startTime;
                        tk.classList.add('moving');
                        if (nextCard) nextCard.classList.add('moving');
                        try { if (tk.setPointerCapture && e.pointerId !== undefined) tk.setPointerCapture(e.pointerId); } catch (err) {}
                        document.addEventListener('pointermove', dm, { passive: false });
                        document.addEventListener('pointerup', du, { passive: true });
                        document.addEventListener('pointercancel', du, { passive: true });
                    };
                });

                function dm(e) {
                    if (!tk || !isDragging) return;
                    const clientX = e.clientX !== undefined ? e.clientX : 0;
                    const clientY = e.clientY !== undefined ? e.clientY : 0;
                    const dx = clientX - sx;
                    const dy = clientY - sy;

                    if (!axisLocked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
                        axisLocked = Math.abs(dx) >= Math.abs(dy) * 0.85 ? 'x' : 'y';
                    }
                    if (axisLocked === 'y') {
                        du();
                        return;
                    }
                    if (axisLocked === 'x' && e.cancelable) {
                        e.preventDefault();
                    }

                    const now = performance.now();
                    const dt = Math.max(8, now - lastTime);
                    vx = (clientX - lastX) / dt;
                    lastX = clientX;
                    lastTime = now;
                    cx = dx;
                    rawDy = dy;
                    cy = dy * 0.25;

                    if (raf) cancelAnimationFrame(raf);
                    raf = requestAnimationFrame(() => {
                        if (!tk || !isDragging) return;
                        const r = parseFloat(tk.dataset.r || 0);
                        const progress = Math.min(1, Math.abs(cx) / 140);
                        const rot = cx * 0.048 + r * (1 - progress * 0.35);
                        tk.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${rot}deg)`;
                        tk.style.opacity = String(Math.max(0.55, 1 - progress * 0.25));

                        if (nextCard) {
                            const nr = parseFloat(nextCard.dataset.r || 0);
                            const scale = 0.955 + 0.045 * progress;
                            const ty = -16 * (1 - progress);
                            const op = 0.92 + 0.08 * progress;
                            nextCard.style.transform = `translate3d(0, ${ty}px, 0) scale(${scale}) rotate(${nr}deg)`;
                            nextCard.style.opacity = String(op);
                        }
                    });
                }

                function du() {
                    if (!tk) return;
                    isDragging = false;
                    document.removeEventListener('pointermove', dm);
                    document.removeEventListener('pointerup', du);
                    document.removeEventListener('pointercancel', du);
                    if (raf) cancelAnimationFrame(raf);
                    const cur = tk;
                    const nxt = nextCard;
                    tk = null;
                    nextCard = null;
                    cur.classList.remove('moving');
                    if (nxt) nxt.classList.remove('moving');

                    const elapsed = performance.now() - startTime;
                    const isQuickTap = !axisLocked && Math.abs(cx) < 8 && Math.abs(rawDy) < 10 && elapsed < 380;
                    const shouldSwipe = Math.abs(cx) > 68 || (Math.abs(vx) > 0.35 && Math.abs(cx) > 28);

                    if (isQuickTap) {
                        cur.classList.toggle('is-flipped');
                        if (navigator.vibrate) navigator.vibrate(6);
                        cx = 0; cy = 0; rawDy = 0; vx = 0;
                        return;
                    }

                    if (shouldSwipe && cs.length >= 2) {
                        cur.classList.remove('is-flipped');
                        isAnimatingOut = true;
                        const d = (Math.abs(cx) > 10 ? cx : vx) >= 0 ? 1 : -1;
                        const flyX = d * Math.max(380, window.innerWidth * 0.95);
                        const flyY = cy * 1.4 + 18;
                        cur.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
                        cur.style.transform = `translate3d(${flyX}px, ${flyY}px, 0) rotate(${d * 24}deg)`;
                        cur.style.opacity = '0';

                        if (nxt) {
                            const nr = parseFloat(nxt.dataset.r || 0);
                            nxt.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1)';
                            nxt.style.transform = `translate3d(0, 0, 0) scale(1) rotate(${nr}deg)`;
                            nxt.style.opacity = '1';
                        }

                        if (navigator.vibrate) navigator.vibrate(10);

                        setTimeout(() => {
                            if (pc && cur.parentNode === pc) {
                                cur.style.transition = 'none';
                                cur.style.opacity = '0';
                                cur.style.transform = 'translate3d(0, -32px, 0) scale(0.91)';
                                pc.insertBefore(cur, pc.firstChild);
                                void cur.offsetWidth;
                                bSwp();
                            }
                            isAnimatingOut = false;
                        }, 300);
                    } else {
                        const r = parseFloat(cur.dataset.r || 0);
                        cur.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
                        cur.style.transform = `translate3d(0, 0, 0) scale(1) rotate(${r}deg)`;
                        cur.style.opacity = '1';
                        if (nxt) {
                            const nr = parseFloat(nxt.dataset.r || 0);
                            nxt.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
                            nxt.style.transform = `translate3d(0, -16px, 0) scale(0.955) rotate(${nr}deg)`;
                            nxt.style.opacity = '0.92';
                        }
                    }
                    cx = 0;
                    cy = 0;
                    vx = 0;
                }

                _swpCleanup = () => {
                    document.removeEventListener('pointermove', dm);
                    document.removeEventListener('pointerup', du);
                    document.removeEventListener('pointercancel', du);
                    if (raf) cancelAnimationFrame(raf);
                };
            }

                        // JS PHYSICS (Optimized Draggable)
            function mkDrg(el) {
                let d = false, ox = 0, oy = 0, raf = null;
                el.onpointerdown = e => {
                    d = true;
                    el.classList.remove('pulse');
                    el.classList.add('actively-dragging');
                    const r = el.getBoundingClientRect();
                    ox = e.clientX - r.left;
                    oy = e.clientY - r.top;
                    if (navigator.vibrate) navigator.vibrate(5);
                };
                document.addEventListener('pointermove', e => {
                    if (!d) return;
                    if (raf) cancelAnimationFrame(raf);
                    raf = requestAnimationFrame(() => {
                        if (!d) return;
                        el.style.left = `${e.clientX - ox}px`;
                        el.style.top = `${e.clientY - oy}px`;
                    });
                });
                document.addEventListener('pointerup', () => {
                    if (d) {
                        d = false;
                        el.classList.remove('actively-dragging');
                        el.classList.add('pulse');
                        if (raf) cancelAnimationFrame(raf);
                    }
                });
            }
            const catW = document.getElementById('cat-w');
            if (catW) mkDrg(catW);

            // Drawer Execution
            const catWBtn = document.getElementById('cat-w');
            const jnd = document.getElementById('jn-d');
            const cjn = document.getElementById('c-jn');
            if (catWBtn && jnd) catWBtn.onclick = () => {
                if (!_journeyRendered) renderJourney(true);
                jnd.classList.add('open-l');
                document.body.classList.add('drawer-open');
                if (navigator.vibrate) navigator.vibrate(10);
            };
            if (cjn && jnd) cjn.onclick = () => {
                jnd.classList.remove('open-l');
                document.body.classList.remove('drawer-open');
            };

            const jnSecKey = document.getElementById('jn-sec-key');
            if (jnSecKey) {
                jnSecKey.onclick = () => {
                    const modal = document.getElementById('jn-capsule-modal');
                    if (modal) modal.style.display = 'flex';
                };
            }
            const cCapsule = document.getElementById('c-capsule');
            if (cCapsule) cCapsule.onclick = () => {
                const modal = document.getElementById('jn-capsule-modal');
                if (modal) modal.style.display = 'none';
            };

            const btnSealV2 = document.getElementById('btn-seal-v2');
            if (btnSealV2) {
                btnSealV2.onclick = async () => {
                    const text = document.getElementById('capsule-text-v2').value.trim();
                    const unlockAt = document.getElementById('capsule-date-v2').value;
                    if (!text || !unlockAt) return alert("Please fill in both fields! ❤️");

                    const unlockTime = new Date(unlockAt).getTime();
                    if (unlockTime <= Date.now()) return alert("Unlock time must be in the future! ⏳");

                    // This used to push to a top-level 'time_capsules' node. There is no
                    // rule for that node and the root is false, so the write was refused
                    // every time, and nothing read it anyway. It now goes where the vault
                    // keeps its capsules, in the shape the reader expects: addressed to
                    // the vault, marked with the side it is for.
                    const mySide = (currentSide === 'B') ? 'B' : 'A';
                    const receiverName = window.currentPartnerName || 'your partner';
                    triggerGlobalLoading(true);
                    try {
                        await push(ref(window.firebaseData, `users/${currentUser}/time_capsules`), {
                            senderID: currentUser,
                            senderSide: mySide,
                            receiverID: currentUser,
                            receiverSide: mySide === 'A' ? 'B' : 'A',
                            text: text,
                            unlockTime: unlockTime,
                            timestamp: Date.now(),
                            opened: false
                        });
                        document.getElementById('capsule-text-v2').value = '';
                        gs('jn-capsule-modal','display','none');
                        alert("Secret Heart Sealed! It will appear for " + receiverName + " 60s before it unlocks! 🔒❤️");
                    } catch (e) { alert("Sealing Failed"); }
                    finally { triggerGlobalLoading(false); }
                };
            }


            // SMART AI NOTES LOGIC 📝
            const aiN = document.getElementById('ai-note');
            if (aiN) {
                aiN.addEventListener('input', (e) => {
                    const v = e.target.value.toLowerCase();
                    const d = document.getElementById('ai-dot');
                    if (d) d.classList.remove('bg-green-400'); if (d) d.classList.add('bg-blue-500');

                    if (v.includes('cinema') || v.includes('movie')) mlUnlock('m-cin', 'bg-blue-400', 'text-white', 'shadow-[0_0_25px_rgba(96,165,250,0.6)]', '+150 XP');
                    if (v.includes('first kiss') || v.includes('kiss')) mlUnlock('m-kis', 'bg-red-400', 'text-white', 'shadow-[0_0_25px_rgba(248,113,113,0.6)]', '+400 XP');

                    clearTimeout(window.aiDot);
                    window.aiDot = setTimeout(() => { if (d) { d.classList.remove('bg-blue-500'); d.classList.add('bg-green-400'); } }, 500);
                });
            }

            function mlUnlock(id, bc, tc, sh, xpGain) {
                const el = document.getElementById(id);
                if (el && el.classList.contains('grayscale')) {
                    el.classList.remove('grayscale', 'opacity-60');
                    const iC = el.querySelector('.icon-c');
                    if (iC) {
                        iC.classList.remove('text-gray-400', 'bg-gray-100', 'shadow-inner');
                        const bca = bc.split(' '); iC.classList.add(...bca, tc, sh);
                    }
                    const tC = el.querySelector('.txt-c');
                    if (tC) { tC.classList.remove('text-gray-500'); tC.classList.add('text-gray-800'); }
                    if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
                }
            }

            // TARGETED GIFT BOT LOGIC (Dual-Account System) 🎁
            const gb = document.getElementById('g-bot');
            const gbIcon = document.getElementById('g-bot-icon');
            let gitT;

            function listenTimeCapsules() {
                if (currentUser === 'guest') return;
                onValue(ref(window.firebaseData, `users/${currentUser}/time_capsules`), snap => {
                    const capsules = snap.val() || {};
                    const now = Date.now();

                    // Find first unread capsule for ME where trigger time (unlock - 60s) has passed.
                    // "For me" means: this vault, the other side, and a real unlock time. A
                    // capsule with no unlockTime used to be compared as NaN, which is never
                    // true, so nothing ever appeared.
                    const mySideNow = (currentSide === 'B') ? 'B' : 'A';
                    const pendingId = Object.keys(capsules).find(id => {
                        const c = capsules[id];
                        if (!c || c.opened) return false;
                        if (c.receiverID !== currentUser) return false;
                        if (typeof c.unlockTime !== 'number') return false;
                        if (c.senderSide === mySideNow) return false;
                        if (c.receiverSide && c.receiverSide !== mySideNow) return false;
                        return now >= (c.unlockTime - 60000);
                    });

                    if (pendingId) {
                        const data = capsules[pendingId];
                        if (gb) gb.style.display = 'flex';

                        clearInterval(gitT);
                        gitT = setInterval(() => {
                            const curNow = Date.now();
                            const rem = data.unlockTime - curNow;
                            const s = Math.ceil(rem / 1000);
                            const timerEl = document.getElementById('g-timer');
                            if (timerEl) timerEl.innerText = Math.max(0, s);

                            // STAGE 1: 60s - 5s (Vibrate & Glow)
                            if (s <= 60 && s > 5) {
                                if (gb) gb.classList.add('vibrate-pink');
                            }

                            // STAGE 2: 5s - 0s (Dramatic Strobe & Intense Scale)
                            if (s <= 5 && s > 0) {
                                if (gb) {
                                    gb.classList.remove('vibrate-pink');
                                    gb.classList.add('intense-scale');
                                }
                                document.body.classList.add('strobe-active');
                            }

                            // STAGE 3: 0s (Unlock & 3D Reveal)
                            if (s <= 0) {
                                clearInterval(gitT);
                                document.body.classList.remove('strobe-active');
                                if (gb) {
                                    gb.classList.remove('intense-scale');
                                    if (gbIcon) gbIcon.innerText = '🔓';
                                }

                                const msgEl = document.getElementById('g-msg');
                                if (msgEl) {
                                    msgEl.innerHTML = `
                                    <div class="envelope-reveal flex flex-col items-center">
                                        <div class="text-[80px] mb-6 animate-bounce">💌</div>
                                        <span class='text-pink-600 font-black f-cur text-2xl block mb-6 md:animate-pulse'>A Secret for You...</span>
                                        <div class='bg-pink-50/90 backdrop-blur-sm md:backdrop-blur-md p-8 rounded-[40px] text-gray-800 italic font-bold border-2 border-white shadow-xl max-w-sm'>
                                            "${zkEsc(data.text)}"
                                        </div>
                                        <div class="text-[10px] text-gray-400 font-bold tracking-widest mt-6 uppercase text-center md:animate-pulse">💣 Self-destructs in 10s</div>
                                        <button onclick="markCapsuleOpened('${pendingId}')" class="mt-4 w-full bg-gradient-to-r from-red-400 to-red-600 text-white py-5 rounded-[30px] font-black text-sm uppercase tracking-widest shadow-2xl active:scale-95 transition-all">Close & Burn 🔥</button>
                                    </div>`;
                                }
                                // Auto-open the modal
                                const modal = document.getElementById('g-mod');
                                if (modal) modal.style.display = 'flex';
                                if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 500]);

                                // Auto delete after 10 seconds
                                window.capsuleTimeout = setTimeout(() => {
                                    if (document.getElementById('g-mod').style.display === 'flex') {
                                        markCapsuleOpened(pendingId);
                                    }
                                }, 10000);
                            }
                        }, 500);

                        // If user clicks the pulsing heart before it unlocks
                        if (gb) {
                            gb.onclick = () => {
                                const curNow = Date.now();
                                const s = Math.ceil((data.unlockTime - curNow) / 1000);
                                if (s <= 0) {
                                    const modal = document.getElementById('g-mod');
                                    if (modal) modal.style.display = 'flex';
                                } else {
                                    alert('🔒 Secret Heart is still sealed! Wait for the countdown. ⏳');
                                }
                            };
                        }
                    } else {
                        gb.classList.remove('neon-heart-glow');
                    }
                });
            }

            window.markCapsuleOpened = (id) => {
                if (window.firebaseData && currentUser !== 'guest') {
                    const capsulesRef = ref(window.firebaseData, `users/${currentUser}/time_capsules/${id}`);
                    remove(capsulesRef);
                }
                const modal = document.getElementById('g-mod');
                if (modal) modal.style.display = 'none';
                clearTimeout(window.capsuleTimeout);
            };




            // HAND-CODED PIXEL HEART TRAIL REPAIR
            let lastHeart = 0;
            const spawnHeart = (e) => {
                const now = Date.now();
                if (now - lastHeart < 50) return; // Throttle to 20fps max for hearts
                lastHeart = now;

                const h = document.createElement('div');
                h.innerHTML = '❤️';
                h.className = 'heart-particle';
                const x = e.clientX || (e.touches && e.touches[0].clientX);
                const y = e.clientY || (e.touches && e.touches[0].clientY);
                if (!x || !y) return;
                h.style.left = x + 'px';
                h.style.top = y + 'px';
                document.body.appendChild(h);
                setTimeout(() => h.remove(), 800);
            };




            // PREMIUM JOURNAL LOGIC 🖋️ (Auto-Save + Real-Time Cross-Partner Sync)
            const skh = document.getElementById('sk-h'), skd = document.getElementById('sk-d'), dcvs = document.getElementById('d-cvs'), dcx = dcvs ? dcvs.getContext('2d', { alpha: true }) : null;
            let brushColor = '#3b82f6', brushSize = 4;
            const JOURNAL_CLIENT_ID = 'tab_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
            let journalAutoSaveTimer = null;
            let journalLastLocalWriteAt = 0;
            let journalLogicalW = 350;
            let journalLogicalH = 400;
            let currentJournalFont = 'f-cur';
            let journalPageCleared = false;

            const getJournalVaultId = () => {
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID) {
                    const u = SanctuaryEngine.getActiveUID();
                    if (u && u !== 'undefined' && u !== 'null') return u;
                }
                return currentUser || 'guest';
            };

            const setJournalStatus = (msg, keepVisible = false) => {
                const el = document.getElementById('journal-sync-status');
                if (!el) return;
                el.innerText = msg;
                el.style.opacity = '1';
                if (!keepVisible) {
                    clearTimeout(el.__hideTimer);
                    el.__hideTimer = setTimeout(() => { el.style.opacity = '0'; }, 1800);
                }
            };

            const hasCanvasInk = (canvas) => {
                if (!canvas || !canvas.width || !canvas.height) return false;
                try {
                    const ctx = canvas.getContext('2d');
                    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                    for (let i = 3; i < data.length; i += 16) {
                        if (data[i] > 8) return true;
                    }
                } catch (e) {
                    return true;
                }
                return false;
            };

            const exportCanvasFallbackDataUrl = (canvas) => {
                try {
                    const tmp = document.createElement('canvas');
                    const maxW = 560;
                    const ratio = canvas.width > maxW ? (maxW / canvas.width) : 1;
                    tmp.width = Math.max(1, Math.round(canvas.width * ratio));
                    tmp.height = Math.max(1, Math.round(canvas.height * ratio));
                    const tctx = tmp.getContext('2d');
                    tctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
                    return tmp.toDataURL('image/png');
                } catch (e) {
                    return '';
                }
            };

            const drawImageOntoJournal = (src) => {
                if (!dcvs || !dcx) return;
                if (!src) {
                    dcx.save();
                    dcx.setTransform(1, 0, 0, 1, 0, 0);
                    dcx.clearRect(0, 0, dcvs.width, dcvs.height);
                    dcx.restore();
                    return;
                }
                const img = new Image();
                if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
                img.onload = () => {
                    dcx.save();
                    dcx.setTransform(1, 0, 0, 1, 0, 0);
                    dcx.clearRect(0, 0, dcvs.width, dcvs.height);
                    dcx.drawImage(img, 0, 0, dcvs.width, dcvs.height);
                    dcx.restore();
                };
                img.onerror = () => {
                    // Retry without crossOrigin only for display if CORS blocked
                    if (img.crossOrigin) {
                        const fallbackImg = new Image();
                        fallbackImg.onload = () => {
                            dcx.save();
                            dcx.setTransform(1, 0, 0, 1, 0, 0);
                            dcx.clearRect(0, 0, dcvs.width, dcvs.height);
                            dcx.drawImage(fallbackImg, 0, 0, dcvs.width, dcvs.height);
                            dcx.restore();
                        };
                        fallbackImg.src = src;
                    }
                };
                img.src = src;
            };

            const ensureJournalCanvasSize = () => {
                if (!dcvs || !dcx) return;
                const nw = dcvs.offsetWidth;
                const nh = dcvs.offsetHeight;
                if (!nw || !nh || nw < 40 || nh < 40) return;
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const targetW = Math.round(nw * dpr);
                const targetH = Math.round(nh * dpr);
                journalLogicalW = nw;
                journalLogicalH = nh;
                if (dcvs.width !== targetW || dcvs.height !== targetH) {
                    let snapshot = '';
                    if (dcvs.width > 0 && dcvs.height > 0 && hasCanvasInk(dcvs)) {
                        try { snapshot = dcvs.toDataURL('image/png'); } catch (e) {}
                    }
                    dcvs.width = targetW;
                    dcvs.height = targetH;
                    dcx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    if (snapshot) drawImageOntoJournal(snapshot);
                } else {
                    dcx.setTransform(dpr, 0, 0, dpr, 0, 0);
                }
                dcx.lineWidth = brushSize;
                dcx.lineCap = 'round';
                dcx.lineJoin = 'round';
                dcx.strokeStyle = brushColor;
            };

            document.querySelectorAll('.pen-color').forEach(p => {
                p.onclick = () => {
                    document.querySelectorAll('.pen-color').forEach(x => x.classList.remove('active'));
                    p.classList.add('active');
                    brushColor = p.dataset.color;
                    if (dcx) dcx.strokeStyle = brushColor;
                };
            });

            const penSizeEl = document.getElementById('pen-size');
            if (penSizeEl) {
                penSizeEl.oninput = e => { brushSize = e.target.value; if (dcx) dcx.lineWidth = brushSize; };
            }

            let journalPage = 1;
            let journalMode = 'draw';
            const jMain = document.getElementById('journal-main');
            const jType = document.getElementById('journal-typearea');
            const jSidebar = document.getElementById('js-font-sidebar');
            const jPageNum = document.getElementById('journal-page-num');

            const scheduleJournalAutoSave = (delayMs = 700) => {
                clearTimeout(journalAutoSaveTimer);
                journalAutoSaveTimer = setTimeout(() => {
                    saveJournalData(true);
                }, delayMs);
            };

            if (jType) {
                jType.addEventListener('input', () => {
                    journalPageCleared = false;
                    setJournalStatus('Editing...', true);
                    scheduleJournalAutoSave(750);
                });
            }

            window.setJournalMode = function (mode) {
                journalMode = mode;
                if (mode === 'draw') {
                    jMain.classList.remove('type-mode');
                    jMain.classList.add('draw-mode');
                    document.getElementById('tab-draw').classList.add('active');
                    document.getElementById('tab-type').classList.remove('active');
                    jSidebar.classList.remove('visible');
                } else {
                    jMain.classList.remove('draw-mode');
                    jMain.classList.add('type-mode');
                    document.getElementById('tab-draw').classList.remove('active');
                    document.getElementById('tab-type').classList.add('active');
                    jSidebar.classList.add('visible');
                    if (jType) jType.focus();
                }
            };

            window.setJournalFont = function (fontClass, skipSave = false) {
                currentJournalFont = fontClass || 'f-cur';
                if (jType) {
                    jType.classList.remove('f-cur', 'f-ser', 'f-nun', 'f-ms', 'f-lb', 'f-amiri', 'f-cairo');
                    jType.classList.add(currentJournalFont);
                }
                document.querySelectorAll('.font-btn').forEach(btn => btn.classList.remove('active'));
                const target = document.querySelector(`.font-btn[onclick*="${currentJournalFont}"]`);
                if (target) target.classList.add('active');
                if (!skipSave) scheduleJournalAutoSave(450);
            };

            window.changeJournalPage = async function (delta) {
                clearTimeout(journalAutoSaveTimer);
                await saveJournalData(true);

                journalPage = Math.max(1, journalPage + delta);
                journalPageCleared = false;
                if (jPageNum) jPageNum.innerText = `Page ${journalPage}`;

                if (dcvs && dcx) {
                    dcx.save();
                    dcx.setTransform(1, 0, 0, 1, 0, 0);
                    dcx.clearRect(0, 0, dcvs.width, dcvs.height);
                    dcx.restore();
                }
                if (jType) jType.value = '';

                loadJournalData();
            };

            async function saveJournalData(silent = false) {
                if (!dcvs || !jType) return;
                const vaultId = getJournalVaultId();
                const typeData = jType.value || '';
                const hasInk = hasCanvasInk(dcvs);
                let drawValue = '';

                if (!silent) setJournalStatus('Saving...', true);

                if (hasInk) {
                    journalPageCleared = false;
                    const fallbackData = exportCanvasFallbackDataUrl(dcvs);
                    drawValue = fallbackData;
                    try {
                        const drawBlob = await new Promise(resolve => dcvs.toBlob(resolve, 'image/png'));
                        if (drawBlob && drawBlob.size > 100 && typeof uploadToStorage === 'function') {
                            const path = `sketchbook/${vaultId}/page_${journalPage}_${Date.now()}.png`;
                            const cloudUrl = await Promise.race([
                                uploadToStorage(drawBlob, path),
                                new Promise((_, rej) => setTimeout(() => rej(new Error('Upload timeout')), 9000))
                            ]);
                            if (cloudUrl) drawValue = cloudUrl;
                        }
                    } catch (e) {
                        console.warn("Sketchbook cloud upload fallback to inline image:", e?.message || e);
                    }
                }

                // Local Backup (scoped per vaultId + legacy fallback)
                try {
                    localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_draw`, drawValue);
                    localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_type`, typeData);
                    localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_font`, currentJournalFont);
                } catch (e) {}

                // Firebase Sync
                if (window.firebaseData && vaultId && vaultId !== 'guest') {
                    try {
                        if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                            await SanctuaryEngine.ensureAuth(vaultId);
                        }
                        const nowTs = Date.now();
                        journalLastLocalWriteAt = nowTs;
                        const payload = {
                            type: typeData,
                            draw: hasInk ? drawValue : '',
                            font: currentJournalFont,
                            updatedAt: nowTs,
                            lastEditor: window.currentSide || currentSide || currentUser,
                            lastEditorTabId: JOURNAL_CLIENT_ID
                        };
                        /* The page and its copy are written together, so a
                           save either leaves both or neither. Without the
                           module (a cached page, an older copy) this is the
                           same plain set it has always been. */
                        if (window.zkJournalVersions && window.zkJournalVersions.savePayload) {
                            await window.zkJournalVersions.savePayload(vaultId, journalPage, payload);
                        } else {
                            await window.firebaseData.ref(`users/${vaultId}/journal/page_${journalPage}`).set(payload);
                        }
                        /* The page also used to be copied to
                           cards/<vault>/journal, which the rules refuse: cards/
                           is the public card row keyed by a card token, and a
                           vault folder is not one. The copy was refused on
                           every single save - a permission_denied in the
                           console each time, over a copy nothing reads. The
                           page's home is users/, and that write is above. */
                        setJournalStatus('Saved ✓');
                    } catch (fbErr) {
                        console.warn('Journal Firebase save failed:', fbErr?.message || fbErr);
                        setJournalStatus('Saved locally');
                    }
                } else {
                    setJournalStatus('Saved locally');
                }

                // Gamification: Smart Missions
                if (typeData && typeData.trim() !== '') {
                    vaultState.m = vaultState.m || {};
                    let unlockedCoins = 0;
                    let completedTitles = [];
                    const lowerText = typeData.toLowerCase();

                    const aliases = {
                        "Movie Night": ["cinema", "movie", "film"],
                        "Coffee Date": ["coffee", "cafe", "starbucks"],
                        "Pizza Night": ["pizza"],
                        "Sushi Date": ["sushi"],
                        "First Date": ["first date"],
                        "Sunset Walk": ["sunset", "walk"],
                        "Late Night Talk": ["late night", "stayed up"],
                        "Shopping Spree": ["shopping", "mall"]
                    };

                    MISSIONS.forEach((mission, idx) => {
                        if (!vaultState.m[idx]) {
                            let matchText = [mission.t.toLowerCase()];
                            if (aliases[mission.t]) {
                                matchText = matchText.concat(aliases[mission.t]);
                            }

                            const matched = matchText.some(keyword => lowerText.includes(keyword));

                            if (matched) {
                                vaultState.m[idx] = true;
                                unlockedCoins += 5;
                                completedTitles.push(mission.t);
                            }
                        }
                    });

                    if (unlockedCoins > 0) {
                        const coinsKey = coinFieldFor();
                        vaultState[coinsKey] = (vaultState[coinsKey] || 0) + unlockedCoins;
                        svDB();

                        const titlesStr = completedTitles.join(', ');
                        setTimeout(() => alert(`🎉 Missions Accomplished: ${titlesStr}!\nYou earned 🪙 ${unlockedCoins} coins!`), 800);

                        const shopCoins = document.getElementById('u-shop-coins');
                        if (shopCoins) shopCoins.innerText = vaultState[coinsKey];

                        const profileCoins = document.getElementById('marium-coins');
                        if (profileCoins) profileCoins.innerText = (vaultState[coinFieldFor()] || 0) + " 🪙";

                        if (typeof renderM === 'function') renderM();
                    }
                }

                const sync = document.getElementById('sync-indicator');
                if (sync) {
                    sync.style.opacity = '1';
                    setTimeout(() => sync.style.opacity = '0', 1500);
                }
            }

            let journalListenerRefs = [];
            function detachJournalListeners() {
                journalListenerRefs.forEach(({ r, cb }) => {
                    try { r.off('value', cb); } catch (e) {}
                });
                journalListenerRefs = [];
            }

            function applyJournalLocalFallback(vaultId) {
                const localDraw = localStorage.getItem(`zk_journal_v2_${vaultId}_p${journalPage}_draw`)
                    || localStorage.getItem(`zk_journal_v2_${journalPage}_draw`);
                const localType = localStorage.getItem(`zk_journal_v2_${vaultId}_p${journalPage}_type`)
                    || localStorage.getItem(`zk_journal_v2_${journalPage}_type`);
                const localFont = localStorage.getItem(`zk_journal_v2_${vaultId}_p${journalPage}_font`);
                if (localFont) window.setJournalFont(localFont, true);
                if (localDraw) drawImageOntoJournal(localDraw);
                if (localType !== null && jType && document.activeElement !== jType) jType.value = localType;
            }

            /* The room still listens on the old cards/<id>/ paths, for data that
               predates the move to users/<id>/. The database rules only open
               those paths to the email stored on the card record itself, so on
               any vault made since - and for the partner on every vault - each
               of those listeners answers permission_denied. That is expected,
               not a fault, and three of them on every load buried the real
               failures in the console. A denial on a legacy path is a quiet
               note now; anything else still shouts. */
            window.zkLegacyCardsErr = function (label) {
                return function (err) {
                    const m = (err && err.message) || '';
                    if (/permission_denied/.test(m)) {
                        console.debug('legacy cards/ ' + label + ' is not readable for this account (expected)');
                        return;
                    }
                    console.warn(label + ' listener error:', m);
                };
            };

            function loadJournalData() {
                const vaultId = getJournalVaultId();
                if (!window.firebaseData || !vaultId || vaultId === 'guest') {
                    applyJournalLocalFallback(vaultId);
                    return;
                }

                detachJournalListeners();
                let latestSnapTs = 0;

                const attach = () => {
                    const paths = [`users/${vaultId}/journal/page_${journalPage}`, `cards/${vaultId}/journal/page_${journalPage}`];
                    paths.forEach(p => {
                        const r = window.firebaseData.ref(p);
                        const cb = snap => {
                            const data = snap.val();
                            if (!data) {
                                if (latestSnapTs === 0) applyJournalLocalFallback(vaultId);
                                return;
                            }
                            const snapTs = data.updatedAt || 1;
                            if (snapTs < latestSnapTs) return;

                            const isOwnRecentEcho = (data.lastEditorTabId === JOURNAL_CLIENT_ID)
                                && Math.abs(snapTs - journalLastLocalWriteAt) < 4000;
                            if (isOwnRecentEcho) return;

                            latestSnapTs = snapTs;

                            if (data.font) window.setJournalFont(data.font, true);
                            if (data.draw) {
                                drawImageOntoJournal(data.draw);
                            } else {
                                drawImageOntoJournal('');
                            }
                            if (data.type !== undefined && jType && document.activeElement !== jType) {
                                jType.value = data.type;
                            }

                            try {
                                localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_draw`, data.draw || '');
                                localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_type`, data.type || '');
                                if (data.font) localStorage.setItem(`zk_journal_v2_${vaultId}_p${journalPage}_font`, data.font);
                            } catch (e) {}
                        };
                        const legacyPath = p.indexOf('cards/') === 0;
                        r.on('value', cb, legacyPath ? window.zkLegacyCardsErr('Journal') : (err => console.warn('Journal listener error:', err?.message)));
                        journalListenerRefs.push({ r, cb });
                    });
                };

                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                    SanctuaryEngine.ensureAuth(vaultId).then(attach).catch(attach);
                } else {
                    attach();
                }
            }

            window.loadJournalData = loadJournalData;

            // Hook into sketchbook opening
            if (skh) {
                skh.onclick = () => {
                    skd.classList.add('open-r');
                    document.body.classList.add('drawer-open');
                    if (navigator.vibrate) navigator.vibrate(10);
                    setTimeout(() => {
                        ensureJournalCanvasSize();
                        loadJournalData();
                    }, 360);
                };
            }

            const cSk = document.getElementById('c-sk');
            if (cSk) cSk.onclick = async () => {
                clearTimeout(journalAutoSaveTimer);
                await saveJournalData(true);
                skd.classList.remove('open-r');
                document.body.classList.remove('drawer-open');
            };

            const bSsk = document.getElementById('b-ssk');
            if (bSsk) bSsk.onclick = async () => {
                clearTimeout(journalAutoSaveTimer);
                bSsk.disabled = true;
                const origLabel = bSsk.innerText;
                bSsk.innerText = 'Saving...';
                await saveJournalData(false);
                bSsk.innerText = 'Saved ✓';
                setTimeout(() => {
                    bSsk.disabled = false;
                    bSsk.innerText = origLabel;
                    if (skd) {
                        skd.classList.remove('open-r');
                        document.body.classList.remove('drawer-open');
                    }
                }, 350);
            };

            let pt = false;
            const gP = (e, r) => (e.touches && e.touches.length > 0) ? { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top } : { x: e.clientX - r.left, y: e.clientY - r.top };

            const downH = e => {
                if (journalMode !== 'draw') return;
                ensureJournalCanvasSize();
                pt = true;
                journalPageCleared = false;
                dcx.beginPath();
                const r = dcvs.getBoundingClientRect();
                const p = gP(e, r);
                dcx.moveTo(p.x, p.y);
                dcx.lineTo(p.x + 0.01, p.y + 0.01);
                dcx.stroke();
            };
            const moveH = e => {
                if (!pt || journalMode !== 'draw') return;
                if (e.cancelable) e.preventDefault();
                const r = dcvs.getBoundingClientRect(), p = gP(e, r);
                dcx.lineTo(p.x, p.y);
                dcx.stroke();
            };
            const upH = () => {
                if (pt) {
                    dcx.closePath();
                    setJournalStatus('Drawing...', true);
                    scheduleJournalAutoSave(900);
                }
                pt = false;
            };

            if (dcvs) {
                dcvs.style.touchAction = 'none';
                dcvs.addEventListener('pointerdown', e => {
                    if (e.cancelable) e.preventDefault();
                    if (dcvs.setPointerCapture) {
                        try { dcvs.setPointerCapture(e.pointerId); } catch(err){}
                    }
                    downH(e);
                }, { passive: false });
                dcvs.addEventListener('pointermove', e => {
                    if (pt && e.cancelable) e.preventDefault();
                    moveH(e);
                }, { passive: false });
                dcvs.addEventListener('pointerup', e => {
                    if (dcvs.releasePointerCapture && e.pointerId) {
                        try { dcvs.releasePointerCapture(e.pointerId); } catch(err){}
                    }
                    upH(e);
                }, { passive: false });
                dcvs.addEventListener('pointercancel', upH, { passive: false });

                // Touch fallback only when PointerEvents are unavailable
                if (!window.PointerEvent) {
                    dcvs.addEventListener('touchstart', e => {
                        if (e.cancelable) e.preventDefault();
                        downH(e);
                    }, { passive: false });
                    dcvs.addEventListener('touchmove', e => {
                        if (e.cancelable) e.preventDefault();
                        moveH(e);
                    }, { passive: false });
                    dcvs.addEventListener('touchend', e => {
                        if (e.cancelable) e.preventDefault();
                        upH();
                    }, { passive: false });
                }
            }

            const bCsk = document.getElementById('b-csk');
            if (bCsk) bCsk.onclick = async () => {
                if ((window.zkAsk||function(e){return confirm(e)})('Clear this page?', 'نفضّي الصفحة دي؟')) {
                    journalPageCleared = true;
                    if (dcvs && dcx) {
                        dcx.save();
                        dcx.setTransform(1, 0, 0, 1, 0, 0);
                        dcx.clearRect(0, 0, dcvs.width, dcvs.height);
                        dcx.restore();
                    }
                    if (jType) jType.value = '';
                    await saveJournalData(false);
                }
            };

            function listenPeaceTreaty() {
                if (!window.firebaseData) return;
                const partner = (currentUser === 'yossif' || currentSide === 'A') ? 'marium' : 'yossif';
                onValue(ref(window.firebaseData, 'peace_treaty/' + partner), snap => {
                    const data = snap.val();
                    const partnerText = document.getElementById('partner-mood-reason');
                    if (partnerText) {
                        if (data && data.reason) {
                            partnerText.value = data.reason;
                            document.getElementById('partner-heart-label').innerText = data.mood + " Partner's Heart";
                        } else {
                            partnerText.value = "";
                            partnerText.placeholder = "Partner is at peace... 🕊️";
                            document.getElementById('partner-heart-label').innerText = "Partner's Heart";
                        }
                    }
                });
            }

            // EMERGENCY 🚨
            const emd = document.getElementById('o-emg');
            const btnEmg = document.getElementById('btn-emg');
            if (btnEmg) btnEmg.onclick = () => {
                if (emd) {
                    if (!document.body.classList.contains('scroll-locked')) {
                        window.lastScrollY = window.scrollY;
                    }
                    closeAllOverlays();
                    emd.classList.add('active');
                    document.body.classList.add('scroll-locked');
                    document.body.style.top = `-${window.lastScrollY}px`;
                    listenPeaceTreaty();
                    listenReconciliation();
                }
            };

            const cEmg = document.getElementById('c-emg');
            if (cEmg) cEmg.onclick = () => {
                closeAllOverlays();
            };

            // PEACE TREATY / MOOD Logic
            let selectedMoodEmoji = '😊';
            window.selectMood = function (el, emoji) {
                selectedMoodEmoji = emoji;
                document.querySelectorAll('.mood-emoji').forEach(e => e.classList.remove('active'));
                el.classList.add('active');
            };

            const bHug = document.getElementById('b-hug');
            if (bHug) bHug.onclick = () => {
                const myReason = document.getElementById('my-mood-reason').value.trim();
                if (navigator.vibrate) navigator.vibrate([100, 50, 200, 50, 400]);

                if (window.firebaseData) {
                    const moodRef = ref(window.firebaseData, 'peace_treaty/' + currentUser);
                    set(moodRef, {
                        mood: selectedMoodEmoji,
                        reason: myReason || "I just need a hug...",
                        timestamp: Date.now()
                    });

                    const partner = (currentUser === 'yossif' || currentSide === 'A') ? 'marium' : 'yossif';
                    removeRef(ref(window.firebaseData, 'peace_treaty/' + partner));
                    removeRef(ref(window.firebaseData, 'peace_treaty/' + currentUser));
                }

                if (emd) emd.style.display = 'none';
                document.body.style.overflow = '';
                fxGo();
                setTimeout(() => alert("Peace Treaty Signed! Sending you a virtual hug 🫂💙"), 500);
            };

            // RECONCILIATION MESSAGE BOARD
            /* The master's own board had no path. It wrote to a root node called
               reconciliation_board, database.rules.json has no rule for that root,
               and the root is .write false, so every message the master typed came
               back refused and nothing said so. The board belongs to a vault, and
               the master is looking at one vault when this board is on screen, so
               the master writes where the partners write: inside that vault's
               folder, which the rules already cover for the master. */
            function zkReconFolder() {
                var f = '';
                try { f = sessionStorage.getItem('zekra_master_view_uid') || ''; } catch (e) { f = ''; }
                f = String(f || '');
                if (!f || f === 'undefined' || f === 'null') return '';
                return f;
            }
            function zkReconPath() {
                if (currentRole !== 'master') return `users/${currentUser}/reconciliation_board`;
                var folder = zkReconFolder();
                return folder ? `users/${folder}/reconciliation_board` : '';
            }
            window.zkReconSay = function (msg) {
                var el = document.getElementById('recon-status');
                if (!el) return;
                el.textContent = msg || '';
                el.style.display = msg ? 'block' : 'none';
            };
            function listenReconciliation() {
                if (!window.firebaseData || (currentUser === 'guest' && currentRole !== 'master')) return;
                const path = zkReconPath();
                const reconList = document.getElementById('recon-msg-list');
                if (!reconList) return;
                if (!path) {
                    reconList.innerHTML = '<p class="text-[11px] opacity-60">Open a vault first: the board belongs to that vault.</p>';
                    return;
                }

                onValue(ref(window.firebaseData, path), snap => {
                    const data = snap.val();
                    reconList.innerHTML = '';
                    if (data) {
                        Object.values(data).sort((a, b) => a.ts - b.ts).forEach(m => {
                            const isMine = m.side === currentSide || m.u === currentSide;
                            const div = document.createElement('div');
                            div.className = `p-3 rounded-2xl mb-2 text-sm font-bold ${isMine ? 'bg-blue-50 text-blue-600 self-end ml-10' : 'bg-pink-50 text-pink-600 self-start mr-10'}`;
                            div.innerHTML = `<span class="text-[9px] uppercase block opacity-50 mb-1">${zkEsc(m.displayName || m.u)}</span>${zkEsc(m.t)}`;
                            reconList.appendChild(div);
                        });
                        reconList.scrollTop = reconList.scrollHeight;
                    }
                });
            }

            /* A message that could not be saved used to vanish: the box was
               cleared at once and the refusal never reached the screen. The words
               now stay in the box until the write says it landed. */
            window.sendReconMsg = function () {
                const input = document.getElementById('recon-input');
                const text = input.value.trim();
                if (!text || !window.firebaseData || (currentUser === 'guest' && currentRole !== 'master')) return;
                const path = zkReconPath();
                if (!path) {
                    window.zkReconSay('Open a vault first: the board belongs to that vault.');
                    return;
                }

                input.value = '';
                window.zkReconSay('');
                Promise.resolve(push(ref(window.firebaseData, path), {
                    t: text,
                    u: currentUser || 'guest',
                    side: currentSide,
                    displayName: currentDisplayName,
                    ts: Date.now()
                })).catch(function (e) {
                    input.value = text;
                    window.zkReconSay('Not saved: ' + ((e && e.message) || 'the vault refused the write') + '. Your words are still in the box.');
                });
            };

            // ✅ FIX 1: CANVAS - Fixed internal resolution prevents GPU memory leak / black screen
            const FX_W = 480, FX_H = 854; // Fixed internal canvas resolution (no resize on every call)
            const fxc = document.getElementById('anim-cvs');
            fxc.width = FX_W; fxc.height = FX_H;
            fxc.style.width = '100vw'; fxc.style.height = '100vh';
            const fxctx = fxc.getContext('2d', { desynchronized: true, alpha: true });
            let pA = [];
            let fxRunning = false;
            let fxAnimId = null;

            function fxGo() {
                if (window.ZEKRA_IS_MOBILE) return;
                // Push new particles; do NOT resize canvas (that causes GPU flush/black screen)
                const cx = FX_W / 2, cy = FX_H / 2;
                const count = window.ZEKRA_LOW_POWER ? 25 : 80;
                for (let i = 0; i < count; i++) pA.push({
                    x: cx, y: cy,
                    vx: (Math.random() - 0.5) * 18,
                    vy: (Math.random() - 1) * 18,
                    s: Math.random() * 12 + 4,
                    c: ['#ffb6c1','#db2777','#93c5fd','#c084fc'][Math.floor(Math.random() * 4)],
                    a: 0, va: (Math.random() - 0.5) * 12
                });
                if (fxRunning) return; // Guard: never stack loops
                fxRunning = true;

                function a() {
                    fxctx.clearRect(0, 0, FX_W, FX_H); // Always clear full internal res
                    if (pA.length === 0) {
                        fxRunning = false;
                        fxAnimId = null;
                        return;
                    }
                    for (let i = pA.length - 1; i >= 0; i--) {
                        const p = pA[i];
                        fxctx.save();
                        fxctx.translate(p.x, p.y);
                        fxctx.rotate(p.a * Math.PI / 180);
                        fxctx.fillStyle = p.c;
                        fxctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
                        fxctx.restore();
                        p.x += p.vx; p.y += p.vy; p.vy += 0.6; p.a += p.va;
                        if (p.y > FX_H + 20) { pA.splice(i, 1); }
                    }
                    fxAnimId = requestAnimationFrame(a);
                }
                a();
            }

            // HEARTS & TRAILS
            const bc = document.getElementById('bg-cvs');
            if (bc && !window.ZEKRA_IS_MOBILE) {
                for (let i = 0; i < 15; i++) {
                    const h = document.createElement('img');
                    h.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><path d='M2,6 L2,8 L0,8 L0,12 L2,12 L2,14 L4,14 L4,16 L6,16 L6,18 L10,18 L10,16 L12,16 L12,14 L14,14 L14,12 L16,12 L16,8 L14,8 L14,6 L12,6 L12,4 L10,4 L10,2 L6,2 L6,4 L4,4 L4,6 Z' fill='%23ffb6c1'/></svg>";
                    h.className = 'bg-heart';
                    h.style.left = `${Math.random() * 100}vw`;
                    h.style.top = `${Math.random() * 100}vh`;
                    h.style.width = `${Math.random() * 25 + 10}px`;
                    bc.appendChild(h);
                }
            }

            // ✅ FIX 1b: TRAIL CANVAS - Fixed resolution, single loop guard
            const TRX_W = 480, TRX_H = 854;
            let trxRunning = false;
            let trxAnimId = null;
            let trxCtx = null;
            let tA = [];

            function trx() {
                if (window.ZEKRA_IS_MOBILE) return;
                const tc = document.getElementById('trail-cvs');
                if (!tc) return;
                if (!trxCtx) {
                    tc.width = TRX_W; tc.height = TRX_H;
                    tc.style.width = '100vw'; tc.style.height = '100vh';
                    trxCtx = tc.getContext('2d', { desynchronized: true, alpha: true });
                }
                if (trxRunning) return; // Guard: never stack loops
                trxRunning = true;

                function a() {
                    trxCtx.clearRect(0, 0, TRX_W, TRX_H);
                    if (vaultState.t) {
                        for (let i = tA.length - 1; i >= 0; i--) {
                            const t = tA[i];
                            trxCtx.beginPath();
                            trxCtx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
                            trxCtx.fillStyle = `rgba(255,105,180,${t.o})`;
                            trxCtx.fill();
                            t.r -= 0.3; t.o -= 0.05;
                            if (t.o <= 0) { tA.splice(i, 1); }
                        }
                    }
                    if (!vaultState.t && tA.length === 0) {
                        trxRunning = false;
                        trxAnimId = null;
                        return;
                    }
                    trxAnimId = requestAnimationFrame(a);
                }
                a();
            }



            // ADMIN PANEL INJECTION
            const tbtns = document.querySelectorAll('.t-btn');
            tbtns.forEach(b => {
                b.onclick = () => {
                    // Secondary Security check for Tab 9 (Secret Messages)
                    if (b.dataset.t === '9') {
                        if (SanctuaryEngine.isMaster()) {
                            // MASTER BYPASS: Grant immediate access to secret logs/messages
                            document.querySelectorAll('.t-btn').forEach(x => x.classList.remove('t-act'));
                            document.querySelectorAll('.t-pan').forEach(x => x.classList.remove('p-act'));
                            b.classList.add('t-act');
                            const pan9 = document.getElementById('tp-9');
                            if (pan9) pan9.classList.add('p-act');
                            return;
                        }
                        window.keypadTarget = 'secret';
                        const keypad = document.getElementById('keypad-overlay');
                        if (keypad) {
                            closeAllOverlays();
                            keypad.classList.add('active');
                        }
                        return;
                    }
                    document.querySelectorAll('.t-btn').forEach(x => x.classList.remove('t-act'));
                    document.querySelectorAll('.t-pan').forEach(x => x.classList.remove('p-act'));
                    b.classList.add('t-act');
                    const targetPan = document.getElementById('tp-' + b.dataset.t);
                    if (targetPan) targetPan.classList.add('p-act');
                    if (b.dataset.t === 'order' && typeof window.renderSectionOrderAdminUI === 'function') {
                        window.renderSectionOrderAdminUI(true);
                    }
                    if (b.dataset.t === '4' && typeof renderAdminGallery === 'function') {
                        renderAdminGallery();
                    }
                };
            });


            const adminPanel = document.getElementById('admin-panel');
            const zekraLogo = document.getElementById('zekra-logo');

            window.openPinPrompt = function() {
                if (SanctuaryEngine.isMaster()) {
                    openAdminSheet();
                } else {
                    window.keypadTarget = 'admin';
                    const keypad = document.getElementById('keypad-overlay');
                    if (keypad) {
                        closeAllOverlays();
                        keypad.classList.add('active');
                    }
                }
            };
            function openPinPrompt() {
                window.openPinPrompt();
            }

            // ── Master Key keypad ────────────────────────────────────────────────
            // The 4-dot pad had no handler at all, so every key was dead. It now
            // collects 4 digits and checks them against the passcode this vault's
            // signed-in user logs in with.
            window.__masterKeyBuf = '';
            window.renderMasterKeyDots = function () {
                document.querySelectorAll('#keypad-overlay .key-dot').forEach(function (dot, i) {
                    if (i < window.__masterKeyBuf.length) dot.classList.add('filled');
                    else dot.classList.remove('filled');
                });
            };
            window.closeMasterKeypad = function () {
                window.__masterKeyBuf = '';
                window.renderMasterKeyDots();
                const kp = document.getElementById('keypad-overlay');
                if (kp) kp.classList.remove('active');
                const sub = document.getElementById('k-subtitle');
                if (sub) sub.textContent = 'Enter your secret code';
            };
            window.masterKeyAccepted = function () {
                const target = window.keypadTarget || 'admin';
                window.closeMasterKeypad();
                if (target === 'secret') {
                    document.querySelectorAll('.t-btn').forEach(function (x) { x.classList.remove('t-act'); });
                    document.querySelectorAll('.t-pan').forEach(function (x) { x.classList.remove('p-act'); });
                    const btn9 = document.querySelector('.t-btn[data-t="9"]');
                    if (btn9) btn9.classList.add('t-act');
                    const pan9 = document.getElementById('tp-9');
                    if (pan9) pan9.classList.add('p-act');
                    return;
                }
                openAdminSheet();
            };
            window.masterKeyRejected = function () {
                window.__masterKeyBuf = '';
                window.renderMasterKeyDots();
                const sub = document.getElementById('k-subtitle');
                if (sub) sub.textContent = 'Wrong code. Try again.';
            };
            window.kPress = function (key) {
                const sub = document.getElementById('k-subtitle');
                if (sub && !window.__masterKeyBuf) sub.textContent = 'Enter your secret code';
                const buf = window.__masterKeyBuf || '';
                if (key === 'del') {
                    window.__masterKeyBuf = buf.slice(0, -1);
                    window.renderMasterKeyDots();
                    return;
                }
                if (!/^[0-9]$/.test(String(key))) return;
                if (buf.length >= 4) return;
                window.__masterKeyBuf = buf + key;
                window.renderMasterKeyDots();
                if (window.__masterKeyBuf.length < 4) return;

                const code = window.__masterKeyBuf;
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.isMaster()) {
                    window.masterKeyAccepted();
                    return;
                }
                const session = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getCurrentUser) ? (SanctuaryEngine.getCurrentUser() || {}) : {};
                // The four digits are checked against a verifier of the first four
                // characters of the password. The password itself is kept nowhere.
                if (session.pinPv && SanctuaryEngine.verifySecret) {
                    SanctuaryEngine.verifySecret(String(code), session.pinPv).then(function (okCode) {
                        if (okCode) window.masterKeyAccepted(); else window.masterKeyRejected();
                    });
                    return;
                }
                // No verifier and not the master: this is not a wrong code, it is a
                // session with nothing to check against. Say so instead of looping.
                const sub2 = document.getElementById('k-subtitle');
                if (sub2) sub2.textContent = 'Sign in again with the master email and password.';
                window.__masterKeyBuf = '';
                window.renderMasterKeyDots();
            };

            function cleanStoryInputHtml(raw) {
                if (!raw) return '';
                const s = String(raw).trim();
                const plain = s.replace(/<br\s*\/?>/gi, '').replace(/&nbsp;/gi, ' ').replace(/<[^>]+>/g, '').trim();
                return plain ? s : '';
            }

            window.calcDaysTogether = function (sdStr) {
                if (!sdStr) return 0;
                const sDt = new Date(String(sdStr).trim() + 'T00:00:00');
                if (isNaN(sDt.getTime())) return 0;
                const nDt = new Date();
                const todayLocal = new Date(nDt.getFullYear(), nDt.getMonth(), nDt.getDate());
                const diff = Math.round((todayLocal - sDt) / 86400000);
                return Math.max(0, isNaN(diff) ? 0 : diff);
            };

            window.previewAdminStartDate = function (sdStr) {
                const days = window.calcDaysTogether(sdStr);
                const preview = document.getElementById('admin-days-preview');
                if (preview) preview.innerText = `❤️ ${days} Days`;
            };

            window.getNextMilestoneLabel = function (sdStr, giftDateStr) {
                const nDt = new Date();
                const todayLocal = new Date(nDt.getFullYear(), nDt.getMonth(), nDt.getDate());
                const candidates = [];

                if (sdStr) {
                    const sDt = new Date(String(sdStr).trim() + 'T00:00:00');
                    if (!isNaN(sDt.getTime())) {
                        const days = Math.max(0, Math.round((todayLocal - sDt) / 86400000));
                        // Next 100-day milestone
                        const nextHundred = (Math.floor(days / 100) + 1) * 100;
                        const daysToHundred = nextHundred - days;
                        if (daysToHundred > 0) {
                            candidates.push({ diff: daysToHundred, label: (window.zkAr && window.zkAr())
                                ? `${nextHundred} يوم في ${daysToHundred} يوم`
                                : `${nextHundred} days in ${daysToHundred}d` });
                        }
                        // Next annual anniversary
                        let nextAnniv = new Date(todayLocal.getFullYear(), sDt.getMonth(), sDt.getDate());
                        if (nextAnniv < todayLocal) {
                            nextAnniv = new Date(todayLocal.getFullYear() + 1, sDt.getMonth(), sDt.getDate());
                        }
                        const daysToAnniv = Math.round((nextAnniv - todayLocal) / 86400000);
                        const years = nextAnniv.getFullYear() - sDt.getFullYear();
                        if (daysToAnniv === 0 && years > 0) {
                            candidates.push({ diff: 0, label: `${years}y anniversary today` });
                        } else if (daysToAnniv > 0 && years > 0) {
                            candidates.push({ diff: daysToAnniv, label: `${years}y anniversary in ${daysToAnniv}d` });
                        }
                    }
                }

                if (giftDateStr) {
                    const gDt = new Date(giftDateStr);
                    if (!isNaN(gDt.getTime())) {
                        const gLocal = new Date(gDt.getFullYear(), gDt.getMonth(), gDt.getDate());
                        const daysToGift = Math.round((gLocal - todayLocal) / 86400000);
                        if (daysToGift > 0) {
                            candidates.push({ diff: daysToGift, label: `Next surprise in ${daysToGift}d` });
                        } else if (daysToGift === 0) {
                            candidates.push({ diff: 0, label: `Surprise unlocks today` });
                        }
                    }
                }

                if (!candidates.length) return 'Every day counts';
                candidates.sort((a, b) => a.diff - b.diff);
                return candidates[0].label;
            };

            window.updateFirstDatePairEmblem = function () {
                const avA = document.getElementById('fd-avatar-a');
                const avB = document.getElementById('fd-avatar-b');
                if (!avA || !avB) return;
                const vs = window.vaultState || {};
                const names = (window.__zkPartnerNames) || { a: vs.parentA_name || 'A', b: vs.parentB_name || 'B' };
                const initA = String(names.a || 'A').trim().charAt(0).toUpperCase() || 'A';
                const initB = String(names.b || 'B').trim().charAt(0).toUpperCase() || 'B';

                const applyAvatar = (el, src, initial) => {
                    if (src && String(src).trim()) {
                        el.innerHTML = '';
                        const img = document.createElement('img');
                        img.src = src;
                        img.alt = initial;
                        img.className = 'w-full h-full object-cover';
                        img.onerror = function () { el.textContent = initial; };
                        el.appendChild(img);
                    } else {
                        el.textContent = initial;
                    }
                };
                applyAvatar(avA, vs.y_img, initA);
                applyAvatar(avB, vs.m_img, initB);
            };

            window.updateDaysTogetherCounter = function (sdStr) {
                const vs = window.vaultState || vaultState || {};
                const targetSd = sdStr || vs.sd || '';
                const days = window.calcDaysTogether(targetSd);
                const uiDay = document.getElementById('ui-day');
                if (uiDay) uiDay.innerText = days;
                const uiDayVal = document.getElementById('ui-day-val');
                if (uiDayVal) uiDayVal.innerText = days;
                const milestoneEl = document.getElementById('days-next-milestone');
                if (milestoneEl) {
                    milestoneEl.innerText = window.getNextMilestoneLabel(targetSd, vs.d);
                }
                window.previewAdminStartDate(targetSd);
                return days;
            };

            window.saveStartDateFromAdmin = async function () {
                const inp1 = document.getElementById('admin-start-date-input');
                const inp2 = document.getElementById('vaultState-sd');
                const newDate = ((inp1 && inp1.value) || (inp2 && inp2.value) || '').trim();
                if (!newDate) {
                    alert('⚠️ Choose the start date first.');
                    return;
                }

                const btn = document.getElementById('btn-save-start-date');
                const origHtml = btn ? btn.innerHTML : '';
                if (btn) {
                    btn.disabled = true;
                    btn.innerHTML = '⏳ Saving...';
                }

                try {
                    const nowTs = Date.now();
                    vaultState.sd = newDate;
                    vaultState.sdUpdatedAt = nowTs;
                    if (window.vaultState) {
                        window.vaultState.sd = newDate;
                        window.vaultState.sdUpdatedAt = nowTs;
                    }
                    if (inp1) inp1.value = newDate;
                    if (inp2) inp2.value = newDate;

                    const days = window.updateDaysTogetherCounter(newDate);
                    svDB(true);
                    const savedStartDate = await pushToCloud();

                    const vaultId = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID)
                        ? SanctuaryEngine.getActiveUID()
                        : currentUser;
                    if (vaultId && vaultId !== 'guest' && window.firebaseData) {
                        try {
                            await window.firebaseData.ref(`users/${vaultId}/settings/sd`).set(newDate);
                        } catch (e) {}
                    }

                    if (savedStartDate && savedStartDate.ok) {
                        if (btn) btn.innerHTML = '✅ Saved!';
                        alert(`✅ Start date saved and the counter updated (${days} days). 💕`);
                    } else {
                        if (btn) btn.innerHTML = '⚠️ Not saved';
                        alert('The date is on this device but the vault did not take it yet: '
                            + ((savedStartDate && savedStartDate.reason === 'not-loaded') ? 'this page has not read the vault.' : ((savedStartDate && savedStartDate.error && savedStartDate.error.message) || 'the vault did not answer'))
                            + '\n\nIt is kept here and will be sent again when the vault answers.');
                    }
                } catch (e) {
                    alert('Save Date Failed: ' + (e.message || e));
                } finally {
                    setTimeout(() => {
                        if (btn) {
                            btn.disabled = false;
                            btn.innerHTML = origHtml || 'Save date';
                        }
                    }, 900);
                }
            };

            async function openAdminSheet() {
                try { if (window.zkRenderCardBlock) window.zkRenderCardBlock(); } catch (e) { }
                // both theme rows have to show the theme in force right now: the
                // cards are marked once at load, and a choice made since then - or
                // a stored choice the page had not read yet - would read as "none
                // selected", which is what made every tap look like it did nothing
                try {
                    if (window.zkChooseTheme) window.zkChooseTheme(localStorage.getItem('zk_theme_choice') || '');
                } catch (e) { /* nothing chosen yet */ }
                try {
                    if (window.ZekraCompanion && window.ZekraCompanion.applyRoomTheme) window.ZekraCompanion.applyRoomTheme();
                } catch (e) { /* the room is not loaded */ }
                const motionSel = document.getElementById('motion-style-select');
                if (motionSel && vaultState.motionStyle) motionSel.value = vaultState.motionStyle;
                const map = {
                    'vaultState-color': 'color', 'vaultState-c': 'c', 'vaultState-ig': 'ig', 'vaultState-tk': 'tk', 'vaultState-sp': 'sp', 'float-img-url': 'float',
                    'vaultState-a': 'a', 'vaultState-at': 'title', 'vaultState-aa': 'artist', 'music-lyrics-input': 'lyrics', 'spotify-widget-style': 'spotifyStyle', 'glass-alpha': 'glassAlpha',
                    'vaultState-c1t': 'c1t', 'vaultState-c1s': 'c1s', 'vaultState-c1b': 'c1b',
                    'vaultState-c2t': 'c2t', 'vaultState-c2s': 'c2s', 'vaultState-c2b': 'c2b', 'wallet-font-input': 'c1f',
                    'vaultState-bg': 'bg', 'vaultState-dim': 'dim', 'vaultState-pixel': 'pixel',
                    'vaultState-wallblur': 'wallBlurOn', 'vaultState-wallblur-pct': 'wallBlur',
                    'vaultState-textsurface': 'textSurface',
                    'user-name-input': 'n', 'user-name-font': 'userNameFont', 'big-msg-font': 'bigFont',
                    'vaultState-emg': 'moodImg', 'vaultState-emgr': 'moodReasons', 'mood-font-input': 'moodFont',
                    'vaultState-sd': 'sd', 'admin-start-date-input': 'sd', 'vaultState-d': 'd'
                };
                Object.keys(map).forEach(id => {
                    const el = document.getElementById(id); if (!el) return;
                    if (el.type === 'checkbox') el.checked = vaultState[map[id]];
                    else if (el.contentEditable === 'true') el.innerHTML = vaultState[map[id]] || '';
                    else el.value = vaultState[map[id]] || '';
                });
                const surfEl = document.getElementById('vaultState-textsurface');
                if (surfEl) surfEl.checked = (vaultState.textSurface !== false);
                try { if (window.zkSyncWallBlurPanel) window.zkSyncWallBlurPanel(); } catch (e) { }
                window.previewAdminStartDate(vaultState.sd);

                // Populate Partner A & Partner B Story labels and fields cleanly from stories + vaultState
                if (typeof window.syncAdminStoryFields === 'function') {
                    window.syncAdminStoryFields();
                }

                if (typeof renderSectionOrderAdminUI === 'function') renderSectionOrderAdminUI(true);
                if (typeof window.zkStoryFold === 'function') window.zkStoryFold();
                const ap = document.getElementById('admin-panel');
                if (ap) {
                    if (!document.body.classList.contains('scroll-locked')) {
                        window.lastScrollY = window.scrollY;
                    }
                    closeAllOverlays();
                    ap.classList.add('open');
                    document.body.classList.add('scroll-locked');
                    document.body.style.top = `-${window.lastScrollY}px`;
                }
            }

            window.closeAdminPanel = function () {
                const ap = document.getElementById('admin-panel');
                if (ap) ap.classList.remove('open');
                document.body.classList.remove('scroll-locked');
                document.body.style.top = '';
                if (window.lastScrollY !== undefined) {
                    window.scrollTo(0, window.lastScrollY);
                }
            };

            /* These three elements live on the room, and the master's console
               replaces the room. When one is absent the old line threw here, and
               because the whole console lives in this one block, everything after
               it was never defined: every card sat on "Loading..." and every
               Refresh button threw "is not defined". */
            const cAdmEl = document.getElementById('c-adm');
            if (cAdmEl) cAdmEl.onclick = () => closeAdminPanel();

            document.querySelectorAll('.b-svadm').forEach(btn => {
                btn.onclick = async () => {
                    try {
                        let feature = null;
                        let tokenRequired = false;

                        // 1. FREE PREVIEW MODE (No cost during design)
                        if (btn.id === 'btn-sv-music') {
                            if (window.zkUploadNotice) window.zkUploadNotice('work', 'بندور على الأغنية…');
                            await fetchSmartDetails();
                        } else if (btn.id === 'btn-sv-basics') {
                            // Instant Local update handled by syncUI
                        } else if (btn.id === 'btn-sv-date') {
                            // Allow free date preview in UI
                        }

                        // 2. APPLY TO LOCAL STATE
                        const map = {
                            'vaultState-color': 'color', 'vaultState-c': 'c', 'float-img-url': 'float',
                            'vaultState-a': 'a', 'vaultState-at': 'title', 'vaultState-aa': 'artist', 'music-lyrics-input': 'lyrics', 'spotify-widget-style': 'spotifyStyle', 'glass-alpha': 'glassAlpha',
                            'vaultState-c1t': 'c1t', 'vaultState-c1s': 'c1s', 'vaultState-c1b': 'c1b',
                            'vaultState-c2t': 'c2t', 'vaultState-c2s': 'c2s', 'vaultState-c2b': 'c2b', 'wallet-font-input': 'c1f',
                            'vaultState-bg': 'bg', 'vaultState-dim': 'dim', 'vaultState-pixel': 'pixel', 'vaultState-p-theme': 'p_theme',
                            'vaultState-wallblur': 'wallBlurOn', 'vaultState-wallblur-pct': 'wallBlur',
                            'vaultState-textsurface': 'textSurface',
                            'user-name-input': 'n', 'user-name-font': 'userNameFont', 'big-msg-font': 'bigFont',
                            'vaultState-emg': 'moodImg', 'vaultState-emgr': 'moodReasons', 'mood-font-input': 'moodFont',
                            'vaultState-sd': 'sd', 'vaultState-d': 'd'
                        };
                        Object.keys(map).forEach(id => {
                            const el = document.getElementById(id); if (!el) return;
                            const newVal = (el.type === 'checkbox') ? el.checked : (el.contentEditable === 'true' ? cleanStoryInputHtml(el.innerHTML) : el.value);
                            if (id === 'welcome-msg-input' || newVal !== "" || (vaultState[map[id]] === undefined)) {
                                vaultState[map[id]] = newVal;
                            }
                        });
                        const adminSdEl = document.getElementById('admin-start-date-input');
                        const tabSdEl = document.getElementById('vaultState-sd');
                        if (btn.id === 'btn-sv-date' && tabSdEl && tabSdEl.value) {
                            vaultState.sd = tabSdEl.value;
                            vaultState.sdUpdatedAt = Date.now();
                            if (adminSdEl) adminSdEl.value = tabSdEl.value;
                        } else if (adminSdEl && adminSdEl.value && adminSdEl.value !== vaultState.sd) {
                            vaultState.sd = adminSdEl.value;
                            vaultState.sdUpdatedAt = Date.now();
                            if (tabSdEl) tabSdEl.value = adminSdEl.value;
                        }
                        if (typeof window.updateDaysTogetherCounter === 'function') {
                            window.updateDaysTogetherCounter(vaultState.sd);
                        }
                        // Only the signed-in side writes a story. The partner's words
                        // are never loaded into a field here, and never written.
                        const ownSide = window.getMyStorySide();
                        const ownStoryEl = document.getElementById('welcome-msg-input');
                        const ownStoryText = ownStoryEl
                            ? cleanStoryInputHtml(ownStoryEl.innerHTML)
                            : window.getStoryTextForSide(ownSide);
                        if (ownSide === 'A') {
                            vaultState.storyA = ownStoryText;
                            vaultState.longMessage = ownStoryText;
                            vaultState.dm_large = ownStoryText;
                        } else {
                            vaultState.storyB = ownStoryText;
                        }

                        // 3. ✅ Save locally + sync this side's story & vaultState to Firebase
                        svDB(true);
                        if (typeof window.saveAdminStoriesToCloud === 'function' && btn.id === 'btn-sv-basics') {
                            await window.saveAdminStoriesToCloud(ownStoryText, ownSide);
                        }
                        /* the save used to close the sheet whatever the vault
                           answered, so a song that never reached the server
                           looked saved. Say which one happened. */
                        var savedRes = await pushToCloud();
                        var landed = !!(savedRes && savedRes.ok);
                        if (window.zkUploadNotice) {
                            if (landed) window.zkUploadNotice('ok', btn.id === 'btn-sv-music' ? 'اتحفظت الأغنية' : 'اتحفظ');
                            else window.zkUploadNotice('bad', 'التغيير لسه على الجهاز ومش وصل للسيرفر. هنبعته تاني لوحده.');
                        }
                        if (window.ZKDrafts) window.ZKDrafts.clear('story');

                        if (typeof updateSoulUI === 'function') updateSoulUI();
                        if (typeof syncUI === 'function') syncUI();
                        if (btn.id === 'btn-sv-music' && typeof renderSmartPlayer === 'function') renderSmartPlayer(vaultState.a, vaultState.lyrics);
                        if (btn.id === 'btn-sv-basics') {
                            const elN = document.getElementById('ui-n');
                            if (elN && vaultState.userNameFont) elN.style.fontFamily = vaultState.userNameFont;
                            if (window.zkPaintNameFont) window.zkPaintNameFont();
                            const elMsg = document.getElementById('ui-msg');
                            if (elMsg && vaultState.bigFont) elMsg.style.fontFamily = vaultState.bigFont;
                            if (typeof window.renderDualStory === 'function') window.renderDualStory();
                        }

                        console.log('✅ Saved locally & pushed to cloud.');
                        closeAdminPanel();
                    } catch (e) {
                        if (window.zkUploadNotice) window.zkUploadNotice('bad', window.zkUploadReason(e));
                        else alert("Save failed: " + e.message);
                    }
                };
            });

            /* The story's own save. The two lines it can print are the two this
               product already uses for the same two states, so no new wording is
               invented in either language. */
            (function () {
                const btn = document.getElementById('btn-sv-story');
                const state = document.getElementById('adm-story-state');
                if (!btn) return;
                const isAr = function () {
                    try { return String(document.documentElement.getAttribute('data-zk-lang') || '') === 'ar'; } catch (e) { return false; }
                };
                const say = function (kind) {
                    if (!state) return;
                    if (kind === 'saved') state.textContent = isAr() ? 'اتحفظ' : 'Saved';
                    else if (kind === 'device') state.textContent = isAr()
                        ? 'التغيير لسه على الجهاز ومش وصل للسيرفر. هنبعته تاني لوحده.'
                        : 'Not saved yet: this is still on this device only, and will be sent again on its own.';
                    else state.textContent = '';
                };
                btn.onclick = async function () {
                    const el = document.getElementById('welcome-msg-input');
                    if (!el) return;
                    const side = (typeof window.getMyStorySide === 'function') ? window.getMyStorySide() : 'A';
                    const text = (typeof cleanStoryInputHtml === 'function') ? cleanStoryInputHtml(el.innerHTML) : String(el.innerHTML || '');
                    if (side === 'A') {
                        vaultState.storyA = text;
                        vaultState.longMessage = text;
                        vaultState.dm_large = text;
                        vaultState.longMessageAt = Date.now();
                    } else {
                        vaultState.storyB = text;
                    }
                    try { svDB(true); } catch (e) { }
                    try { if (typeof window.saveAdminStoriesToCloud === 'function') await window.saveAdminStoriesToCloud(text, side); } catch (e) { }
                    let landed = false;
                    try {
                        let res = await pushToCloud();
                        landed = !!(res && res.ok);
                        /* A push is refused while the room is applying an echo
                           from the cloud - which is most of the second after a
                           save - so the Save button used to answer "not saved
                           yet" for a change that was on its way. That is not a
                           failure: wait for the echo to finish and send it. */
                        for (let tries = 0; !landed && tries < 8 && res && res.reason === 'syncing'; tries++) {
                            await new Promise(function (r) { setTimeout(r, 300); });
                            try { res = await pushToCloud(); landed = !!(res && res.ok); } catch (e) { res = null; }
                        }
                    } catch (e) { landed = false; }
                    /* the draft is cleared only once the room has the words */
                    if (landed) { try { if (window.ZKDrafts) window.ZKDrafts.clear('story'); } catch (e) { } }
                    if (typeof window.renderDualStory === 'function') { try { window.renderDualStory(); } catch (e) { } }
                    say(landed ? 'saved' : 'device');
                    if (window.zkUploadNotice) {
                        window.zkUploadNotice(landed ? 'ok' : 'bad', landed
                            ? 'اتحفظ'
                            : 'التغيير لسه على الجهاز ومش وصل للسيرفر. هنبعته تاني لوحده.');
                    }
                };
            })();

            // TARGETED TIME CAPSULE SENDING
            const btnSeal = document.getElementById('btn-seal-capsule');
            if (btnSeal) {
                btnSeal.onclick = () => {
                    const txt = document.getElementById('capsule-text').value.trim();
                    if (!txt) return alert("Write something first! ❤️");

                    // currentUser is the couple's vault folder, shared by both partners,
                    // not a person. So the capsule is addressed to the vault and carries
                    // the side it is for; the reader hands it to that side and not to the
                    // side that wrote it.
                    const mySide = (currentSide === 'B') ? 'B' : 'A';
                    const capsulesRef = ref(window.firebaseData, `users/${currentUser}/time_capsules`);
                    const sealedAt = Date.now();

                    triggerGlobalLoading(true);
                    push(capsulesRef, {
                        senderID: currentUser || 'guest',
                        senderSide: mySide,
                        receiverID: currentUser || 'guest',
                        receiverSide: mySide === 'A' ? 'B' : 'A',
                        text: txt,
                        timestamp: sealedAt,
                        unlockTime: sealedAt,
                        opened: false
                    }).then(() => {
                        document.getElementById('capsule-text').value = '';
                        adminPanel.classList.remove('open');
                        alert("Time Capsule Sealed! It will appear for your partner shortly. 💌");
                    }).catch(e => alert("Sealing Failed"))
                        .finally(() => triggerGlobalLoading(false));
                };
            }


            // This used to reset the page to defaults in memory and never touch the vault,
            // which left the page showing empty while the real data was still there, and
            // dropped the auto-sync proxy so the session stopped syncing. Clearing the
            // browser's copy and reloading does the honest version of the same thing: the
            // page comes back from the vault, and nothing is written.
            const bResEl = document.getElementById('b-res');
            if (bResEl) bResEl.onclick = () => {
                if (!(window.zkAsk||function(e){return confirm(e)})('Clear the copy of this page kept in this browser and reload it from your vault?\n\nThe vault itself is not touched: nothing is deleted and nothing changes for your partner.', 'نفضّي النسخة اللي في المتصفح ونرجّع الصفحة من الخزنة؟\n\nالخزنة نفسها مش بتتلمس: مفيش حاجة بتتحذف، ومفيش حاجة بتتغير عند الطرف التاني.')) return;
                try { localStorage.removeItem(DB_ID); } catch (e) { /* private mode */ }
                window.location.reload();
            };

            window.runManualCloudSync = async function () {
                if (currentUser === 'guest' || !window.firebaseData) return alert("❌ Cloud connection not active.");

                const btn = event?.currentTarget || document.querySelector('[onclick="runManualCloudSync()"]');
                const orig = btn ? btn.innerHTML : '';
                if (btn) btn.innerHTML = '<i class="ri-loader-4-line animate-spin"></i> Syncing...';

                try {
                    // ✅ Offline-first: save local then push to cloud explicitly
                    svDB(true);
                    const savedSync = await pushToCloud();

                    if (savedSync && savedSync.ok) {
                        if (btn) btn.innerHTML = '✅ Synced & Saved!';
                        alert("✨ Design Secured! Your changes are now live on the Cloud.");
                        setTimeout(() => { if (btn) btn.innerHTML = orig; }, 3000);
                        if (typeof window.closeAdminPanel === 'function') window.closeAdminPanel();
                    } else {
                        if (btn) btn.innerHTML = '❌ Not saved';
                        alert("❌ Not saved yet: " + ((savedSync && savedSync.error && savedSync.error.message) || (savedSync && savedSync.reason) || 'the vault did not answer')
                            + "\n\nYour change is still on this device and will be sent again.");
                        setTimeout(() => { if (btn) btn.innerHTML = orig; }, 3000);
                    }

                } catch (e) { 
                    btn.innerHTML = '❌ Failed';
                    alert("Sync failed: " + e.message); 
                    setTimeout(() => { btn.innerHTML = orig; }, 3000);
                }
            };
            const bFxEl = document.getElementById('b-fx');
            if (bFxEl) bFxEl.onclick = () => { adminPanel.classList.remove('open'); fxGo(); };

            // INITIALIZE vaultState RENDER
            /* one failure in the room's own paint must not take the console with it */
            try { buildUI(true); } catch (e) { window.__vaultBootError = e; console.error('vault paint failed:', e); }
            try { if (vaultState.t && !window.ZEKRA_IS_MOBILE) trx(); } catch (e) { }
            try { bSwp(); } catch (e) { }



            document.addEventListener("DOMContentLoaded", () => {
                const savedUrl = localStorage.getItem('saved-spotify-url') || vaultState.a || "https://open.spotify.com/track/7s25THrKz86PI223H";
                renderSmartPlayer(savedUrl, vaultState.lyrics);
            });


            function applySoulTheme() {
                const themes = {
                    'soft-rose': { accent: '#f9a8d4', grad: 'linear-gradient(135deg, #fff5f7, #fce4ec)', bubbleMe: 'rgba(249, 168, 212, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#1e293b' },
                    'midnight-gold': { accent: '#fbbf24', grad: 'linear-gradient(135deg, #0f172a, #1a2a44)', bubbleMe: 'rgba(251, 191, 36, 0.3)', bubbleThem: 'rgba(255, 255, 255, 0.1)', text: '#fff' },
                    'ocean-blue': { accent: '#60a5fa', grad: 'linear-gradient(135deg, #eff6ff, #dbeafe)', bubbleMe: 'rgba(96, 165, 250, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#1e293b' },
                    'emerald-green': { accent: '#34d399', grad: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', bubbleMe: 'rgba(52, 211, 153, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#064e3b' },
                    'amethyst-purple': { accent: '#a78bfa', grad: 'linear-gradient(135deg, #f5f3ff, #ede9fe)', bubbleMe: 'rgba(167, 139, 250, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#1e293b' },
                    'silver-mist': { accent: '#94a3b8', grad: 'linear-gradient(135deg, #f8fafc, #f1f5f9)', bubbleMe: 'rgba(148, 163, 184, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#1e293b' },
                    'sunset-orange': { accent: '#fb923c', grad: 'linear-gradient(135deg, #fff7ed, #ffedd5)', bubbleMe: 'rgba(251, 146, 60, 0.3)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#1e293b' },
                    'crimson-velvet': { accent: '#f87171', grad: 'linear-gradient(135deg, #450a0a, #7f1d1d)', bubbleMe: 'rgba(248, 113, 113, 0.3)', bubbleThem: 'rgba(255, 255, 255, 0.1)', text: '#fff' },
                    'icy-white': { accent: '#7dd3fc', grad: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)', bubbleMe: 'rgba(125, 211, 252, 0.4)', bubbleThem: 'rgba(0, 0, 0, 0.05)', text: '#0c4a6e' },
                    'noir-lux': { accent: '#d4d4d8', grad: 'linear-gradient(135deg, #18181b, #27272a)', bubbleMe: 'rgba(255, 255, 255, 0.15)', bubbleThem: 'rgba(255, 255, 255, 0.05)', text: '#fff' }
                };
                const t = themes[vaultState.p_theme || 'soft-rose'];
                const r = document.documentElement.style;
                r.setProperty('--soul-accent', t.accent);
                r.setProperty('--soul-grad', t.grad);
                r.setProperty('--soul-me-bg', t.bubbleMe);
                r.setProperty('--soul-them-bg', t.bubbleThem);
                r.setProperty('--soul-text', t.text);
                r.setProperty('--soul-audio-inv', (t.text === '#fff' ? '1' : '0'));
            }

            // --- FONT SYSTEM (Original Design Typography Preserved) ---
            function applyFontLocks() {
                document.querySelectorAll('.locked-font').forEach(el => el.classList.remove('locked-font'));

                const nameEl = document.getElementById('ui-n');
                const msgEl = document.getElementById('ui-msg');
                const storyEl = document.getElementById('ui-story-text');
                const noteTitleEl = document.getElementById('ui-note-title');
                const emgTitleEl = document.querySelector('#o-emg h2');

                if (nameEl) {
                    var nameFaceNow = window.zkFontChoice ? window.zkFontChoice('userNameFont', vaultState.userNameFont) : vaultState.userNameFont;
                    nameEl.style.fontFamily = nameFaceNow || "'Nunito', sans-serif";
                }
                /* the two names on the couple plate are the same choice as the
                   header: a face picked for the names belongs on both of them */
                ['nf-a-name', 'nf-b-name'].forEach(function (id) {
                    var el = document.getElementById(id);
                    if (!el) return;
                    var face = window.zkFontChoice ? window.zkFontChoice('userNameFont', vaultState.userNameFont) : vaultState.userNameFont;
                    var chosen = window.zkNameFontChosen && window.zkNameFontChosen(face);
                    el.style.fontFamily = chosen ? face : '';
                });
                if (window.zkPaintNameFont) window.zkPaintNameFont();
                if (storyEl) {
                    /* Dancing Script is the room's own default, not the only
                       face the line can wear: the picker writes storyFont, and
                       a fixed face here undid it on every redraw. */
                    var storyPick = window.zkFontChoice ? window.zkFontChoice('storyFont', vaultState.storyFont) : vaultState.storyFont;
                    storyEl.style.fontFamily = storyPick || "'Dancing Script', cursive";
                }
                if (msgEl) {
                    /* the couple's pick is the only painter of this line: it
                       used to be forced back to Poppins unless a separate
                       "custom" flag was set, so a chosen face did nothing here
                       while the header changed. Poppins is the fallback for a
                       room that has chosen nothing. */
                    const msgFace = window.zkFontChoice ? window.zkFontChoice('bigFont', vaultState.bigFont) : vaultState.bigFont;
                    msgEl.style.fontFamily = msgFace || "'Poppins', sans-serif";
                }
                if (noteTitleEl) {
                    noteTitleEl.style.fontFamily = "'Dancing Script', cursive";
                }
                if (emgTitleEl) {
                    emgTitleEl.style.fontFamily = "'Montserrat', sans-serif";
                }
                document.querySelectorAll('.jn-txt, .greeting-msg').forEach(el => {
                    el.style.fontFamily = "'Indie Flower', cursive";
                });
            }

            function updateSoulUI() {
                if (window.applyFontLocks) window.applyFontLocks();
                applyFontLocks();
                applySoulTheme();
                const u = currentUser;
                const sideVal = String((typeof currentSide !== 'undefined' ? currentSide : window.currentSide) || (typeof currentUserSession !== 'undefined' && currentUserSession && currentUserSession.side) || 'A').toUpperCase();
                const isY = u === 'yossif' || (u !== 'marium' && sideVal === 'A');

                // DYNAMIC HEADER UPDATE
                const headerN = document.getElementById('ui-n');
                if (headerN) {
                    if (u === 'master') {
                        headerN.innerHTML = "Master HQ<br>Terminal";
                    } else {
                        // Dynamically pull partner names directly
                        /* The cover is the couple's two names with his plant
                           between them, and this line is the last thing that
                           paints it. It used to read only the room's stored
                           title, so a rename wrote the new name into the record
                           and this paint put the old one back - on the person's
                           own page and on the other side's, on every load.
                           When both names are known they are the title; the
                           stored title is what a room without them falls back
                           to. */
                        let _t = '';
                        try {
                            const _pn = window.__zkPartnerNames || null;
                            if (_pn && _pn.a && _pn.b && _pn.a !== 'My Love' && _pn.b !== 'Beloved') {
                                _t = _pn.a + ' & ' + _pn.b;
                            }
                        } catch (e) { }
                        if (!_t) _t = window.zkCoupleTitle(vaultState.n) || '';
                        if (!_t) {
                            try {
                                const _sid = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getCurrentUser() && SanctuaryEngine.getCurrentUser().id) || 'Vault';
                                _t = localStorage.getItem('zk_room_name:' + String(_sid)) || '';
                            } catch (e) { }
                        }
                        headerN.textContent = _t || '\u00A0';
                        /* the plant stands in front of the ampersand, and this line
                           has just replaced the span it was standing in front of */
                        try { if (window.ZekraCompanion && window.ZekraCompanion.refresh) window.ZekraCompanion.refresh(); } catch (e) { }
                    }
                }

                // USER ROLE UI RESTRICTIONS
                /* The master console entry belongs to a master session, and the
                   console itself decides that with SanctuaryEngine.isMaster().
                   This block used to hide the button for two names and show it
                   to everyone else, so every partner's settings carried a master
                   sign-in while the master never saw one. Same check as the
                   console, so the button and the console cannot disagree. */
                const mHqBtn = document.getElementById('btn-master-hq-trigger');
                const mSetBtn = document.getElementById('btn-msg-set');
                let isMasterNow = false;
                try { isMasterNow = !!(window.SanctuaryEngine && SanctuaryEngine.isMaster && SanctuaryEngine.isMaster()); } catch (e) { isMasterNow = false; }
                if (mHqBtn) mHqBtn.style.display = isMasterNow ? 'flex' : 'none';
                /* the caption above the button says "Master Admin Restricted" - hiding
                   only the button left that line standing in front of every partner */
                const mHqBlock = document.getElementById('m-hq-block');
                if (mHqBlock) mHqBlock.style.display = isMasterNow ? '' : 'none';
                if (mSetBtn) mSetBtn.style.display = 'block';

                // Update Coin Balance in Header
                const coinsEl = document.getElementById('hdr-coins');
                const coinsKey = coinFieldFor();
                if (coinsEl) coinsEl.innerText = `🪙 ${vaultState[coinsKey] || 0}`;

                const extractedNames = (window.SanctuaryEngine && typeof SanctuaryEngine.extractPartnerNames === 'function')
                    ? SanctuaryEngine.extractPartnerNames()
                    : { A: 'Soul A', B: 'Soul B' };

                const me_n = isY ? (vaultState.y_n || extractedNames.A || "Partner A") : (vaultState.m_n || extractedNames.B || "Partner B");
                const defImg = "assets/athar-avatar-maroon.svg";

                const me_img = isY ? (vaultState.y_img && vaultState.y_img !== '' ? vaultState.y_img : defImg) : (vaultState.m_img && vaultState.m_img !== '' ? vaultState.m_img : defImg);
                const so_n = isY ? (vaultState.m_n || extractedNames.B || "Partner B") : (vaultState.y_n || extractedNames.A || "Partner A");
                const so_nick = isY ? (vaultState.m_nick || so_n || "Beloved") : (vaultState.y_nick || so_n || "Beloved");
                const my_nick = isY ? (vaultState.y_nick || "") : (vaultState.m_nick || "");
                const so_img = isY ? (vaultState.m_img && vaultState.m_img !== '' ? vaultState.m_img : defImg) : (vaultState.y_img && vaultState.y_img !== '' ? vaultState.y_img : defImg);

                const msgAvatar = document.getElementById('msg-avatar');
                if (msgAvatar) msgAvatar.src = so_img;

                const msgName = document.getElementById('msg-name');
                if (msgName) msgName.innerText = so_nick;

                const inMyName = document.getElementById('in-my-name');
                if (inMyName && document.activeElement !== inMyName) inMyName.value = me_n;

                const myPre = document.getElementById('my-pre');
                if (myPre) myPre.src = me_img;

                const inSoulNick = document.getElementById('in-soul-nick');
                if (inSoulNick && document.activeElement !== inSoulNick) inSoulNick.value = isY ? (vaultState.m_nick || "") : (vaultState.y_nick || "");

                const inMyNick = document.getElementById('in-my-nick');
                if (inMyNick && document.activeElement !== inMyNick) inMyNick.value = my_nick;

                const soPre = document.getElementById('so-pre');
                if (soPre) soPre.src = so_img;

                // Update Main Long Message
                const uiBigMsg = document.getElementById('ui-msg');
                if (uiBigMsg) {
                    const msg = vaultState.longMessage || vaultState.dm_large;
                    if (typeof window.renderDualStory === 'function') {
                        window.renderDualStory();
                    } else if (!msg || msg.trim() === "") {
                        uiBigMsg.innerHTML = '<span class="opacity-40 italic cursor-pointer" onclick="openAdminSheet()">Write your first big message here... ✨</span>';
                    } else {
                        uiBigMsg.innerHTML = window.parseStoryText(msg);
                        uiBigMsg.style.cursor = 'pointer';
                        uiBigMsg.onclick = () => openAdminSheet();
                        // Accessibility: Ensure screen readers see this as an interaction
                        uiBigMsg.setAttribute('aria-label', 'Click to edit sanctuary message');
                    }
                    // Sync Admin Textareas (respect storyCache when dual story is active)
                    const mBig = document.getElementById('m-big-story');
                    if (mBig && document.activeElement !== mBig) mBig.value = msg || "";
                    if (typeof window.syncAdminStoryFields === 'function') {
                        window.syncAdminStoryFields();
                    } else {
                        const wMsg = document.getElementById('welcome-msg-input');
                        if (wMsg && document.activeElement !== wMsg) wMsg.innerHTML = msg || "";
                    }
                }
            }

            // GLOBAL SMART AUDIO PLAYER
            window.activeAudio = null;
            window.activeAudioId = null;

            window.seekVoiceMsg = function (e, id) {
                if (window.activeAudioId !== id || !window.activeAudio) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0)) - rect.left;
                const perc = Math.max(0, Math.min(1, x / rect.width));
                if (!isNaN(window.activeAudio.duration)) {
                    window.activeAudio.currentTime = window.activeAudio.duration * perc;
                }
            };

            function formatVoiceDuration(seconds) {
                const s = Math.max(0, Math.floor(seconds || 0));
                const mins = Math.floor(s / 60);
                const secs = s % 60;
                return `${mins}:${secs.toString().padStart(2, '0')}`;
            }

            window.playVoiceMsg = function (id, url) {
                if (window.activeAudioId === id && window.activeAudio) {
                    const icon = document.getElementById(`v-icon-${id}`);
                    if (!window.activeAudio.paused) {
                        window.activeAudio.pause();
                        if (icon) icon.className = 'ri-play-fill text-2xl opacity-80';
                    } else {
                        window.activeAudio.play().catch(err => console.warn('Voice resume error:', err));
                        if (icon) icon.className = 'ri-pause-line text-2xl opacity-80';
                    }
                    return;
                }

                if (window.activeAudio) {
                    window.activeAudio.pause();
                    window.activeAudio.currentTime = 0;
                    if (window.activeAudioId) {
                        const oldIcon = document.getElementById(`v-icon-${window.activeAudioId}`);
                        const oldProg = document.getElementById(`v-prog-${window.activeAudioId}`);
                        if (oldIcon) oldIcon.className = 'ri-play-fill text-2xl opacity-80';
                        if (oldProg) oldProg.style.width = '0%';
                    }
                }

                window.activeAudioId = id;
                window.activeAudio = new Audio(url);

                const icon = document.getElementById(`v-icon-${id}`);
                const prog = document.getElementById(`v-prog-${id}`);
                const timeSpan = document.getElementById(`v-time-${id}`);

                if (icon) icon.className = 'ri-pause-line text-2xl opacity-80';

                window.activeAudio.addEventListener('timeupdate', () => {
                    if (!window.activeAudio) return;
                    const dur = window.activeAudio.duration;
                    const perc = (dur && isFinite(dur)) ? (window.activeAudio.currentTime / dur) * 100 : 0;
                    if (prog) prog.style.width = `${perc}%`;
                    if (timeSpan) timeSpan.innerText = formatVoiceDuration(window.activeAudio.currentTime);
                });

                window.activeAudio.addEventListener('ended', () => {
                    if (icon) icon.className = 'ri-play-fill text-2xl opacity-80';
                    if (prog) prog.style.width = '0%';
                    if (timeSpan) timeSpan.innerText = '0:00';
                    window.activeAudio = null;
                    window.activeAudioId = null;
                });

                window.activeAudio.addEventListener('error', () => {
                    if (icon) icon.className = 'ri-play-fill text-2xl opacity-80';
                    if (prog) prog.style.width = '0%';
                    window.activeAudio = null;
                    window.activeAudioId = null;
                });

                window.activeAudio.play().catch(err => {
                    console.warn('Voice play blocked:', err);
                    if (icon) icon.className = 'ri-play-fill text-2xl opacity-80';
                });
            };

            function escapeChatHtml(str) {
                /* one implementation, in the head: window.zkEsc */
                return window.zkEsc(str);
            }

            function getChatSides() {
                const sideVal = String((typeof currentSide !== 'undefined' ? currentSide : window.currentSide) || (typeof currentUserSession !== 'undefined' && currentUserSession && currentUserSession.side) || '').toUpperCase();
                if (sideVal === 'A' || currentUser === 'yossif') return { mySide: 'A', partnerSide: 'B' };
                return { mySide: 'B', partnerSide: 'A' };
            }

            function updateFbStatusBadge(connected) {
                const badge = document.getElementById('fb-status-badge');
                if (!badge) return;
                if (connected) {
                    badge.innerText = 'Connected';
                    badge.className = 'text-[9px] font-black bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full';
                } else {
                    badge.innerText = 'Offline';
                    badge.className = 'text-[9px] font-black bg-red-100 text-red-600 px-2.5 py-0.5 rounded-full';
                }
            }

            window.refreshChatConnection = function () {
                const badge = document.getElementById('fb-status-badge');
                if (badge) {
                    badge.innerText = 'CHECKING...';
                    badge.className = 'text-[9px] font-black bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full';
                }
                try {
                    if (window.firebaseData && typeof window.firebaseData.goOnline === 'function') window.firebaseData.goOnline();
                    if (typeof firebase !== 'undefined' && firebase.database) firebase.database().goOnline();
                } catch (err) { console.warn('goOnline error:', err); }
                updateSoulUI();
                listenChat();
            };

            /* A chat that cannot load must not look like a chat with nothing in
               it. This row says so in the words the room already uses for a
               network that let it down, and tapping it tries again. */
            function zkChatTroubleRow() {
                const box = document.getElementById('soul-chat-msgs');
                if (!box) return null;
                let row = box.querySelector('.zk-chat-trouble');
                if (row) return row;
                row = document.createElement('div');
                row.className = 'zk-chat-trouble';
                row.setAttribute('role', 'status');
                row.style.cssText = 'margin:10px auto;max-width:88%;text-align:center;font-size:12px;line-height:1.7;color:#8a5a44;background:rgba(255,255,255,.55);border-radius:14px;padding:8px 12px;cursor:pointer';
                row.textContent = 'اتأكد من النت وجرّب تاني.';
                row.addEventListener('click', function () {
                    try { row.remove(); } catch (e) { }
                    _chatListenerAttached = false;
                    try { listenChat(); } catch (e) { }
                });
                box.appendChild(row);
                return row;
            }
            function zkChatShowTrouble() { try { zkChatTroubleRow(); } catch (e) { } }
            function zkChatClearTrouble() {
                try {
                    const box = document.getElementById('soul-chat-msgs');
                    if (!box) return;
                    const row = box.querySelector('.zk-chat-trouble');
                    if (row) row.remove();
                } catch (e) { }
            }
            /* a phone that comes back onto the network should try the chat
               again by itself, not wait for the couple to close and reopen it */
            window.addEventListener('online', function () {
                try {
                    if (_chatListenerAttached) return;
                    _chatListenerAttached = false;
                    listenChat();
                } catch (e) { }
            });

            // PRIVATE CHAT ENGINE 🛰️ (Advanced Media Support)
            let _chatListenerAttached = false;
            let _chatStatusAttached = false;
            function listenChat() {
                // ✅ FIX 3: Guard against undefined uid before building Firebase path
                const uid = SanctuaryEngine.getActiveUID();
                if (!uid || uid === 'undefined' || uid === 'null') {
                    console.warn('ZEKRA: Chat listener skipped — no valid UID.');
                    return;
                }
                if (!chatMsgs) chatMsgs = document.getElementById('soul-chat-msgs');
                if (!chatMsgs || !window.firebaseData) return;

                if (!_chatStatusAttached) {
                    _chatStatusAttached = true;
                    const { partnerSide } = getChatSides();
                    window.firebaseData.ref('.info/connected').on('value', snap => {
                        updateFbStatusBadge(snap.val() === true);
                    });
                    window.firebaseData.ref(`users/${uid}/chat_status/${partnerSide}`).on('value', snap => {
                        const st = snap.val() || {};
                        const typingEl = document.getElementById('typing-indicator');
                        const statusEl = document.getElementById('partner-status-ind');
                        const isRecentTyping = st.typing === true && (!st.typingAt || (Date.now() - st.typingAt) < 12000);
                        if (typingEl) {
                            const pName = document.getElementById('msg-name')?.innerText || 'Partner';
                            typingEl.innerText = `${pName} is typing...`;
                            typingEl.classList.toggle('hidden', !isRecentTyping);
                        }
                        if (statusEl) {
                            if (st.online === true) {
                                statusEl.innerText = 'Online now';
                            } else if (st.lastSeen) {
                                const d = new Date(st.lastSeen);
                                const hhmm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                /* the time is a Latin run: isolated, or the AM
                                   moves to the front of it in the Arabic page */
                                statusEl.innerText = `Last seen: \u2066${hhmm}\u2069`;
                            statusEl.style.display = '';
                            }
                        }
                    });
                }

                if (_chatListenerAttached) return;
                _chatListenerAttached = true;
                const attachChatMsgs = () => {
                    window.firebaseData.ref(`users/${uid}/messages`).on('value', snap => {
                        chatMsgs.innerHTML = '';
                        let zkPrevDay = '';
                        snap.forEach(m => { try {
                            const data = m.val() || {};
                            const { mySide } = getChatSides();
                            const sender = String(data.user || '').trim();
                            const myName = String(window.currentPartnerName || (currentUserSession && (currentUserSession.displayName || currentUserSession.partnerName)) || '').trim();
                            const isMe = (sender === 'A' || sender === 'B')
                                ? (sender === mySide)
                                : (sender === mySide || (myName && sender.toLowerCase() === myName.toLowerCase()));

                        const b = document.createElement('div');
                        const zkDay = zkChatDayKey(m.key);
                        if (zkDay && zkDay !== zkPrevDay) {
                            zkPrevDay = zkDay;
                            const zd = document.createElement('div');
                            zd.className = 'zk-day';
                            const lnA = document.createElement('span'); lnA.className = 'zk-day-ln';
                            const dotA = document.createElement('b');
                            const lbl = document.createElement('span'); lbl.textContent = zkChatDayLabel(zkDay);
                            const dotB = document.createElement('b');
                            const lnB = document.createElement('span'); lnB.className = 'zk-day-ln';
                            zd.appendChild(lnA); zd.appendChild(dotA); zd.appendChild(lbl);
                            zd.appendChild(dotB); zd.appendChild(lnB);
                            chatMsgs.appendChild(zd);
                        }
                        b.className = `msg-bubble ${isMe ? 'msg-me' : 'msg-them'}${data.type === 'audio' ? ' msg-voice' : ''}`;
                        const safeUrl = escapeChatHtml(data.url || '');
                        const safeAt = escapeChatHtml(data.at || '');

                        let content = '';
                        if (data.type === 'image') {
                            content = `<img src="${safeUrl}" loading="lazy" class="msg-img" onload="var cb=document.getElementById('soul-chat-msgs');if(cb)cb.scrollTop=cb.scrollHeight;" onclick="window.open('${safeUrl}', '_blank', 'noopener')">`;
                        } else if (data.type === 'video') {
                            content = `<video src="${zkPlayableVideo(safeUrl)}" poster="${zkVideoPoster(safeUrl)}" onerror="zkVideoRetry(this)" controls playsinline preload="metadata" class="msg-img" style="max-height:300px;border-radius:15px;background:#000;"></video>`;
                        } else if (data.type === 'audio') {
                            content = `
                        <div class="flex items-center gap-2 w-[220px] max-w-full cursor-pointer rounded-[20px] bg-white/25 backdrop-blur-sm pr-3 pl-1 py-1 relative overflow-hidden" onclick="playVoiceMsg('${m.key}', '${safeUrl}')">
                            <div id="v-prog-${m.key}" class="absolute left-0 top-0 bottom-0 bg-white/40 transition-all duration-75 z-0" style="width: 0%"></div>
                            <div class="relative z-10 flex items-center justify-between w-full" onclick="event.stopPropagation(); seekVoiceMsg(event, '${m.key}')">
                                <i id="v-icon-${m.key}" class="ri-play-fill text-2xl opacity-80 cursor-pointer" onclick="event.stopPropagation(); playVoiceMsg('${m.key}', '${safeUrl}')"></i>
                                <div class="flex-1 flex items-center h-5 opacity-60 px-1 gap-[2px] cursor-pointer">
                                    <div class="w-[2px] h-2 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-4 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-3 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-5 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-2 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-3 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-4 bg-current rounded-full"></div>
                                    <div class="w-[2px] h-2 bg-current rounded-full"></div>
                                </div>
                                <span id="v-time-${m.key}" class="text-[10px] font-bold opacity-70 tracking-widest ml-1 w-8 text-right cursor-pointer">0:00</span>
                            </div>
                        </div>`;
                        } else {
                            content = `<div style="word-break:break-word;overflow-wrap:anywhere;">${escapeChatHtml(data.txt).replace(/\n/g, '<br>')}</div>`;
                        }

                            b.innerHTML = `${content}<div class="msg-time">${safeAt}</div>`;
                            chatMsgs.appendChild(b);
                            /* the row used to read 0:00 until someone played it.
                               Read the clip's own length and write it in. */
                            if (data.type === 'audio') {
                                const tEl = b.querySelector('[id^="v-time-"]');
                                if (tEl) zkShowVoiceLength(tEl, safeUrl);
                            }
                            } catch (e) {
                                /* one unreadable row must never take the rest of
                                   the conversation with it */
                                console.warn('Chat row skipped:', e && e.message);
                            }
                        });
                        chatMsgs.scrollTop = chatMsgs.scrollHeight;
                        /* rows arrived but not one of them could be drawn: that
                           is the silent empty room, and it gets the same line a
                           dead listener gets */
                        var zkDrawn = chatMsgs.querySelectorAll('.msg-bubble').length;
                        if (zkDrawn === 0 && snap.numChildren && snap.numChildren() > 0) zkChatShowTrouble();
                        else zkChatClearTrouble();
                    }, err => {
                        /* the listener is dead, not the chat: say so, and let the
                           next open attach a fresh one instead of trusting a flag
                           that no longer describes anything */
                        console.warn('Chat listener error:', err && err.message);
                        _chatListenerAttached = false;
                        zkChatShowTrouble();
                    });
                };
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                    SanctuaryEngine.ensureAuth(uid).then(attachChatMsgs).catch(attachChatMsgs);
                } else {
                    attachChatMsgs();
                }
            }

            /* a voice row's length, read from the file itself instead of
               waiting for a play that may never come */
            function zkShowVoiceLength(el, url) {
                try {
                    const a = new Audio();
                    a.preload = 'metadata';
                    a.addEventListener('loadedmetadata', function () {
                        const d = a.duration;
                        if (!isFinite(d) || d <= 0) return;
                        const total = Math.round(d);
                        el.textContent = Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
                        a.removeAttribute('src');
                    }, { once: true });
                    a.addEventListener('error', function () { }, { once: true });
                    a.src = url;
                } catch (e) { }
            }

            function postToChat(data) {
                const now = new Date();
                // ✅ FIX 3: Guard against undefined uid
                const uid = SanctuaryEngine.getActiveUID();
                if (!uid || uid === 'undefined' || uid === 'null') {
                    console.warn('ZEKRA: postToChat skipped — no valid UID.');
                    return;
                }
                const { mySide } = getChatSides();
                const msgRef = ref(window.firebaseData, `users/${uid}/messages`);
                var zkSent = push(msgRef, {
                    user: currentUserSession.side || mySide || currentUser,
                    at: now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0'),
                    ...data
                });
                /* The bubble is already on screen from the phone's own copy, so a
                   send the server refuses would otherwise look sent: the partner
                   never gets it and it is gone on the next open. Say so instead. */
                if (zkSent && typeof zkSent.catch === 'function') {
                    zkSent.catch(function () {
                        try { alert('الرسالة ماوصلتش. اتأكد من النت وجرّب تبعت تاني.'); } catch (e) { }
                    });
                }
                try {
                    window.firebaseData.ref(`users/${uid}/chat_status/${mySide}`).update({
                        typing: false,
                        online: true,
                        lastSeen: Date.now()
                    });
                } catch (e) {}
            }

            // MEDIA UPLOADS (Image, Video & Audio Send)
            const imgBtn = document.getElementById('msg-img-btn');
            const fileIn = document.getElementById('msg-file-input');
            if (imgBtn && fileIn) {
                imgBtn.onclick = () => fileIn.click();
                fileIn.onchange = async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    if (mediaTooBig(file)) { fileIn.value = ''; return; }
                    triggerGlobalLoading(true);
                    try {
                        // VIDEO / AUDIO: Skip image compression, upload raw file to Cloudinary /video/upload
                        if (file.type.startsWith('video/')) {
                            const ext = (file.name && file.name.split('.').pop()) || 'mp4';
                            const path = `chat_media/${currentUser}/vid_${Date.now()}.${ext}`;
                            const url = await uploadToStorage(file, path, 'video');
                            postToChat({ type: 'video', url: url });
                        } else if (file.type.startsWith('audio/')) {
                            const ext = (file.name && file.name.split('.').pop()) || 'mp3';
                            const path = `chat_media/${currentUser}/aud_${Date.now()}.${ext}`;
                            const url = await uploadToStorage(file, path, 'audio');
                            postToChat({ type: 'audio', url: url });
                        } else {
                            // IMAGE: Compress then upload
                            const blob = await compressToBlob(file, 800, 0.7);
                            const path = `chat_media/${currentUser}/img_${Date.now()}.jpg`;
                            const url = await uploadToStorage(blob, path, 'image');
                            postToChat({ type: 'image', url: url });
                        }
                    } catch (err) {
                        console.error("Chat Upload Failed:", err);
                        alert("الملف ما اترفعش. اتأكد من النت وجرّب تاني.");
                    }
                    finally { triggerGlobalLoading(false); fileIn.value = ''; }
                };
            }

            /* The day rule. A message stores only a clock time, so the date comes
               from the Firebase push key: its first eight characters are the
               millisecond stamp, base64 over this alphabet. A key that does not
               decode to a sane date draws no separator rather than a wrong one. */
            const ZK_PUSH_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
            function zkPushTime(key) {
                const k = String(key || '');
                if (k.length < 8) return 0;
                let t = 0;
                for (let i = 0; i < 8; i++) {
                    const v = ZK_PUSH_CHARS.indexOf(k.charAt(i));
                    if (v < 0) return 0;
                    t = t * 64 + v;
                }
                if (!(t > 1420070400000 && t < Date.now() + 86400000)) return 0;
                return t;
            }
            function zkChatDayKey(key) {
                const t = zkPushTime(key);
                if (!t) return '';
                const d = new Date(t);
                return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
            }
            function zkChatDayLabel(dayKey) {
                const now = new Date();
                const stamp = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
                if (dayKey === stamp(now)) return 'Today';
                if (dayKey === stamp(new Date(now.getTime() - 86400000))) return 'Yesterday';
                const p = dayKey.split('-').map(Number);
                const d = new Date(p[0], p[1] - 1, p[2]);
                try { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); } catch (e) { return dayKey; }
            }

            /* An unread mark on the chat button. The couple writes at different
               hours, and until now the room never told either of them that
               something had arrived: the button looked the same with one new
               message and with none. The marker is the newest message key this
               side has seen; Firebase push keys sort in time order, so a simple
               string compare is enough and no extra timestamp is stored. */
            function zkChatReadKey() {
                try {
                    const uid = SanctuaryEngine.getActiveUID();
                    const sides = getChatSides();
                    if (!uid || !sides || !sides.mySide) return null;
                    return 'zk_chat_read:' + uid + ':' + sides.mySide;
                } catch (e) { return null; }
            }

            function zkPaintChatBadge(count) {
                const btn = document.getElementById('zk-chat-btn');
                if (!btn) return;
                let dot = document.getElementById('zk-chat-badge');
                if (!count) { if (dot) dot.remove(); return; }
                if (!dot) {
                    dot = document.createElement('span');
                    dot.id = 'zk-chat-badge';
                    dot.style.cssText = 'position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#E4483C;color:#fff;font:800 11px/18px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.25);pointer-events:none';
                    btn.appendChild(dot);
                }
                dot.textContent = count > 9 ? '9+' : String(count);
                dot.setAttribute('aria-label', count + ' unread messages');
            }

            function zkMarkChatRead() {
                const key = zkChatReadKey();
                if (!key) return;
                const uid = SanctuaryEngine.getActiveUID();
                try {
                    window.firebaseData.ref('users/' + uid + '/messages').once('value').then(function (snap) {
                        const rows = snap.val() || {};
                        let newest = '';
                        for (const k in rows) { if (k > newest) newest = k; }
                        if (newest) localStorage.setItem(key, newest);
                        zkPaintChatBadge(0);
                    }).catch(function () { });
                } catch (e) { }
            }

            function zkWatchChatBadge() {
                const key = zkChatReadKey();
                if (!key || !window.firebaseData) return;
                const uid = SanctuaryEngine.getActiveUID();
                const sides = getChatSides();
                try {
                    window.firebaseData.ref('users/' + uid + '/messages').on('value', function (snap) {
                        const rows = snap.val() || {};
                        const last = localStorage.getItem(key) || '';
                        let count = 0, newest = '';
                        for (const k in rows) {
                            if (k > newest) newest = k;
                            const row = rows[k] || {};
                            const from = String(row.user || row.side || '').toUpperCase();
                            if (from && from === String(sides.mySide).toUpperCase()) continue;
                            if (!last || k > last) count++;
                        }
                        const overlay = document.getElementById('profile-overlay');
                        const open = overlay && overlay.classList.contains('show');
                        if (open) { if (newest) localStorage.setItem(key, newest); zkPaintChatBadge(0); }
                        else zkPaintChatBadge(count);
                    });
                } catch (e) { }
            }

            window.addEventListener('load', function () { setTimeout(zkWatchChatBadge, 2500); });

            window.openSoulChat = function () {
                if (!profileOverlay) profileOverlay = document.getElementById('profile-overlay');
                if (!chatMsgs) chatMsgs = document.getElementById('soul-chat-msgs');
                sPane = sPane || document.getElementById('soul-settings');
                if (sPane) sPane.classList.remove('open');
                updateSoulUI();
                listenChat();
                closeAllOverlays();
                profileOverlay.classList.add('show');
                try { zkMarkChatRead(); } catch (e) { }
                document.body.classList.add('chat-open');
                document.body.classList.remove('drawer-open', 'locked-full-overlay', 'scroll-locked');
                document.body.style.overflow = 'hidden';
                document.body.style.top = '';

                try {
                    const uid = SanctuaryEngine.getActiveUID();
                    if (uid && window.firebaseData) {
                        const { mySide } = getChatSides();
                        const stRef = window.firebaseData.ref(`users/${uid}/chat_status/${mySide}`);
                        stRef.update({ online: true, typing: false, lastSeen: Date.now() });
                        stRef.onDisconnect().update({ online: false, typing: false, lastSeen: Date.now() });
                    }
                } catch (e) {}

                const savedChatBg = vaultState.chatBg || localStorage.getItem('zk_chat_bg');
                if (savedChatBg && chatMsgs) {
                    chatMsgs.style.backgroundImage = `url(${savedChatBg})`;
                    chatMsgs.style.backgroundSize = 'cover';
                    chatMsgs.style.backgroundPosition = 'center';
                }

                const chatInput = document.getElementById('soul-chat-input');
                setTimeout(() => {
                    if (chatMsgs) chatMsgs.scrollTop = chatMsgs.scrollHeight;
                    if (chatInput) {
                        chatInput.focus({ preventScroll: true });
                        if (chatInput.setSelectionRange) chatInput.setSelectionRange(0, 0);
                    }
                }, 120);
            };

            const chatInput = document.getElementById('soul-chat-input');
            const actionBtn = document.getElementById('msg-action-btn');
            const actionIcon = document.getElementById('action-icon');
            let _typingResetTimer = null;

            function setMyTyping(isTyping) {
                try {
                    const uid = SanctuaryEngine.getActiveUID();
                    if (!uid || !window.firebaseData) return;
                    const { mySide } = getChatSides();
                    window.firebaseData.ref(`users/${uid}/chat_status/${mySide}`).update({
                        typing: !!isTyping,
                        typingAt: Date.now(),
                        online: true,
                        lastSeen: Date.now()
                    });
                } catch (e) {}
            }

            if (chatInput && actionBtn && actionIcon) {
            chatInput.addEventListener('input', () => {
                const hasText = chatInput.value.trim().length > 0;
                if (hasText) {
                    actionIcon.className = 'ri-send-plane-fill';
                    actionBtn.style.background = 'var(--zk-rose, #E2568A)';
                    actionBtn.style.color = '#ffffff';
                    setMyTyping(true);
                    clearTimeout(_typingResetTimer);
                    _typingResetTimer = setTimeout(() => setMyTyping(false), 2500);
                } else {
                    actionIcon.className = 'ri-voiceprint-fill';
                    actionBtn.style.background = 'rgba(226,86,138,.12)';
                    actionBtn.style.color = '#C74170';
                    clearTimeout(_typingResetTimer);
                    setMyTyping(false);
                }
            });

            chatInput.addEventListener('blur', () => {
                clearTimeout(_typingResetTimer);
                setMyTyping(false);
            });

            // Allow sending with Enter key
            chatInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const txt = chatInput.value.trim();
                    if (txt.length > 0) {
                        postToChat({ type: 'text', txt: txt });
                        chatInput.value = '';
                        chatInput.dispatchEvent(new Event('input'));
                    }
                }
            });

            // VOICE MESSAGES & SMART SEND LOGIC
            let mediaRecorder = null, chunks = [];
            let recordTimer = null, activeStream = null;
            let chosenMime = '';
            const wave = document.getElementById('msg-wave');

            const getAudioExt = (mimeStr) => {
                const m = (mimeStr || '').toLowerCase();
                if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
                if (m.includes('ogg') || m.includes('opus')) return 'ogg';
                if (m.includes('wav')) return 'wav';
                if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
                return 'webm';
            };

            const cleanupRecording = () => {
                actionBtn.classList.remove('msg-recording');
                if (wave) wave.classList.remove('show');
                if (activeStream) {
                    activeStream.getTracks().forEach(t => t.stop());
                    activeStream = null;
                }
            };

            actionBtn.onpointerdown = async (e) => {
                e.preventDefault();
                const txt = chatInput.value.trim();
                if (txt.length > 0) {
                    if (navigator.vibrate) navigator.vibrate(10);
                    postToChat({ type: 'text', txt: txt });
                    chatInput.value = '';
                    chatInput.dispatchEvent(new Event('input'));
                    return;
                }

                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
                    alert("Voice recording is not supported in this browser.");
                    return;
                }

                try {
                    if (actionBtn.setPointerCapture && e.pointerId !== undefined) {
                        try { actionBtn.setPointerCapture(e.pointerId); } catch (_) {}
                    }
                    activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    recordTimer = setTimeout(() => {
                        if (!activeStream) return;
                        chunks = [];
                        const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
                        chosenMime = (MediaRecorder.isTypeSupported && preferredTypes.find(t => MediaRecorder.isTypeSupported(t))) || '';
                        mediaRecorder = chosenMime ? new MediaRecorder(activeStream, { mimeType: chosenMime }) : new MediaRecorder(activeStream);
                        mediaRecorder.ondataavailable = ev => {
                            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
                        };
                        mediaRecorder.onstop = async () => {
                            const recordedChunks = chunks.slice();
                            chunks = [];
                            const rawMime = (mediaRecorder && mediaRecorder.mimeType) || chosenMime || (recordedChunks[0] && recordedChunks[0].type) || 'audio/webm';
                            const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
                            const blob = new Blob(recordedChunks, { type: cleanMime });
                            cleanupRecording();

                            if (!blob.size || blob.size < 200) return;

                            triggerGlobalLoading(true);
                            try {
                                const ext = getAudioExt(cleanMime);
                                const path = `chat_media/${currentUser}/voice_${Date.now()}.${ext}`;
                                const url = await uploadToStorage(blob, path, 'video');
                                postToChat({ type: 'audio', url: url });
                            } catch (err) {
                                console.error("Voice Upload Failed:", err);
                                alert("Voice Sync Failed");
                            } finally {
                                triggerGlobalLoading(false);
                            }
                        };
                        mediaRecorder.start(250);
                        actionBtn.classList.add('msg-recording');
                        if (wave) wave.classList.add('show');
                        if (navigator.vibrate) navigator.vibrate(50);
                    }, 250);
                } catch (err) {
                    cleanupRecording();
                    alert("Mic Access Denied");
                }
            };

            const stopMic = () => {
                if (chatInput.value.trim().length > 0) return;
                clearTimeout(recordTimer);
                actionBtn.classList.remove('msg-recording');
                if (wave) wave.classList.remove('show');
                if (mediaRecorder && mediaRecorder.state === 'recording') {
                    mediaRecorder.stop();
                } else {
                    cleanupRecording();
                }
            };

            actionBtn.onpointerup = stopMic;
            actionBtn.onpointercancel = stopMic;
            }

            // PROFILE SETTINGS SYNC
            const myFile = document.getElementById('my-file');
            if (myFile) {
                myFile.onchange = async e => {
                    const f = e.target.files[0]; if (!f) return;
                    triggerGlobalLoading(true);
                    try {
                        const blob = await compressToBlob(f, 400, 0.7);
                        const path = `profiles/${currentUser}/avatar_${Date.now()}.jpg`;
                        const url = await uploadToStorage(blob, path);
                        if ((currentUser === 'yossif' || currentSide === 'A')) vaultState.y_img = url; else vaultState.m_img = url;
                        svDB(); updateSoulUI();
                    } catch (e) { alert("Portrait Sync Error"); }
                    finally { triggerGlobalLoading(false); }
                };
            }
            const soFile = document.getElementById('so-file');
            if (soFile) {
                soFile.onchange = async e => {
                    const f = e.target.files[0]; if (!f) return;
                    triggerGlobalLoading(true);
                    try {
                        const blob = await compressToBlob(f, 400, 0.7);
                        const path = `profiles/${currentUser}/partner_${Date.now()}.jpg`;
                        const url = await uploadToStorage(blob, path);
                        if ((currentUser === 'yossif' || currentSide === 'A')) vaultState.m_img = url; else vaultState.y_img = url;
                        svDB(); updateSoulUI();
                    } catch (e) { alert("Soul Sync Error"); }
                    finally { triggerGlobalLoading(false); }
                };
            }
            const inMyName = document.getElementById('in-my-name');
            if (inMyName) {
                inMyName.oninput = e => {
                    if ((currentUser === 'yossif' || currentSide === 'A')) vaultState.y_n = e.target.value; else vaultState.m_n = e.target.value;
                    svDB(); updateSoulUI();
                };
            }
            const inSoulNick = document.getElementById('in-soul-nick');
            if (inSoulNick) {
                inSoulNick.oninput = e => {
                    if ((currentUser === 'yossif' || currentSide === 'A')) vaultState.m_nick = e.target.value; else vaultState.y_nick = e.target.value;
                    svDB(); updateSoulUI();
                };
            }
            const inMyNick = document.getElementById('in-my-nick');
            if (inMyNick) {
                inMyNick.oninput = e => {
                    if ((currentUser === 'yossif' || currentSide === 'A')) vaultState.y_nick = e.target.value; else vaultState.m_nick = e.target.value;
                    svDB(); updateSoulUI();
                };
            }

            // QUICK EDIT HELPER
            window.editTopContent = function (type) {
                if (currentUser !== 'master') {
                    /* The master gate belongs to the console, not to the room. A
                       couple tapping their own story was being shown a locked-door
                       message about master access, which is our copy leaking into
                       their product. Their own editor opens instead.
                       The page has no standalone story modal: this used to look for
                       #modal-story-editor, which is not in the page, so the one tap
                       every couple tries first did nothing at all. The editor that
                       does exist is the settings sheet, and the field in it is the
                       signed-in side's own story. Open that, and put the caret in
                       the field so the tap lands where they meant it to. */
                    try {
                        const openSheet = window.openAdminSheet
                            || (typeof openAdminSheet === 'function' ? openAdminSheet : null);
                        if (openSheet) {
                            openSheet();
                            /* the sheet animates in, and the animation takes the
                               focus back once; ask again after it has settled */
                            const landInStory = function () {
                                const storyInput = document.getElementById('welcome-msg-input');
                                if (!storyInput) return;
                                try { storyInput.scrollIntoView({ block: 'center' }); } catch (e) { }
                                try { storyInput.focus(); } catch (e) { }
                            };
                            setTimeout(landInStory, 350);
                            setTimeout(landInStory, 750);
                        }
                    } catch (e) { }
                    return;
                }
                const adminPanel = document.getElementById('admin-panel');
                if (adminPanel) {
                    window.lastScrollY = window.scrollY;
                    closeAllOverlays();
                    adminPanel.classList.add('open');
                    document.body.classList.add('scroll-locked');
                    document.body.style.top = `-${window.lastScrollY}px`;
                    // Show Branding Tab
                    document.querySelectorAll('.adm-tab-icon').forEach(t => t.classList.remove('t-act'));
                    const brandingTab = document.querySelector('[data-t="1"]');
                    if (brandingTab) brandingTab.classList.add('t-act');
                    document.querySelectorAll('.t-pan').forEach(p => p.classList.remove('p-act'));
                    const brandingPan = document.getElementById('tp-1');
                    if (brandingPan) brandingPan.classList.add('p-act');
                }
            };

            // GESTURES
            // GESTURES - Streamlined Master HQ Access
            if (zekraLogo) {
                let logoHoldTimer;
                
                // Disable system context menu to allow long-press
                zekraLogo.oncontextmenu = (e) => e.preventDefault();

                zekraLogo.addEventListener('pointerdown', (e) => {
                    logoHoldTimer = setTimeout(() => {
                        if (navigator.vibrate) navigator.vibrate([100]);
                        openAdminSheet(); // Directly open the admin settings
                    }, 800);
                });
                
                zekraLogo.addEventListener('pointerup', () => clearTimeout(logoHoldTimer));
                zekraLogo.addEventListener('pointerleave', () => clearTimeout(logoHoldTimer));

                // Click action simplified - no more Master HQ 3-click trigger
                zekraLogo.onclick = (e) => {
                    clearTimeout(logoHoldTimer);
                    // Single click could trigger a subtle pulse or nothing
                };
            }

            let _startX = 0, _startY = 0;
            const HOLD_MS = 600;
            window.addEventListener('pointerdown', e => {
                if (e.target.closest('#sk-d, #jn-d, canvas, .journal-outer, .journal-inner, #master-hq-admin, #keypad-overlay, #admin-panel, #zekra-logo, #profile-overlay, #modal-custom-mood, #modal-new-note, #modal-first-date, #modal-story-editor, [data-zk], .vibe-btn, .nf-btn, .plan-cat-btn, input, textarea, select, button, a')) return;
                // The room has its own hold, and it deletes a note. The chat opens
                // from the page itself: never from the plant, a branch, a card or
                // anything inside Between us, or one long press would do two
                // different things at once.
                if (e.target.closest('#zk-corner-modal, #zk-branch-popover, #zk-floating-pet, #zk-plant-svg-host, #zk-hold-sheet, #sec-love-notes, #sec-moments-log, #sk-h, #journal-main, #journal-page-num, #zk-ow-panel, #zk-ow-shelf, .zk-moment-card, .zk-pinned-note, .zk-doodle-mini, .zk-voice-pill, .zk-ow-item')) return;

                _startX = e.clientX;
                _startY = e.clientY;
                clearTimeout(holdTimer);

                /* a long press no longer opens the chat: it is a button at the
                   bottom of the page now */
                holdTimer = setTimeout(() => {}, HOLD_MS);
            });

            window.addEventListener('pointermove', e => {
                if (Math.abs(e.clientX - _startX) > 10 || Math.abs(e.clientY - _startY) > 10) {
                    clearTimeout(holdTimer);
                }
            }, { passive: true });

            window.addEventListener('pointerup', () => clearTimeout(holdTimer));
            window.addEventListener('pointercancel', () => clearTimeout(holdTimer));
            window.addEventListener('scroll', () => clearTimeout(holdTimer), { passive: true });

            // Prevent context menu on touch devices for long-press chat trigger
            document.addEventListener('contextmenu', e => e.preventDefault());

            profileOverlay = profileOverlay || document.getElementById('profile-overlay');
            chatMsgs = chatMsgs || document.getElementById('soul-chat-msgs');
            sPane = sPane || document.getElementById('soul-settings');
            const btnMsgSet = document.getElementById('btn-msg-set');
            if (btnMsgSet) {
                btnMsgSet.onclick = () => {
                    sPane = sPane || document.getElementById('soul-settings');
                    if (sPane) {
                        updateSoulUI();
                        sPane.classList.toggle('open');
                        /* The card block is painted by a function defined in a
                           later script block, so the call made when the room
                           first opens runs before it exists and leaves the box
                           on its "..." placeholder - an empty box with no card
                           and no way to make one. Ask again now that the pane
                           is open and everything is defined. */
                        if (sPane.classList.contains('open')) {
                            try { if (window.zkRenderCardBlock) window.zkRenderCardBlock(); } catch (e) { }
                        }
                    }
                };
            }

            if (profileOverlay) {
                profileOverlay.onclick = e => {
                    if (e.target === profileOverlay) {
                        profileOverlay.classList.remove('show');
                        document.body.classList.remove('chat-open', 'drawer-open', 'locked-full-overlay', 'scroll-locked');
                        document.body.style.overflow = '';
                        sPane = sPane || document.getElementById('soul-settings');
                        if (sPane) sPane.classList.remove('open');
                        if (typeof setMyTyping === 'function') setMyTyping(false);
                    }
                };
            }

            const cProfile = document.getElementById('c-profile');
            if (cProfile) {
                cProfile.onclick = () => {
                    profileOverlay = profileOverlay || document.getElementById('profile-overlay');
                    if (profileOverlay) profileOverlay.classList.remove('show');
                    document.body.classList.remove('chat-open', 'drawer-open', 'locked-full-overlay', 'scroll-locked');
                    document.body.style.overflow = '';
                    sPane = sPane || document.getElementById('soul-settings');
                    if (sPane) sPane.classList.remove('open');
                    if (typeof setMyTyping === 'function') setMyTyping(false);
                };
            }

            const cSoulSet = document.getElementById('c-soul-set');
            if (cSoulSet) cSoulSet.onclick = () => {
                sPane = sPane || document.getElementById('soul-settings');
                if (sPane) sPane.classList.remove('open');
            };




            // Legacy Base64 System REMOVED
            // Legacy Base64 System REMOVED - Using Direct Storage Sync
            // LEGACY MASTER HQ LOGIN LOGIC REMOVED (NOW INTEGRATED INTO LOGO GESTURE)

            window.mTab = function (t) {
                if (navigator.vibrate) navigator.vibrate(10);
                document.querySelectorAll('.m-tab').forEach(el => el.classList.remove('active'));
                document.querySelectorAll('.m-content').forEach(el => {
                    el.classList.remove('active');
                    el.classList.add('hidden');
                });

                const targetTab = document.querySelector(`.m-tab[data-t="${t}"]`);
                if (targetTab) targetTab.classList.add('active');

                const targetContent = document.getElementById(`m-tp-${t}`);
                if (targetContent) {
                    targetContent.classList.remove('hidden');
                    targetContent.classList.add('active');
                }

                // NEW: Load data automatically on tab switch
                if (t === 'users') loadMasterUsers();
                if (t === 'ord') { if(typeof loadMasterOrders === 'function') loadMasterOrders(); if(typeof loadTopupRequests === 'function') loadTopupRequests(); }
            };
            // mSubTab removed (consolidated below)


            window.initMasterHQValues = function () {
                // FX
                const fxData = vaultState.globalControls?.fx || { filter: 'normal', wallBlur: 0, wallBlurOn: false };
                setFX(fxData.filter);
                mTog('wallblur', !!fxData.wallBlurOn);
                const sWall = document.getElementById('sld-wallblur');
                if (sWall) { sWall.value = parseInt(fxData.wallBlur, 10) || 0; mSlider('wallblur'); }

                // Content
                const mTitle = document.getElementById('m-main-title');
                const mTop = document.getElementById('m-top-msg');
                const mStory = document.getElementById('m-big-story');
                const mDate = document.getElementById('m-date');
                if (mTitle) mTitle.value = vaultState.n || "";
                if (mTop) mTop.value = vaultState.w || "";
                if (mStory) mStory.value = vaultState.longMessage || vaultState.dm_large || "";
                if (mDate) mDate.value = vaultState.sd || "";

                // Assets & Identity
                const mBg = document.getElementById('m-bg-url');
                const mBud = document.getElementById('m-buddy-url');
                const mSpot = document.getElementById('m-spotify-url');
                const mSongT = document.getElementById('m-song-title');
                const mSongA = document.getElementById('m-song-artist');
                if (mBg) mBg.value = vaultState.bg || "";
                if (mBud) mBud.value = vaultState.bud || "";
                if (mSpot) mSpot.value = vaultState.a || "";
                if (mSongT) mSongT.value = vaultState.at || "";
                if (mSongA) mSongA.value = vaultState.aa || "";

                const mGName = document.getElementById('m-global-name');
                const mIg = document.getElementById('m-ig');
                const mTk = document.getElementById('m-tk');
                const mSp = document.getElementById('m-sp');
                if (mGName) mGName.value = vaultState.n || "";
                if (mIg) mIg.value = vaultState.ig || "";
                if (mTk) mTk.value = vaultState.tk || "";
                if (mSp) mSp.value = vaultState.sp || "";

                // Store
                const mCon = document.getElementById('marium-coins');
                if (mCon) mCon.innerText = (vaultState[coinFieldFor()] || 0) + " 💎";
                renderProductEditor();

                // Mount Operational Feeds (Orders & Top-ups)
                loadMasterOrders();
                loadTopupRequests();
            };

            // FX TAB HELPERS
            window.setFX = function (v) {
                document.querySelectorAll('#fx-filters .m-card').forEach(el => el.classList.remove('active'));
                document.querySelector(`#fx-filters .m-card[data-v="${v}"]`).classList.add('active');
                window.currentFX = v;
            };

            window.mTog = function (l, force) {
                const el = document.getElementById(`sw-${l}`);
                if (force !== undefined) {
                    force ? el.classList.add('on') : el.classList.remove('on');
                } else {
                    el.classList.toggle('on');
                }
            };

            window.setAmb = function (a) {
                /* the ambient grid is gone: it saved a value nothing ever played */
                const grid = document.querySelector('#fx-audio');
                if (!grid) return;
                grid.querySelectorAll('.m-card').forEach(el => el.classList.remove('active'));
                const card = grid.querySelector(`.m-card[data-a="${a}"]`);
                if (card) card.classList.add('active');
                window.currentAmb = a;
            };

            window.mSlider = function (type) {
                const sld = document.getElementById(`sld-${type}`);
                const out = document.getElementById(`val-${type}`);
                if (!sld || !out) return;
                out.innerText = `${sld.value}%`;
            };


            // --- INTEGRATED SHOP & ECONOMY BRAIN LOGIC ---

            // 1. Shop UI Toggles
            window.getScrollbarWidth = function () {
                return window.innerWidth - document.documentElement.clientWidth;
            };

            window.openMissions = function () {
                if (!document.body.classList.contains('scroll-locked')) {
                    window.lastScrollY = window.scrollY;
                }
                closeAllOverlays();
                const jn = document.getElementById('jn-d');
                if (jn) jn.classList.add('open-l');
                document.body.classList.add('scroll-locked');
                document.body.style.top = `-${window.lastScrollY}px`;
            };

            window.openNotes = function () {
                if (!document.body.classList.contains('scroll-locked')) {
                    window.lastScrollY = window.scrollY;
                }
                closeAllOverlays();
                const sk = document.getElementById('sk-d');
                if (sk) sk.classList.add('open-r');
                document.body.classList.add('scroll-locked');
                document.body.style.top = `-${window.lastScrollY}px`;
            };

            window.closeAllOverlays = function () {
                const overlays = [
                    'profile-overlay', 'soul-settings', 'shop-overlay', 'sk-d', 'jn-d',
                    'admin-panel', 'o-emg', 'recharge-modal'
                ];
                overlays.forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        el.classList.remove('show', 'active', 'open', 'open-l', 'open-r');
                    }
                });

                const wasLocked = document.body.classList.contains('scroll-locked');
                document.body.classList.remove('scroll-locked', 'drawer-open', 'locked-full-overlay', 'chat-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';
                document.body.style.top = '';

                if (wasLocked && window.lastScrollY !== undefined) {
                    window.scrollTo(0, window.lastScrollY);
                }

                const shopTrigger = document.getElementById('shop-trigger');
                if (shopTrigger) shopTrigger.style.transform = 'scale(1) rotate(0deg)';
            };

            window.toggleShop = function (show) {
                if (show) {
                    if (!document.body.classList.contains('scroll-locked')) {
                        window.lastScrollY = window.scrollY;
                    }
                    closeAllOverlays();
                    const shop = document.getElementById('shop-overlay');
                    const trigger = document.getElementById('shop-trigger');
                    shop.classList.add('active');
                    trigger.style.transform = 'scale(0) rotate(90deg)';
                    document.body.classList.add('scroll-locked');
                    document.body.style.top = `-${window.lastScrollY}px`;
                    renderShopProducts();
                    const u = currentUser;
                    document.getElementById('u-shop-coins').innerText = vaultState[coinFieldFor()] || 0;
                } else {
                    closeAllOverlays();
                }
            };

            window.filterShop = function (cat, btn) {
                document.querySelectorAll('.cat-btn').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                window.currentShopCat = cat;
                renderShopProducts();
            };

            window.setStoreTheme = function (theme) {
                vaultState.storeTheme = theme;

                // Update UI active state in Master HQ if it's open
                const themes = document.querySelectorAll('#store-theme-selector .m-card');
                if (themes.length) {
                    themes.forEach(el => el.classList.remove('active'));
                    const activeTheme = document.querySelector(`#store-theme-selector .m-card[data-st="${theme}"]`);
                    if (activeTheme) activeTheme.classList.add('active');
                }

                // Update Shop Overlay class
                const shop = document.getElementById('shop-overlay');
                if (shop) {
                    shop.classList.remove('theme-glass', 'theme-dark', 'theme-pink');
                    shop.classList.add(`theme-${theme}`);
                }

                svDB();
            };

            window.setShopTab = function (tab) {
                document.querySelectorAll('.shop-tab').forEach(el => el.classList.remove('active'));
                document.querySelector(`.shop-tab[data-st="${tab}"]`).classList.add('active');
                if (tab === 'browse') renderShopProducts();
                else if (tab === 'items') renderMyItems();
                else if (tab === 'recharge') renderRechargePackages();
            };

            // 2. Product Management (Admin)
            window.addProduct = function () {
                const id = document.getElementById('new-p-id').value;
                const icon = document.getElementById('new-p-icon').value;
                const title = document.getElementById('new-p-title').value;
                const cat = document.getElementById('new-p-cat').value;
                const type = document.getElementById('new-p-type').value;
                const price = parseInt(document.getElementById('new-p-price').value);
                const disc = parseInt(document.getElementById('new-p-disc').value) || 0;

                if (!id || !title || isNaN(price)) return alert("Please fill all fields!");

                if (!vaultState.products) vaultState.products = [];
                vaultState.products.push({ id, name: title, icon, cost: price, discount: disc, type, cat });
                svDB();
                renderProductEditor();
                alert(`Product '${title}' listed! 📦`);
            };

            window.deleteProduct = function (id) {
                if (!confirm("Are you sure you want to remove this product?")) return;
                vaultState.products = vaultState.products.filter(p => p.id !== id);
                svDB();
                renderProductEditor();
            };

            // 3. Economy & Purchase Logic
            window.divineGrantCoins = () => {
                vaultState[coinFieldFor()] = (vaultState[coinFieldFor()] || 0) + 1000;
                svDB(); initMasterHQValues();
                alert("Divine Bounty Granted! +1000🪙 for Marium. 💎");
            };
            window.divineResetLimits = () => {
                if (!confirm("Reset Partner's world to base limits?")) return;
                vaultState.galleryLimit = 5;
                vaultState.storyUnlocked = false;
                vaultState.musicSwitches = 0;
                svDB(); initMasterHQValues();
                alert("World Reset to Base Limits. ♻️");
            };

            window.modCoins = function (isAdd) {
                const amt = parseInt(document.getElementById('coin-amt').value) || 0;
                const coinField = coinFieldFor();
                if (!vaultState[coinField]) vaultState[coinField] = 0;
                if (isAdd) vaultState[coinField] += amt;
                else vaultState[coinField] = Math.max(0, vaultState[coinField] - amt);

                document.getElementById('marium-coins').innerText = (vaultState[coinFieldFor()] || 0) + " 💎";
                document.getElementById('u-shop-coins').innerText = vaultState[coinFieldFor()] || 0;
                logOrder('Admin', isAdd ? `Added ${amt} 🪙` : `Removed ${amt} 🪙`);
                svDB();
            };

            window.buyProduct = function (id, isGift) {
                // STRICT UID VALIDATION
                if (!currentUser || currentUser === 'guest') {
                    console.error("CRITICAL: Purchase blocked - No User ID found.");
                    alert((window.zkAr && window.zkAr()) ? "الجلسة خلصت. ادخلوا تاني وكمّلوا." : "Session Expired. Please log in again to continue.");
                    return;
                }
                const p = vaultState.products.find(x => x.id === id);
                if (RETIRED_PRODUCTS[id]) return alert((window.zkAr && window.zkAr()) ? "الحاجة دي مابقتش موجودة." : "That item is no longer sold.");
                if (!p) return;

                const finalCost = Math.floor(p.cost * (1 - (p.discount || 0) / 100));

                // Fetch dynamic active coin balance based on current user
                const coinsKey = coinFieldFor();
                if ((vaultState[coinsKey] || 0) < finalCost) {
                    if (confirm((window.zkAr && window.zkAr())
                        ? `الكوينز مش كفاية 🪙 محتاجين ${finalCost}.\n\nتحبوا تطلبوا كوينز زيادة من الكونسول دلوقتي؟`
                        : `Not enough coins! 🪙 You need ${finalCost}.\n\nWould you like to request a Coin Top-up from the Master now?`)) {
                        if (typeof confirmRecharge === 'function') confirmRecharge(Math.max(100, finalCost), Math.ceil(Math.max(100, finalCost) / 5));
                    }
                    return;
                }

                if (!vaultState.ownedItems) vaultState.ownedItems = {};

                // Intercept Font Economy System
                if (p.type === 'font') {
                    if (!vaultState.purchasedFonts) vaultState.purchasedFonts = { marium: {}, yossif: {} };
                    if (!vaultState.purchasedFonts[currentUser]) vaultState.purchasedFonts[currentUser] = {};
                    if (vaultState.purchasedFonts[currentUser][id]) return alert((window.zkAr && window.zkAr()) ? "الخط ده اشتريتوه خلاص 💖" : "Font already purchased! 💖");

                    vaultState[coinsKey] -= finalCost;
                    vaultState.purchasedFonts[currentUser][id] = true;
                    logOrder(currentUser, `Purchased Font: ${p.name} (-${finalCost} 🪙)`);
                    svDB();
                    updateSoulUI(); // Instantly unblur
                    if (window.renderShopProducts) renderShopProducts(); // Refresh buttons
                    return;
                }

                // Upgrade/Consumable logic: persistent items vs stackable effects
                if (p.type === 'unlock' && vaultState.ownedItems[id]) return alert((window.zkAr && window.zkAr()) ? "الحاجة دي عندكم خلاص 🎒" : "Item already owned! 🎒");

                vaultState[coinsKey] -= finalCost;

                // --- EFFECT PAYLOADS ---
                if (id === 'music_switcher') vaultState.musicSwitches = (vaultState.musicSwitches || 0) + 1;
                if (id === 'story_editor') vaultState.storyUnlocked = true;

                // Message Editor
                // Message Editor
                if (id === 'msg_editor') {
                    const newMsg = prompt("Enter the new Main Message (Top of Site):", vaultState.dm_large || "My love...");
                    if (newMsg) {
                        vaultState.dm_large = newMsg;
                        if (window.firebaseData) {
                            window.firebaseData.ref(`users/${currentUser}/data/longMessage`).set(newMsg);
                        }
                        svDB();
                    }
                }

                vaultState.ownedItems[id] = { at: Date.now(), title: p.name, type: p.type, active: true };

                // Theme override logic (1 at a time)
                if (p.type === 'theme') {
                    Object.keys(vaultState.ownedItems).forEach(key => {
                        if (vaultState.ownedItems[key].type === 'theme' && key !== id) {
                            vaultState.ownedItems[key].active = false;
                        }
                    });
                }

                // PUSH TO MASTER HQ (Targeted Fix: zekra_orders/)
                if (window.firebaseData && currentUser && currentUser !== 'guest') {
                    const orderRef = window.firebaseData.ref('zekra_orders').push();
                    orderRef.set({
                        orderId: orderRef.key,
                        uid: currentUser,
                        itemType: p.name,
                        action: `Bought ${p.name} (-${finalCost} 🪙)`,
                        status: "PENDING",
                        timestamp: firebase.database.ServerValue.TIMESTAMP,
                        type: 'shop_order'
                    });
                }
                
                document.getElementById('u-shop-coins').innerText = vaultState[coinsKey];
                svDB();
                renderShopProducts();
                if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                alert(isGift ? `Gift sent! 🎁` : `Purchase success! ${p.icon}`);
            };

            window.toggleItem = function (id) {
                if (!vaultState.ownedItems || !vaultState.ownedItems[id]) return;
                const item = vaultState.ownedItems[id];

                if (item.type === 'theme' && !item.active) {
                    Object.keys(vaultState.ownedItems).forEach(key => {
                        if (vaultState.ownedItems[key].type === 'theme') vaultState.ownedItems[key].active = false;
                    });
                }

                item.active = !item.active;
                svDB();
                renderMyItems();
            };

            // 4. UI Rendering

            // Photo slots went away with the gallery limit. Older vaults still
            // have them saved in their own product list, so they are filtered
            // out wherever products are read, rather than migrated away.
            const RETIRED_PRODUCTS = { extra_photo_1: true, extra_photo_10: true };
            function shopProducts() {
                return (vaultState.products || []).filter(function (p) { return !RETIRED_PRODUCTS[p.id]; });
            }

            /* one number for the whole room: every place that shows coins paints
               from the resolver, so the shop, the profile and the spend paths
               cannot disagree about what a couple has */
            window.paintCoinBalance = function () {
                try {
                    var bal = vaultState[coinFieldFor()] || 0;
                    var s1 = document.getElementById('u-shop-coins');
                    if (s1) s1.innerText = bal;
                    var s2 = document.getElementById('rech-coins-val');
                    if (s2) s2.innerText = bal;
                    var s3 = document.getElementById('marium-coins');
                    if (s3) s3.innerText = bal + " \u{1F48E}";
                } catch (e) { }
            };

            function renderShopProducts() {
                const shopBalanceEl = document.getElementById('u-shop-coins');
                if (shopBalanceEl) shopBalanceEl.innerText = vaultState[coinFieldFor()] || 0;
                const list = document.getElementById('shop-product-list');
                if (!vaultState.products) return list.innerHTML = "<p class='text-center py-10 opacity-30'>Loading products...</p>";

                const filtered = shopProducts().filter(p => !window.currentShopCat || window.currentShopCat === 'All' || p.cat === window.currentShopCat);

                list.innerHTML = filtered.map(p => {
                    const discount = p.discount || 0;
                    const finalPrice = Math.floor(p.cost * (1 - discount / 100));

                    const isOwned = p.type === 'font'
                        ? (vaultState.purchasedFonts && vaultState.purchasedFonts[currentUser] && vaultState.purchasedFonts[currentUser][p.id])
                        : (vaultState.ownedItems && vaultState.ownedItems[p.id]);

                    return `
                <div class= "p-card ${isOwned ? 'opacity-40' : ''}" >
                            <div class="p-icon">${p.icon}</div>
                            <div class="p-info">
                                <span class="p-tag">${p.category || p.cat || 'Special'}</span>
                                <h4 class="p-title">${zkEsc(p.name)}</h4>
                                <div class="p-price-wrap">
                                    <span class="p-price">${finalPrice || 'Free'} ${finalPrice ? '🪙' : ''}</span>
                                    ${discount > 0 ? `<span class="p-old-price">${p.cost}</span>` : ''}
                                </div>
                            </div>
                            <div class="p-btn-row">
                                ${isOwned ? '<span class="text-[10px] font-black uppercase text-[#FF7096]">Owned</span>' : `
                                    <button onclick="buyProduct('${p.id}', false)" class="p-buy">Buy</button>
                                    <button onclick="buyProduct('${p.id}', true)" class="p-gift">🎁</button>
                                `}
                            </div>
                        </div>`;
                }).join('');
                /* the labels the room owns, in the room's language: the products
                   were drawn just now, after the page's own language pass had
                   already run */
                try { if (window.RoomLang && RoomLang.pass) RoomLang.pass(true); } catch (e) { }
            }

            function renderMyItems() {
                const list = document.getElementById('shop-product-list');
                if (!vaultState.ownedItems || Object.keys(vaultState.ownedItems).length === 0) {
                    return list.innerHTML = "<p class='text-center py-20 font-bold text-white/20'>No items in your backpack yet. 🎒</p>";
                }

                list.innerHTML = Object.keys(vaultState.ownedItems).map(id => {
                    const item = vaultState.ownedItems[id];
                    return `
                    <div class= "p-card" >
                            <div class="p-icon">${id.startsWith('p') ? '📦' : '✨'}</div>
                            <div class="p-info">
                                <span class="p-tag">${item.type || 'Item'}</span>
                                <h4 class="p-title">${item.title}</h4>
                                <p class="text-[9px] text-[#6E6B74]">Unlocked on ${new Date(item.at).toLocaleDateString()}</p>
                            </div>
                            <div class="m-switch ${item.active ? 'on' : ''}" onclick="toggleItem('${id}')"></div>
                        </div>`;
                }).join('');
            }

            function renderRechargePackages() {
                const list = document.getElementById('shop-product-list');
                const packs = [
                    { coins: 100, egp: 20 },
                    { coins: 250, egp: 50 },
                    { coins: 500, egp: 100 },
                    { coins: 1000, egp: 200 }
                ];

                const renderHTML = (hasPending) => {
                    const pendingBanner = hasPending ? `
                    <div class= "bg-yellow-500/20 border border-yellow-500/50 p-4 rounded-xl mb-6 w-full max-w-sm mx-auto shadow-[0_0_15px_rgba(234,179,8,0.15)] flex flex-col items-center justify-center backdrop-blur-sm md:backdrop-blur-md" >
                        <div class="flex items-center justify-center gap-2 mb-1 w-full text-center">
                            <i class="ri-loader-4-line animate-spin text-yellow-400 text-xl font-black"></i>
                            <span class="text-yellow-400 font-black text-[13px] uppercase tracking-widest f-pop">Pending Approval</span>
                        </div>
                        <p class="text-[10px] text-yellow-500/80 font-bold uppercase tracking-widest text-center mt-1 w-full f-pop">Your recent recharge request is awaiting review by Master HQ</p>
                    </div>
                    ` : '';

                    const cards = packs.map(px => `
                    <div onclick = "confirmRecharge(${px.coins}, ${px.egp})" class= "p-card overflow-hidden relative flex-col justify-center items-center py-6 w-full max-w-sm mx-auto cursor-pointer hover:border-[#FF7096]/50 group" >
                        <div class="absolute -right-6 -top-6 opacity-[0.03] text-[120px] transition-transform group-hover:scale-110">🪙</div>
                        <div class="p-icon text-5xl drop-shadow-lg relative z-10 flex justify-center border-0 shadow-none !bg-transparent mb-2 transition-transform group-hover:scale-110">🪙</div>
                        <div class="p-info text-center w-full relative z-10 flex flex-col items-center">
                            <div class="flex items-center justify-center gap-3">
                                <h4 class="p-title text-3xl font-black text-white mb-0 tracking-tight drop-shadow-md group-hover:text-[#FF7096] transition-colors"> ${px.coins} <span class="text-lg opacity-80">Coins</span></h4>
                                <div class="bg-[#FF7096]/20 border border-[#FF7096]/50 px-3 py-1 rounded-xl backdrop-blur-sm md:backdrop-blur-sm shadow-inner group-hover:bg-[#FF7096] group-hover:text-white transition-colors">
                                    <span class="text-[#FF7096] group-hover:text-white font-black text-sm tracking-wider transition-colors">${px.egp} EGP</span>
                                </div>
                            </div>
                        </div>
                        <div class="p-btn-row w-full relative z-10 pointer-events-none mt-5">
                            <button class="w-full bg-white/10 border border-white/20 group-hover:bg-[#FF7096] group-hover:border-[#FF7096] text-white py-3 px-4 rounded-[14px] shadow-[0_4px_15px_rgba(0,0,0,0.1)] flex flex-col items-center justify-center gap-1 backdrop-blur-sm md:backdrop-blur-md transition-all">
                                <span class="font-black text-sm">Buy Now</span>
                                <span class="text-[9px] font-bold text-white/70 tracking-widest">Buy now</span>
                            </button>
                        </div>
                    </div>
                    `).join('');

                    return pendingBanner + cards;
                };

                list.innerHTML = renderHTML(false);

                if (window.firebaseData && currentUser && currentUser !== 'guest') {
                    // The queue itself belongs to the master. The couple keeps its own
                    // copy of a top-up request, so the banner reads that instead.
                    window.firebaseData.ref(`users/${currentUser}/shop_orders`).once('value', snap => {
                        let pending = false;
                        snap.forEach(child => {
                            const v = child.val();
                            if (v.status === 'PENDING' && v.type === 'topup_request') pending = true;
                        });
                        if (pending) list.innerHTML = renderHTML(true);
                    });
                }
            }

            let pendingRecharge = null;
            window.confirmRecharge = function (coins, egp) {
                pendingRecharge = { coins, egp };
                document.getElementById('rech-egp-val').innerText = egp;
                const coinsVal = document.getElementById('rech-coins-val');
                if (coinsVal) coinsVal.innerText = coins;
                if (!document.body.classList.contains('scroll-locked')) {
                    window.lastScrollY = window.scrollY;
                }
                closeAllOverlays();
                document.getElementById('recharge-modal').classList.add('active');
                document.body.classList.add('scroll-locked');
                document.body.style.top = `-${window.lastScrollY}px`;
                const successScreen = document.getElementById('order-success-screen');
                if (successScreen) {
                    successScreen.classList.add('hidden', 'opacity-0', 'translate-y-4');
                    successScreen.classList.remove('flex');
                }
            };

            window.handlePurchase = async function () {
                // STRICT UID VALIDATION
                if (!currentUser || currentUser === 'guest') {
                    console.error("CRITICAL: Top-up blocked - No User ID found.");
                    alert("Error: No User ID found. Please refresh and log in.");
                    return;
                }
                if (!pendingRecharge) return;

                const receiptInput = document.getElementById('rech-receipt-img');
                const errText = document.getElementById('rech-receipt-err');

                if (!receiptInput.files || receiptInput.files.length === 0) {
                    if (errText) errText.classList.remove('hidden');
                    return;
                }
                if (errText) errText.classList.add('hidden');

                const file = receiptInput.files[0];
                triggerGlobalLoading(true);

                try {
                    const blob = await compressToBlob(file, 1000, 0.7);
                    const path = `receipts/${currentUser}/order_${Date.now()}.jpg`;
                    const url = await uploadToStorage(blob, path);

                    const radios = document.getElementsByName('pay_method');
                    let payMethod = 'Unknown';
                    if (radios.length > 0 && radios[0].checked) payMethod = 'Vodafone Cash';
                    else if (radios.length > 1 && radios[1].checked) payMethod = 'Fawry';

                    alert("✅ Top-up Request Sent Successfully! The Master has been notified.");

                    const orderRef = window.firebaseData.ref('zekra_orders').push();
                    const genId = Math.floor(Math.random() * 90000000) + 10000000;

                    await orderRef.set({
                        orderId: orderRef.key,
                        displayId: genId,
                        uid: currentUser,
                        coinsAmount: pendingRecharge.coins,
                        amountEGP: pendingRecharge.egp,
                        itemType: "COIN_TOPUP",
                        status: "PENDING",
                        screenshot: url || 'no-screenshot',
                        timestamp: firebase.database.ServerValue.TIMESTAMP,
                        type: 'topup_request'
                    });

                    // The request above is the master's queue, which only the master can
                    // read now. The couple's own copy is what their pending banner reads.
                    try {
                        await window.firebaseData.ref(`users/${currentUser}/shop_orders/${orderRef.key}`).set({
                            status: 'PENDING',
                            type: 'topup_request',
                            coinsAmount: pendingRecharge.coins,
                            amountEGP: pendingRecharge.egp
                        });
                    } catch (mirrorErr) { /* the request is already with the master */ }

                    triggerGlobalLoading(false);
                    const successScreen = document.getElementById('order-success-screen');
                    if (successScreen) {
                        const sTitle = successScreen.querySelector('h2');
                        const sSub = successScreen.querySelector('p');
                        if (sTitle) sTitle.innerText = "Request Received!";
                        if (sSub) sSub.innerText = "The Master is reviewing your top-up. Coins will appear shortly! 💎";
                        
                        document.getElementById('gen-order-id').innerText = genId;
                        document.getElementById('order-acc-name').innerText = currentUser;
                        document.getElementById('order-egp-val').innerText = pendingRecharge.egp;
                        const oc = document.getElementById('order-coins-val');
                        if (oc) oc.innerText = pendingRecharge.coins;

                        successScreen.classList.remove('hidden', 'opacity-0', 'translate-y-4');
                        successScreen.classList.add('flex', 'opacity-100', 'translate-y-0');
                    } else {
                        gs('recharge-modal','display','none');
                    }
                    receiptInput.value = '';
                } catch (err) {
                    console.error('Submission Error:', err);
                    triggerGlobalLoading(false);
                    alert('Order Sync Failed. Please check connection.');
                }
            };

            function renderProductEditor() {
                const list = document.getElementById('product-editor-list');
                const initialProducts = [
                    { id: 'music_switcher', name: 'Music Switcher', cost: 100, type: 'consumable', cat: 'Upgrades', icon: '🎵' },
                    { id: 'story_editor', name: 'Story Editor Access', cost: 200, type: 'unlock', cat: 'Upgrades', icon: '✍️' },
                    { id: 'p1', name: 'Midnight Rose', cost: 500, type: 'theme', cat: 'Themes', category: 'Themes', icon: '🌹' },
                    { id: 'p2', name: 'Neon Cyber', cost: 700, type: 'theme', cat: 'Themes', category: 'Themes', icon: '🌃' },
                    { id: 'p3', name: 'Vintage Polaroid', cost: 400, type: 'theme', cat: 'Themes', category: 'Themes', icon: '📸' },
                    { id: 'p4', name: 'Floating Hearts', cost: 300, type: 'effect', cat: 'Effects', category: 'Effects', icon: '💖' },
                    { id: 'p5', name: 'Starry Sky', cost: 450, type: 'effect', cat: 'Effects', category: 'Effects', icon: '⭐' },
                    { id: 'p6', name: 'Snowfall', cost: 250, type: 'effect', cat: 'Effects', category: 'Effects', icon: '❄️' }
                ];
                if (!vaultState.products || vaultState.products.length < 5) vaultState.products = initialProducts;

                list.innerHTML = shopProducts().map(p => `
                <div class= "bg-[#1C1821] p-4 rounded-3xl border border-white/5 flex items-center justify-between" >
                        <div class="flex items-center gap-3">
                            <span class="text-xl">${zkEsc(p.icon)}</span>
                            <div>
                                <h5 class="text-xs font-black text-white">${zkEsc(p.name)}</h5>
                                <p class="text-[9px] text-[#6E6B74] uppercase font-bold">${zkEsc(p.cost)} 🪙 • ${zkEsc(p.cat)}</p>
                            </div>
                        </div>
                        <div class="flex gap-2">
                             <i class="ri-delete-bin-line text-red-500/50 cursor-pointer" onclick="deleteProduct('${p.id}')"></i>
                        </div>
                    </div>
                    `).join('');

                updateInventoryList();
            }

            function updateInventoryList() {
                const inv = document.getElementById('m-inventory-list');
                if (!inv) return;

                const allItems = shopProducts();
                inv.innerHTML = allItems.map(p => {
                    const isOwned = vaultState.ownedItems && vaultState.ownedItems[p.id];
                    return `
                    <div class= "bg-[#1C1821] p-3 rounded-2xl border border-white/5 flex flex-col gap-2 items-center text-center" >
                            <span class="text-xl">${zkEsc(p.icon)}</span>
                            <span class="text-[9px] font-black text-white uppercase truncate w-full">${zkEsc(p.name)}</span>
                            <button onclick="grantOverride('${p.id}', ${isOwned ? 'true' : 'false'})" 
                                    class="w-full text-[8px] font-black p-2 rounded-xl ${isOwned ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}">
                                ${isOwned ? 'REVOKE' : 'GRANT'}
                            </button>
                        </div>`;
                }).join('');
            }

            window.grantOverride = function (id, revoke) {
                const p = vaultState.products.find(x => x.id === id);
                if (!p) return;

                if (!vaultState.ownedItems) vaultState.ownedItems = {};
                if (revoke) {
                    delete vaultState.ownedItems[id];
                    logOrder('Admin', `Revoked ${p.name}`);
                } else {
                    vaultState.ownedItems[id] = { at: Date.now(), title: p.name, type: p.type, active: true };
                    logOrder('Admin', `Granted ${p.name}`);
                }
                svDB();
                renderProductEditor();
                renderMyItems(); // instantly updates partner's perspective if open
            };

            function logOrder(user, action) {
                if (!vaultState.orderLogs) vaultState.orderLogs = [];
                vaultState.orderLogs.unshift({ at: new Date().toLocaleTimeString(), user, action });
                if (vaultState.orderLogs.length > 10) vaultState.orderLogs.pop();
                renderOrderLog();

                // PUSH TO MASTER HQ (Real-time Audit)
                if (window.firebaseData) {
                    window.firebaseData.ref('orders_database').push({
                        customerName: user,
                        action: action,
                        channel: 'Vault Shop',
                        createdAt: firebase.database.ServerValue.TIMESTAMP,
                        status: 'pending',
                        type: 'shop_order'
                    });
                }
            }

            window.mTab = function(tabId) {
                document.querySelectorAll('.m-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.m-content').forEach(c => c.classList.remove('active'));
                
                const activeTab = document.querySelector(`.m-tab[data-t="${tabId}"]`);
                const activeContent = document.getElementById(`m-tp-${tabId}`);
                
                if (activeTab) activeTab.classList.add('active');
                if (activeContent) activeContent.classList.add('active');

                if (tabId === 'users') loadMasterUsers();
                if (tabId === 'ord') loadMasterOrders();
                if (tabId === 'logs') renderOrderLog();
            };

            window.mSubTab = function(subTabId) {
                console.log("ZEKRA: Switching to sub-tab", subTabId);
                document.querySelectorAll('.m-sub-tab').forEach(t => {
                    t.classList.remove('active', 'bg-[#FF7096]', 'text-white', 'shadow-lg');
                    t.classList.add('bg-[#212121]', 'text-gray-400');
                });
                document.querySelectorAll('.m-sub-content').forEach(c => {
                    c.classList.remove('active');
                    c.classList.add('hidden');
                });
                
                const activeSubTab = document.querySelector(`.m-sub-tab[data-t="${subTabId}"]`);
                const activeSubContent = document.getElementById(`m-sub-${subTabId}`);
                
                if (activeSubTab) {
                    activeSubTab.classList.add('active', 'bg-[#FF7096]', 'text-white', 'shadow-lg');
                    activeSubTab.classList.remove('bg-[#212121]', 'text-gray-400');
                }
                if (activeSubContent) {
                    activeSubContent.classList.add('active');
                    activeSubContent.classList.remove('hidden');
                }
            };

            function renderOrderLog() {
                const list = document.getElementById('order-log-list');
                if (!list || !vaultState.orderLogs) return;
                list.innerHTML = vaultState.orderLogs.map(l => `
                <div class= "order-log-item" >
                        <span>[${zkEsc(l.at)}] <b>${zkEsc(l.user)}</b></span>
                        <span class="text-[#FF7096]">${zkEsc(l.action)}</span>
                    </div>
                    `).join('');
            }

            window.toggleAdminSettings = function() {
                const panel = document.getElementById('admin-settings-panel');
                if (!panel) return;
                const willOpen = panel.classList.contains('hidden') || panel.style.display === 'none';
                panel.classList.toggle('hidden', !willOpen);
                panel.style.display = willOpen ? 'block' : 'none';
            };

            // The registry is readable only by the master's own Firebase Auth account:
            // the database rules check that email, and nothing else opens /users. When
            // this browser is not signed in as the master, say so and ask for the sign-in
            // instead of leaving a read that can only fail.
            window.renderMasterGate = function(opts) {
                const o = opts || {};
                const treeEl = o.target || document.getElementById('users-tree-container');
                if (!treeEl) return;
                const masterEmail = o.masterEmail || '';
                const signedInAs = o.signedInAs || '';
                const wrongAccount = o.reason === 'wrong-account';
                treeEl.innerHTML = `
                    <div class="bg-[#1C1821] border border-purple-500/20 rounded-[32px] p-6">
                        <p id="master-gate-head" class="text-red-400 font-black uppercase text-[10px] tracking-widest mb-3"></p>
                        <p id="master-gate-why" class="text-gray-400 text-[11px] leading-relaxed mb-4"></p>
                        <p id="master-gate-detail" class="text-gray-600 text-[10px] mb-4 break-words"></p>
                        <div class="space-y-3">
                            <input id="master-gate-email" type="email" autocomplete="username" class="w-full m-inp !bg-black/60" placeholder="Master email">
                            <input id="master-gate-pass" type="password" autocomplete="current-password" class="w-full m-inp !bg-black/60" placeholder="Master password">
                            <button id="master-gate-go" class="w-full bg-[#FF7096] text-white font-black py-3 rounded-2xl text-[10px] uppercase tracking-widest">Sign in as master</button>
                            <button id="master-gate-out" class="w-full bg-white/5 border border-white/10 py-3 rounded-2xl text-[9px] font-black uppercase tracking-widest text-white/60" style="display:none">Sign out</button>
                            <p id="master-gate-err" class="text-red-400 text-[10px] break-words"></p>
                        </div>
                    </div>`;

                const headEl = document.getElementById('master-gate-head');
                const whyEl = document.getElementById('master-gate-why');
                const detailEl = document.getElementById('master-gate-detail');
                const emailEl = document.getElementById('master-gate-email');
                const passEl = document.getElementById('master-gate-pass');
                const goEl = document.getElementById('master-gate-go');
                const outEl = document.getElementById('master-gate-out');
                const errEl = document.getElementById('master-gate-err');

                headEl.textContent = wrongAccount ? 'Sync blocked: wrong account' : 'Sync blocked: master sign-in needed';
                whyEl.textContent = wrongAccount
                    ? 'This browser is signed in as ' + signedInAs + '. The registry is only readable by the master account, and the database rules refuse every other account.'
                    : 'The registry is only readable by the master account. Sign in once here and the list loads.';
                detailEl.textContent = o.error || (masterEmail ? 'Master account: ' + masterEmail : '');
                emailEl.value = masterEmail;

                if (wrongAccount) {
                    outEl.style.display = '';
                    outEl.textContent = 'Sign out of ' + signedInAs;
                    outEl.onclick = function() {
                        try { firebase.auth().signOut(); } catch (e) { /* already gone */ }
                        renderMasterGate({ reason: 'signed-out', masterEmail: masterEmail });
                    };
                }

                goEl.onclick = async function() {
                    const email = (emailEl.value || '').trim();
                    const pw = passEl.value || '';
                    errEl.textContent = '';
                    if (!email) { errEl.textContent = 'Enter the master email.'; return; }
                    if (!pw) { errEl.textContent = 'Enter the master password.'; return; }
                    goEl.disabled = true;
                    goEl.textContent = 'Signing in...';
                    try {
                        let res = null;
                        if (masterEmail && email.toLowerCase() === masterEmail.toLowerCase() && typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.bypassMasterLogin) {
                            res = await SanctuaryEngine.bypassMasterLogin(pw);
                        } else {
                            /* the console session ends with the tab, not with the device */
                            try { await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.SESSION); } catch (e) { }
                            const cred = await firebase.auth().signInWithEmailAndPassword(email, pw);
                            res = { success: !!(cred && cred.user) };
                        }
                        const user = firebase.auth().currentUser;
                        if (res && res.success && user && user.email && masterEmail && user.email.toLowerCase() === masterEmail.toLowerCase()) {
                            if (typeof o.onSuccess === 'function') { try { o.onSuccess(); } catch (e) { /* keep going */ } }
                            loadMasterUsers();
                            return;
                        }
                        if (res && res.success && user && user.email) {
                            errEl.textContent = 'Still signed in as ' + user.email + '. Sign out, then sign in as the master.';
                        } else {
                            errEl.textContent = (res && res.message) ? res.message : 'That password was not accepted.';
                        }
                    } catch (e) {
                        try { console.warn('master sign-in failed', e && e.message); } catch (x) {}
                        errEl.textContent = 'Sign-in failed. Try again in a moment.';
                    }
                    goEl.disabled = false;
                    goEl.textContent = 'Sign in as master';
                };
            };

            
            // The way into Master HQ when this browser is not the master yet. It is the
            // same sign-in card, shown on its own, so the page offers the door instead
            // of kicking them out. Nothing in the HQ opens until a master Firebase Auth
            // session exists; isMaster() is unchanged.
            window.offerMasterEntry = async function(reason) {
                let email = '';
                try {
                    if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.loadMasterConfig) {
                        await SanctuaryEngine.loadMasterConfig();
                        email = SanctuaryEngine.MASTER_EMAIL || '';
                    }
                } catch (e) { /* keep the built-in email */ }
                let box = document.getElementById('master-entry');
                if (!box) {
                    box = document.createElement('div');
                    box.id = 'master-entry';
                    box.className = 'fixed inset-0 z-[100001] bg-black/85 backdrop-blur-sm p-6 flex items-center justify-center';
                    box.innerHTML = '<div class="bg-[#1C1821] border border-[#FF7096]/30 rounded-[32px] p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">'
                        + '<div class="flex justify-between items-center mb-4">'
                        + '<h4 class="text-white font-black text-xl">Master HQ</h4>'
                        + '<button type="button" id="master-entry-close" class="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white/50 text-2xl">&#215;</button>'
                        + '</div><div id="master-entry-body"></div></div>';
                    document.body.appendChild(box);
                    box.querySelector('#master-entry-close').addEventListener('click', function () { box.remove(); });
                }
                window.renderMasterGate({
                    reason: 'signed-out',
                    masterEmail: email,
                    target: box.querySelector('#master-entry-body'),
                    onSuccess: function () {
                        box.remove();
                        const hq = document.getElementById('master-hq-admin');
                        if (hq) { gs('master-hq-admin', 'display', 'flex'); if (window.initMasterHQValues) window.initMasterHQValues(); }
                    }
                });
            };

            // One rule for every way in: open the HQ only for a real master session,
            // otherwise offer the sign-in.
            window.openHQIfMaster = async function() {
                try {
                    if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.loadMasterConfig) await SanctuaryEngine.loadMasterConfig();
                } catch (e) { /* keep going */ }
                const isM = (typeof SanctuaryEngine !== 'undefined') && SanctuaryEngine.isMaster();
                if (isM) {
                    const entry = document.getElementById('master-entry');
                    if (entry) entry.remove();
                    const hq = document.getElementById('master-hq-admin');
                    if (hq) { gs('master-hq-admin', 'display', 'flex'); if (window.initMasterHQValues) window.initMasterHQValues(); }
                    return;
                }
                if (window.offerMasterEntry) window.offerMasterEntry('hash');
            };

            /* Search the registry by vault name or by the vault's own id. The id is
               what the site registers and what the master looks up, so it is shown
               next to the name on every row. */
            window.filterVaultTree = function(q) {
                const term = String(q || '').trim().toLowerCase();
                const rows = document.querySelectorAll('#users-tree-container [data-vault-row]');
                let shown = 0;
                rows.forEach(function(row) {
                    const hay = (row.getAttribute('data-vault-name') || '') + ' ' + (row.getAttribute('data-vault-row') || '').toLowerCase();
                    const hit = !term || hay.indexOf(term) !== -1;
                    row.style.display = hit ? '' : 'none';
                    if (hit) shown++;
                });
                const note = document.getElementById('vault-search-note');
                if (note) note.textContent = !term ? '' : (shown ? (shown + ' found') : 'No vault matches that.');
                return shown;
            };

            window.openVaultById = async function() {
                const input = document.getElementById('vault-id-search');
                const id = String((input && input.value) || '').trim();
                if (!id) return;
                const note = document.getElementById('vault-search-note');
                if (note) note.textContent = 'Looking for ' + id + '...';
                if (!document.querySelector('#users-tree-container [data-vault-row]')) {
                    await window.loadMasterUsers();
                }
                let exists = false;
                try {
                    const snap = await window.firebaseData.ref('users/' + id).once('value');
                    exists = snap.exists();
                } catch (e) { exists = false; }
                if (!exists) {
                    const shown = window.filterVaultTree(id);
                    if (!shown && note) note.textContent = 'No vault with the id "' + id + '".';
                    return;
                }
                if (input) input.value = id;
                window.filterVaultTree(id);
                const row = document.querySelector('#users-tree-container [data-vault-row="' + id + '"]');
                if (row) {
                    row.style.display = '';
                    const head = row.querySelector('[data-action="toggleTree"]');
                    if (head) head.click();
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            };

            window.loadMasterUsers = function() {
                if (!window.firebaseData) return;
                const treeEl = document.getElementById('users-tree-container');
                if (!treeEl) return;

                treeEl.innerHTML = '<div class="text-center py-20"><div class="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div><p class="text-gray-500 font-black uppercase text-[10px] tracking-widest">Loading vaults...</p></div>';

                                // The database rules decide who may read /users: a Firebase Auth
                // account whose email is the master's. No password is stored anywhere
                // to sign in with any more, so when this browser is not the master the
                // page asks for the sign-in here instead of failing the read.
                (async function waitForAuthAndLoad() {
                    let masterEmail = 'admin_zekra_9454@zekra.com';
                    try {
                        if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.loadMasterConfig) {
                            await SanctuaryEngine.loadMasterConfig();
                            masterEmail = SanctuaryEngine.MASTER_EMAIL || masterEmail;
                        }
                    } catch (e) { /* keep the built-in master email */ }

                    let authUser = null;
                    try { authUser = firebase.auth ? firebase.auth().currentUser : null; } catch (e) { authUser = null; }

                    if (!authUser) {
                        renderMasterGate({ reason: 'signed-out', masterEmail: masterEmail });
                        return;
                    }
                    if (authUser.email && masterEmail && authUser.email.toLowerCase() !== masterEmail.toLowerCase()) {
                        renderMasterGate({ reason: 'wrong-account', masterEmail: masterEmail, signedInAs: authUser.email });
                        return;
                    }

                    
// ★ FORCE database reconnection with the new auth token
                    try {
                        window.firebaseData.goOffline();
                        window.firebaseData.goOnline();
                        // Wait a tick for reconnection
                        await new Promise(r => setTimeout(r, 500));
                    } catch(e) { /* reconnect best effort */ }

                    // Use once() instead of on() to avoid permission_denied on listener setup
                    try {
                        const snap = await window.firebaseData.ref('users').once('value');
                        const users = snap.val();
                        if (!users) {
                            treeEl.innerHTML = '<p class="text-center text-gray-500 py-20 font-black uppercase text-[10px]">No vaults yet.</p>';
                            return;
                        }

                        if (typeof SanctuaryEngine.syncAllVaultsToLookup === 'function') {
                            SanctuaryEngine.syncAllVaultsToLookup().catch(() => {});
                        }

                        /* A card is the link that opens a vault with no sign-in.
                           The console shows that link next to each side, because
                           the other link on this card - the signed-in one - does
                           nothing on a phone that has never signed in, and that is
                           the phone a customer's partner is holding. */
                        let treeCards = {};
                        try {
                            const cSnap = await window.firebaseData.ref('cards').once('value');
                            cSnap.forEach(function (c) {
                                const v = c.val() || {};
                                if (!v || !v.v) return;
                                const key = String(v.v);
                                (treeCards[key] = treeCards[key] || []).push({ token: String(c.key || ''), s: v.s === 'B' ? 'B' : 'A', on: v.on !== false });
                            });
                        } catch (e) { treeCards = {}; }
                        const cardTokenFor = function (folder, s) {
                            const list = treeCards[folder] || [];
                            for (let i = 0; i < list.length; i++) {
                                if (list[i].on && list[i].s === s && list[i].token) return list[i].token;
                            }
                            return '';
                        };

                        // Build the tree HTML
                        const allUsernames = Object.keys(users);
                        const sortedUsernames = allUsernames.sort((a, b) => {
                            const aIsS = a.toLowerCase().includes('soulmate');
                            const bIsS = b.toLowerCase().includes('soulmate');
                            if (aIsS && !bIsS) return -1;
                            if (!aIsS && bIsS) return 1;
                            return a.localeCompare(b, undefined, { numeric: true });
                        });

                        treeEl.innerHTML = sortedUsernames.map(username => {
                            const user = users[username];
                            const auth = user.settings?.dualAuth || {};
                            /* no invented names: twenty vaults all labelled
                               "Yossif and Partner B" cannot be told apart */
                            const nameA = auth.a_u || '';
                            const nameB = auth.b_u || '';
                            
                            const baseURL = window.location.origin + window.location.pathname;
                            const nfcA = `${baseURL}?v=${username}&side=A&n=${encodeURIComponent(nameA)}`;
                            const nfcB = `${baseURL}?v=${username}&side=B&n=${encodeURIComponent(nameB)}`;
                            /* the card link: the one that works on a phone that
                               has never signed in, and the one that goes on a
                               printed card */
                            const cardBase = window.location.origin + window.location.pathname.replace(/[^\/]*$/, '') + 'card.html?c=';
                            const cardTokenA = cardTokenFor(username, 'A');
                            const cardTokenB = cardTokenFor(username, 'B');
                            const cardLinkA = cardTokenA ? cardBase + cardTokenA : '';
                            const cardLinkB = cardTokenB ? cardBase + cardTokenB : '';
                            const isSoulmate = username.toLowerCase().includes('soulmate');

                            const vaultName = (user.settings && user.settings.vaultName)
                                ? user.settings.vaultName
                                : ((nameA && nameB) ? (nameA + ' and ' + nameB) : ('vault ' + username));
                            const searchKey = (vaultName + ' ' + username).toLowerCase();
                            return `
                                <div data-vault-row="${zkEscAttr(username)}" data-vault-name="${zkEscAttr(searchKey)}" class="bg-[#1C1821] rounded-[32px] border ${isSoulmate ? 'border-purple-500/20' : 'border-white/5'} overflow-hidden shadow-2xl transition-all mb-4 relative z-10">
                                    <div data-action="toggleTree" data-user="${zkEscAttr(username)}" class="p-5 sm:p-6 flex flex-wrap justify-between items-center gap-3 cursor-pointer hover:bg-white/5 transition-all">
                                        <div class="flex items-center gap-4 pointer-events-none">
                                            <div class="w-12 h-12 ${isSoulmate ? 'bg-purple-500/10 text-purple-400' : 'bg-white/5 text-gray-500'} rounded-2xl flex items-center justify-center relative">
                                                <i class="${isSoulmate ? 'ri-heart-3-line' : 'ri-shield-keyhole-line'} text-2xl"></i>
                                            </div>
                                            <div>
                                                <h4 class="text-white font-black text-xs tracking-widest flex items-center gap-2" dir="auto">${zkEsc(vaultName)}</h4>
                                                <p class="text-[9px] text-gray-500 font-bold tracking-widest flex items-center gap-1.5 mt-0.5">
                                                    <span class="text-gray-600 uppercase">ID</span>
                                                    <span class="font-mono normal-case text-purple-300/80 zk-id" dir="ltr" style="letter-spacing:0;unicode-bidi:isolate;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46vw;display:inline-block">${zkEsc(username)}</span>
                                                </p>
                                                <div class="flex items-center gap-3 mt-1.5 text-[8px] font-black uppercase tracking-widest">
                                                    <span id="presence-${zkEscAttr(username)}" class="flex items-center gap-1">
                                                        <span class="w-1.5 h-1.5 rounded-full bg-gray-500"></span> OFFLINE
                                                    </span>
                                                    <span id="devices-${zkEscAttr(username)}" class="text-gray-500">📱 --</span>
                                                    <span id="lastseen-${zkEscAttr(username)}" class="text-gray-600">🕒 --</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="flex items-center gap-2 flex-wrap justify-end shrink-0">
                                            <button data-action="deleteUser" data-user="${zkEscAttr(username)}" class="bg-red-500/10 text-red-400 p-2 rounded-xl hover:bg-red-500/20 transition-all border border-red-500/20 relative z-20">
                                                <i class="ri-delete-bin-line pointer-events-none"></i>
                                            </button>
                                            <button data-action="viewUser" data-user="${zkEscAttr(username)}" data-side="sideA" title="Open this vault's page with their content hidden" class="hq-mini" style="padding:8px 12px;position:relative;z-index:20">View</button>
                                            <button data-action="manageUser" data-user="${zkEscAttr(username)}" class="bg-white/5 text-white/40 text-[9px] font-black uppercase px-4 py-2 rounded-xl hover:bg-white/10 transition-all border border-white/5 relative z-20">Manage</button>
                                            <i id="tree-icon-${zkEscAttr(username)}" class="ri-arrow-down-s-line text-gray-500 tree-icon-${zkEscAttr(username)} transition-transform duration-300 pointer-events-none"></i>
                                        </div>
                                    </div>
                                    
                                    <div id="tree-content-${zkEscAttr(username)}" class="hidden border-t border-white/5 bg-black/20 p-6">
                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div class="bg-white/5 p-4 rounded-2xl border border-blue-500/10 flex justify-between items-center">
                                                <div>
                                                    <span class="text-[8px] font-black text-blue-500 uppercase block mb-1">Parent A</span>
                                                    <div class="text-[9px] text-gray-300 font-bold mt-2">👤 USER: ${zkEsc(nameA)}</div>
                                                    <div class="text-[9px] text-gray-300 font-bold mt-1">🔑 PASS: ${(auth.a_pv || auth.a_p) ? 'set' : 'N/A'}</div>
                                                    <div class="mt-2">
                                                        <div class="flex items-center gap-2">
                                                            <code class="text-blue-300 font-mono text-[10px] truncate max-w-[150px] block" title="${zkEscAttr(cardLinkA || 'no card yet')}">${zkEsc(cardLinkA || 'no card yet')}</code>
                                                            <button data-action="copyCard" data-user="${zkEscAttr(username)}" data-side="A" class="bg-blue-500/20 hover:bg-blue-500/40 text-blue-300 p-1 rounded transition-colors text-[10px] relative z-20 shrink-0" title="Copy the card link: it opens this vault on any phone, with no sign-in." aria-label="Copy the card link: it opens this vault on any phone, with no sign-in.">📋</button>
                                                        </div>
                                                        <div class="text-[8px] text-gray-300 font-bold mt-1 leading-snug">Card link: opens the vault on any phone, no sign-in.</div>
                                                        <div class="flex items-center gap-2 mt-2">
                                                            <code class="text-blue-400/60 font-mono text-[10px] truncate max-w-[150px] block" title="${zkEscAttr(nfcA)}">${zkEsc(nfcA)}</code>
                                                            <button data-action="copyNfc" data-val="${zkEscAttr(nfcA)}" class="bg-white/5 hover:bg-white/10 text-white/40 p-1 rounded transition-colors text-[10px] relative z-20 shrink-0" title="Signed-in link. It opens only on a device that is already signed in to this vault." aria-label="Signed-in link. It opens only on a device that is already signed in to this vault.">📋</button>
                                                        </div>
                                                        <div class="text-[8px] text-gray-600 font-bold mt-1 leading-snug">Signed-in link: opens by itself only on a device already signed in to this vault.</div>
                                                    </div>
                                                </div>
                                                <div class="flex gap-1">
                                                    <button data-action="viewUser" data-user="${zkEscAttr(username)}" data-side="sideA" title="Open this page with their content hidden" aria-label="Open this page with their content hidden" class="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all relative z-20"><i class="ri-eye-line pointer-events-none"></i></button>
                                                    <button data-action="editUser" data-user="${zkEscAttr(username)}" data-side="sideA" class="p-2 bg-white/5 hover:bg-white/10 text-white/50 rounded-lg transition-all relative z-20"><i class="ri-edit-line pointer-events-none"></i></button>
                                                </div>
                                            </div>
                                            <div class="bg-white/5 p-4 rounded-2xl border border-pink-500/10 flex justify-between items-center">
                                                <div>
                                                    <span class="text-[8px] font-black text-pink-500 uppercase block mb-1">Parent B</span>
                                                    <div class="text-[9px] text-gray-300 font-bold mt-2">👤 USER: ${zkEsc(nameB)}</div>
                                                    <div class="text-[9px] text-gray-300 font-bold mt-1">🔑 PASS: ${(auth.b_pv || auth.b_p) ? 'set' : 'N/A'}</div>
                                                    <div class="mt-2">
                                                        <div class="flex items-center gap-2">
                                                            <code class="text-pink-300 font-mono text-[10px] truncate max-w-[150px] block" title="${zkEscAttr(cardLinkB || 'no card yet')}">${zkEsc(cardLinkB || 'no card yet')}</code>
                                                            <button data-action="copyCard" data-user="${zkEscAttr(username)}" data-side="B" class="bg-pink-500/20 hover:bg-pink-500/40 text-pink-300 p-1 rounded transition-colors text-[10px] relative z-20 shrink-0" title="Copy the card link: it opens this vault on any phone, with no sign-in." aria-label="Copy the card link: it opens this vault on any phone, with no sign-in.">📋</button>
                                                        </div>
                                                        <div class="text-[8px] text-gray-300 font-bold mt-1 leading-snug">Card link: opens the vault on any phone, no sign-in.</div>
                                                        <div class="flex items-center gap-2 mt-2">
                                                            <code class="text-pink-400/60 font-mono text-[10px] truncate max-w-[150px] block" title="${zkEscAttr(nfcB)}">${zkEsc(nfcB)}</code>
                                                            <button data-action="copyNfc" data-val="${zkEscAttr(nfcB)}" class="bg-white/5 hover:bg-white/10 text-white/40 p-1 rounded transition-colors text-[10px] relative z-20 shrink-0" title="Signed-in link. It opens only on a device that is already signed in to this vault." aria-label="Signed-in link. It opens only on a device that is already signed in to this vault.">📋</button>
                                                        </div>
                                                        <div class="text-[8px] text-gray-600 font-bold mt-1 leading-snug">Signed-in link: opens by itself only on a device already signed in to this vault.</div>
                                                    </div>
                                                </div>
                                                <div class="flex gap-1">
                                                    <button data-action="viewUser" data-user="${zkEscAttr(username)}" data-side="sideB" title="Open this page with their content hidden" aria-label="Open this page with their content hidden" class="p-2 bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 rounded-lg transition-all relative z-20"><i class="ri-eye-line pointer-events-none"></i></button>
                                                    <button data-action="editUser" data-user="${zkEscAttr(username)}" data-side="sideB" class="p-2 bg-white/5 hover:bg-white/10 text-white/50 rounded-lg transition-all relative z-20"><i class="ri-edit-line pointer-events-none"></i></button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('');

                        // Setup event delegation
                        if (window._treeDelegatedListener) {
                            treeEl.removeEventListener('click', window._treeDelegatedListener);
                        }
                        
                        window._treeDelegatedListener = function(e) {
                            const btn = e.target.closest('[data-action]');
                            if (!btn) return;
                            
                            const action = btn.getAttribute('data-action');
                            const user = btn.getAttribute('data-user');
                            const side = btn.getAttribute('data-side');
                            const val = btn.getAttribute('data-val');
                            
                            if (action === 'toggleTree') toggleUserTree(user);
                            if (action === 'manageUser') { e.stopPropagation(); openSuperAdminPanel(user); }
                            if (action === 'deleteUser') { e.stopPropagation(); deleteUserAccount(user); }
                            if (action === 'copyNfc') copyToClipboard(val, btn);
                            if (action === 'copyCard') { e.stopPropagation(); window.zkCardEnsureAndCopy(user, side, btn); }
                            if (action === 'viewUser') viewUserSide(user, side);
                            if (action === 'editUser') editUserSide(user, side);
                        };
                        
                        treeEl.addEventListener('click', window._treeDelegatedListener);
                        
                        // Load presence data for each user
                        sortedUsernames.forEach(async (u) => {
                            try {
                                const [status, devCount, lastSeen] = await Promise.all([
                                    window.getPresenceStatus(u),
                                    window.getDeviceCount(u),
                                    window.getLastSeen(u)
                                ]);
                                const statusEl = document.getElementById('presence-' + u);
                                const devEl = document.getElementById('devices-' + u);
                                const lastSeenEl = document.getElementById('lastseen-' + u);
                                if (statusEl) {
                                    const dot = statusEl.querySelector('span');
                                    if (dot) dot.className = 'w-1.5 h-1.5 rounded-full ' + (status === 'online' ? 'bg-green-500' : 'bg-gray-500');
                                    statusEl.innerHTML = dot ? dot.outerHTML + ' ' + status.toUpperCase() : status.toUpperCase();
                                }
                                if (devEl) devEl.innerHTML = '📱 ' + devCount;
                                if (lastSeenEl) lastSeenEl.innerHTML = '🕒 ' + (status === 'online' ? 'NOW' : lastSeen);
                            } catch(e) {}
                        });
                        
                                        } catch (err) {
                        console.error("ZEKRA: Master user list read blocked:", err);
                        renderMasterGate({
                            reason: 'denied',
                            masterEmail: masterEmail,
                            signedInAs: (authUser && authUser.email) || '',
                            error: (err && err.message) ? err.message : 'The database refused the read.'
                        });
                    }

                })();
            };

            window.copyToClipboard = function(text, el) {
                navigator.clipboard.writeText(text).then(() => {
                    const original = el.innerText;
                    el.innerText = "COPIED!";
                    el.classList.add('text-green-400');
                    setTimeout(() => {
                        el.innerText = original;
                        el.classList.remove('text-green-400');
                    }, 1000);
                });
            };

            window.toggleUserTree = function(username) {
                const content = document.getElementById(`tree-content-${username}`);
                const icon = document.getElementById(`tree-icon-${username}`) || (CSS.escape ? document.querySelector(`.tree-icon-${CSS.escape(username)}`) : null);
                if (content) {
                    const isOpen = !content.classList.contains('hidden');
                    content.classList.toggle('hidden');
                    if (icon) icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
                }
            };

            /* One link or two: one opens both accounts, two give each partner their
               own so each claims with their own name. One is the default. */
            window.createInviteLink = function () {
                const box = document.getElementById('invite-new');
                if (!box) return;
                box.classList.remove('hidden');
                box.innerHTML = '<div class="bg-black/50 border border-[#FFD700]/30 rounded-2xl p-4">' +

                    '<p class="text-white/60 text-[11px] leading-relaxed mb-3">Two links, one vault. Link A is for one of them, link B for the other. The vault is created when the second one finishes, and it is named after the two of them.</p>' +
                    '<label for="invite-vault-id" class="block text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Vault id (optional)</label>' +
                    '<input id="invite-vault-id" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="48" placeholder="leave empty and one is made for you" class="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-[12px] text-white outline-none mb-1" dir="ltr">' +
                    '<p class="text-white/40 text-[10px] leading-relaxed mb-2">Letters, numbers, dashes and underscores. Whatever you type here becomes the vault id, exactly as typed, and it is what the row shows.</p>' +
                    '<p id="invite-vault-id-msg" class="text-[10px] font-bold mb-2" style="color:#FF8A8A"></p>' +
                    '<div class="flex flex-wrap gap-2">' +
                    '<button onclick="makeInvite(2)" class="bg-[#FFD700]/20 text-[#FFD700] border border-[#FFD700]/30 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Create the two links</button>' +
                    '</div></div>';
            };

            /* The sign-in only answers on the site's own host: the Firebase key is
               restricted to it, so a link built on a preview host or a mirror makes
               the client's account call fail. Build on the address the page is really
               served from when that is the site's own host, which keeps a copy of the
               site (Athr) minting its own links, and on the canonical root everywhere
               else. */
            window.zekraSiteBase = function () {
                try {
                    if (window.location.hostname === 'athr-nfc.github.io') {
                        return window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
                    }
                } catch (e) { }
                return 'https://athr-nfc.github.io/athr/';
            };

            window.makeInvite = async function (count) {
                const box = document.getElementById('invite-new');
                if (!box) return;
                /* the id he types, checked exactly as typed: no silent trimming,
                   no duplicate, no second version of what he wrote */
                const idField = document.getElementById('invite-vault-id');
                const idMsg = document.getElementById('invite-vault-id-msg');
                const typedId = idField ? String(idField.value || '') : '';
                const sayId = function (t) { if (idMsg) idMsg.textContent = t || ''; };
                sayId('');
                if (typedId) {
                    if (typedId !== typedId.trim()) { sayId('Remove the space at the start or the end of the id.'); return; }
                    if (!/^[A-Za-z0-9_-]{3,48}$/.test(typedId)) { sayId('Use 3 to 48 letters, numbers, dashes or underscores, nothing else.'); return; }
                    try {
                        const taken = await firebase.database().ref('users/' + typedId).once('value');
                        if (taken && taken.exists()) { sayId('There is already a vault with the id "' + typedId + '". Choose another.'); return; }
                    } catch (e) { sayId('Could not check that id (' + ((e && e.code) || 'error') + '). Try again.'); return; }
                }
                box.innerHTML = '<p class="text-gray-400 text-[10px] font-black uppercase tracking-widest">Creating...</p>';
                const makeToken = function () {
                    return Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function (b) {
                        return ('0' + b.toString(16)).slice(-2);
                    }).join('');
                };
                /* The site's sign-in only answers on its own address: the
                   Firebase key is restricted to it. A link built from
                   whatever address the console happens to be open on
                   (a preview host, a mirror) makes the client's account
                   call fail with auth/internal-error. Build every
                   invite on the canonical address instead. */
                const base = window.zekraSiteBase();
                const ttl = 7 * 24 * 3600 * 1000;
                /* creating a link is a master-only write: the rules check the signed-in
                   email, and a reloaded tab has the local session but no auth session.
                   Ask for it here instead of letting the write fail with a shrug. */
                let masterOk = false;
                try { masterOk = await SanctuaryEngine.ensureMasterAuth(); } catch (e) { masterOk = false; }
                if (!masterOk) {
                    box.innerHTML = '<div class="bg-black/50 border border-red-500/30 rounded-2xl p-4">' +
                        '<p class="text-red-300 text-[11px] leading-relaxed" dir="auto">Sign in again as the master before making a link. The link is written with your signed-in account, and this tab has lost that session.</p>' +
                        '</div>';
                    return;
                }
                try {
                    const user = firebase.auth().currentUser;
                    const by = (user && user.email) || 'master';

                    /* one token is the anchor for both people; the side travels in
                       the link, so the vault is made once, when the second one ends */
                    const token = makeToken();
                    const inviteRecord = {
                        state: 'open',
                        createdAt: Date.now(),
                        expiresAt: Date.now() + ttl,
                        by: by,
                        group: token.slice(0, 8),
                        mode: 'side',
                        side: 'both'
                    };
                    /* only when he typed one: the vault id is then exactly what
                       he typed, while the links still carry the secret token */
                    if (typedId) inviteRecord.vaultId = typedId;
                    await firebase.database().ref('invites/' + token).set(inviteRecord);
                    const links = [
                        { side: 'A', link: base + 'invite.html?t=' + token + '&s=A' },
                        { side: 'B', link: base + 'invite.html?t=' + token + '&s=B' }
                    ];
                    window.__lastInviteLink = links[0].link;
                    /* one copy button per link, each carrying its own full URL:
                       two links with one button left the second one uncopyable */
                    box.innerHTML = '<div class="bg-black/50 border border-[#FFD700]/30 rounded-2xl p-4">' +
                        '<p class="text-[10px] font-black uppercase tracking-widest text-[#FFD700] mb-2">' +
                        'Send each one to its own person' + '</p>' +
                        links.map(function (l) {
                            return '<div class="mt-3 rounded-xl bg-white/5 border border-white/10 p-3">' +
                                '<p class="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">' + ('link ' + l.side) + '</p>' +
                                '<p class="text-white/80 text-[11px] leading-relaxed break-all mb-2" dir="ltr" style="overflow-wrap:anywhere">' + l.link + '</p>' +
                                '<button type="button" data-link="' + l.link + '" data-side="' + l.side + '" onclick="copyInviteLink(this)" class="bg-white/10 border border-white/15 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Copy link ' + l.side + '</button>' +
                                '</div>';
                        }).join('') +
                        '<p class="text-white/40 text-[10px] mt-3">Expires in 7 days. Send link A to one of them and link B to the other.</p>' +
                        '</div>';
                    if (typeof loadMasterInvites === 'function') loadMasterInvites();
                } catch (e) {
                    /* say what failed: a shrug costs a night */
                    const code = (e && (e.code || e.message)) ? String(e.code || e.message) : 'unknown';
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not create the link (' + code + ').</p>';
                    try {
                        if (window.zkError) window.zkError.capture('invite-create', e, { component: 'create invite link', page: 'vault.html', severity: 'critical' });
                    } catch (x) { }
                }
            };

            window.copyInviteLink = function (btn) {
                const el = (btn && btn.getAttribute) ? btn : null;
                const link = (el && el.getAttribute('data-link')) || window.__lastInviteLink || '';
                if (!link) return;
                const label = 'Copy link ' + ((el && el.getAttribute('data-side')) || '');
                /* a copy at midnight has to look like it happened: the button turns
                   green, says so, and stays that way long enough to be believed */
                const done = function () {
                    if (!el) return;
                    const bg = el.style.background, fg = el.style.color, bd = el.style.borderColor;
                    el.textContent = 'Copied ✓';
                    el.style.background = 'rgba(16,185,129,.28)';
                    el.style.color = '#6EE7B7';
                    el.style.borderColor = 'rgba(16,185,129,.65)';
                    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
                    setTimeout(function () {
                        el.textContent = label;
                        el.style.background = bg; el.style.color = fg; el.style.borderColor = bd;
                    }, 2600);
                };
                const fallback = function () {
                    try {
                        const ta = document.createElement('textarea');
                        ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
                        document.body.appendChild(ta); ta.select();
                        document.execCommand('copy'); document.body.removeChild(ta);
                        done();
                    } catch (e) { /* nothing more we can do */ }
                };
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done).catch(fallback);
                else fallback();
            };

            window.loadMasterInvites = async function () {
                const box = document.getElementById('invite-list');
                if (!box) return;
                /* a local one: a global named `when` already exists in this page */
                const invWhen = function (ms) {
                    const n = Number(ms) || 0;
                    if (!n) return 'never';
                    /* an expiry is in the future: say "in 7 days", not "just now" */
                    if (n > Date.now()) {
                        const ahead = n - Date.now();
                        const h = Math.floor(ahead / 3600000);
                        if (h < 1) return 'in under an hour';
                        if (h < 48) return 'in ' + h + ' hr';
                        const d = Math.floor(h / 24);
                        return 'in ' + d + (d === 1 ? ' day' : ' days');
                    }
                    const mins = Math.floor((Date.now() - n) / 60000);
                    if (mins < 1) return 'just now';
                    if (mins < 60) return mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return hrs + ' hr ago';
                    const days = Math.floor(hrs / 24);
                    return days + (days === 1 ? ' day ago' : ' days ago');
                };
                const clean = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                try {
                    const snap = await firebase.database().ref('invites').once('value');
                    const rows = [];
                    snap.forEach(function (child) {
                        const v = child.val() || {};
                        /* the two-claim flow writes claims/{A,B}, not claim: read both */
                        const claims = v.claims || {};
                        rows.push({ token: child.key, vaultId: String(v.vaultId || ''), state: String(v.state || 'open'), at: Number(v.createdAt) || 0,
                            claim: v.claim || {}, claims: claims,
                            openedAt: Number((v.opened || {}).at) || 0, openedOn: String((v.opened || {}).device || ''),
                            expiresAt: Number(v.expiresAt) || 0, side: String(v.side || 'both') });
                    });
                    rows.sort(function (a, b) { return b.at - a.at; });
                    /* does the vault this invite makes already exist? one read per
                       claimed row, so a finished invite never offers to make a
                       second vault over the first */
                    await Promise.all(rows.slice(0, 20).map(function (r) {
                        if (!r.claims || (!r.claims.A && !r.claims.B)) return null;
                        /* The vault is filed under the id the master typed when he
                           made the invite, and under v<token> only when he typed
                           none. Reading v<token> every time is why a finished invite
                           with a typed id still said "open" and offered its links
                           again, while the vault sat there working. */
                        r.folder = r.vaultId || ('v' + r.token);
                        return firebase.database().ref('users/' + r.folder).once('value')
                            .then(function (snap) { r.vaultExists = snap.exists(); })
                            .catch(function () { r.vaultExists = false; });
                    }));
                    /* stay live: a client finishing a claim must appear here on
                       its own, without him reloading the console to look */
                    if (!window.__zkInviteWatch) {
                        window.__zkInviteWatch = true;
                        try {
                            firebase.database().ref('invites').on('value', function () {
                                if (window.__zkInviteWatchTimer) clearTimeout(window.__zkInviteWatchTimer);
                                window.__zkInviteWatchTimer = setTimeout(function () {
                                    if (typeof window.loadMasterInvites === 'function') window.loadMasterInvites();
                                }, 700);
                            });
                        } catch (e) { }
                    }
                    if (!rows.length) {
                        box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">No invitations yet.</p>';
                        return;
                    }
                    box.innerHTML = rows.slice(0, 20).map(function (r) {
                        const c = r.claim || {};
                        const nameA = (r.claims && r.claims.A && r.claims.A.him) || c.him || '';
                        const nameB = (r.claims && r.claims.B && r.claims.B.him) || c.partner || '';
                        let names;
                        if (nameA && nameB) names = clean(nameA) + ' and ' + clean(nameB);
                        else if (nameA) names = clean(nameA) + ' is in - waiting for the second link';
                        else if (nameB) names = clean(nameB) + ' is in - waiting for the first link';
                        else names = 'Waiting for a friend to open it';
                        if (r.vaultExists) names += ' - vault ' + clean(r.folder || r.vaultId || ('v' + r.token));
                        /* the join flow writes no state any more (the rules refused
                           that write), so this chip said "open" for every invite
                           ever made, finished ones included. Say what is really
                           there: who has claimed, and whether the vault exists. */
                        const cA = (r.claims && r.claims.A) || null;
                        const cB = (r.claims && r.claims.B) || null;
                        const claimAIn = !!(cA && (cA.him || cA.uid));
                        const claimBIn = !!(cB && (cB.him || cB.uid));
                        let stateLabel;
                        if (r.state === 'revoked') stateLabel = 'revoked';
                        else if (r.vaultExists || r.state === 'done') stateLabel = 'vault open';
                        else if (r.expiresAt && Date.now() > r.expiresAt) stateLabel = 'expired';
                        else if (claimAIn && claimBIn) stateLabel = 'both in';
                        else if (claimAIn || claimBIn) stateLabel = 'half in';
                        else stateLabel = 'open';
                        const wasClaimed = (r.state === 'claimed' || r.state === 'done' || r.vaultExists || claimAIn || claimBIn);
                        const openedLine = r.openedAt
                            ? '<p class="text-[10px] font-black uppercase tracking-widest text-blue-300 mt-1">opened ' + clean(invWhen(r.openedAt)) + (r.openedOn ? ' on ' + clean(r.openedOn) : '') + '</p>'
                            : (wasClaimed
                                ? '<p class="text-[10px] font-black uppercase tracking-widest text-gray-600 mt-1">claimed before opening was tracked</p>'
                                : '<p class="text-[10px] font-black uppercase tracking-widest text-gray-600 mt-1">not opened yet</p>');
                        const expLine = r.expiresAt
                            ? '<p class="text-[10px] font-black uppercase tracking-widest ' + (Date.now() > r.expiresAt ? 'text-red-300' : 'text-gray-500') + ' mt-1">' +
                              (Date.now() > r.expiresAt ? 'expired' : 'expires ' + clean(invWhen(r.expiresAt))) +
                              (r.side && r.side !== 'both' ? ' · side ' + clean(r.side) : '') + '</p>'
                            : '';
                        /* the two links are pure arithmetic on the token, so an open
                           invite can be copied again as often as he likes: nothing is
                           minted, nothing changes state. A link is never offered for a
                           revoked or expired invite, and only the half nobody has
                           claimed is offered for a half-claimed one. */
                        /* canonical, for the same reason as above */
                        const inviteBase = window.zekraSiteBase();
                        const isExpired = !!(r.expiresAt && Date.now() > r.expiresAt);
                        const isRevoked = (r.state === 'revoked');
                        const isDone = !!(r.vaultExists || r.state === 'done');
                        let copyRow = '';
                        if (!isDone && !isRevoked) {
                            /* a side counts as claimed only when a person is on it: a stray
                               record with no name (an opened link that never finished) used to
                               hide every copy button. */
                            const sideClaimed = function (side) {
                                const rec = r.claims && r.claims[side];
                                return !!(rec && (rec.him || rec.uid));
                            };
                            const claimA = sideClaimed('A');
                            const claimB = sideClaimed('B');
                            const wantSides = [];
                            if (!claimA) wantSides.push('A');
                            if (!claimB) wantSides.push('B');
                            if (isExpired) {
                                copyRow = '<p class="text-[10px] font-black uppercase tracking-widest text-amber-300 mt-3">Expired · its links no longer work</p>';
                            } else if (wantSides.length) {
                                copyRow = '<div class="mt-3 flex flex-wrap gap-2">' + wantSides.map(function (sd) {
                                    const link = inviteBase + 'invite.html?t=' + encodeURIComponent(r.token) + '&s=' + sd;
                                    return '<button type="button" data-link="' + clean(link) + '" data-side="' + sd + '" onclick="copyInviteLink(this)"' +
                                        ' style="min-height:46px" class="flex-1 min-w-[130px] bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/40 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest active:scale-95">Copy link ' + sd + '</button>';
                                }).join('') + '</div>';
                            }
                        }
                        let action = '';
                        if (isDone) {
                            /* the vault is already there: offering to create it again
                               is how a second vault gets made over the first */
                            action = '<p class="text-[10px] font-black uppercase tracking-widest text-emerald-400 mt-2">Vault opened' +
                                     (nameA && nameB ? ' · ' + clean(nameA) + ' and ' + clean(nameB) : '') + '</p>';
                        } else {
                            action = copyRow;
                            if (r.state === 'claimed') {
                                action += '<button onclick="openInviteVault(\'' + r.token + '\')" class="mt-3 mr-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest">Create their vault</button>' +
                                         '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest mt-2 hidden" id="inv-' + r.token + '-err"></p>';
                            }
                            if (r.state === 'open' || r.state === 'claimed') {
                                action += '<button onclick="revokeInvite(\'' + r.token + '\')" class="mt-3 mr-2 bg-red-500/10 text-red-300 border border-red-500/30 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest">Revoke</button>';
                            }
                        }
                        return '<div class="bg-black/40 border border-white/10 rounded-2xl p-4" id="inv-' + r.token + '">' +
                            /* the id has to come back exactly as it was stored: not
                               derived, not shortened, not hidden behind a finished vault */
                            '<p class="text-[9px] font-black uppercase tracking-widest text-white/30 mb-1">id ' +
                            '<span dir="ltr" style="font-family:ui-monospace,monospace;text-transform:none;letter-spacing:0">' + clean(r.vaultId || r.token) + '</span></p>' +
                            '<div class="flex items-center justify-between gap-3 mb-1">' +
                            '<span class="text-[10px] font-black uppercase tracking-widest text-white/50">' + clean(stateLabel) + '</span>' +
                            '<span class="text-[10px] font-black uppercase tracking-widest text-gray-600">' + (r.at ? new Date(r.at).toLocaleDateString() : '') + '</span>' +
                            '</div>' +
                            '<p class="text-white/90 text-[13px] break-words" dir="auto">' + names + '</p>' + openedLine + expLine + action +
                            '</div>';
                    }).join('');
                } catch (e) {
                    if (window.console) console.warn('invites:', (e && e.message) || e);
                    /* "nothing there" and "I could not read it" must never look the same */
                    var why = (e && (e.code || e.message)) ? String(e.code || e.message) : 'unknown';
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not read the invitations (' + clean(why) + ').</p>' +
                        '<p class="text-white/40 text-[10px] mt-1">Nothing is lost. The panel failed to read the list; the list is not empty.</p>';
                }
            };

            window.revokeInvite = async function (token) {
                try {
                    await firebase.database().ref('invites/' + token + '/state').set('revoked');
                    try { await firebase.database().ref('audit').push({ at: Date.now(), action: 'invite:revoked', target: token, actor: (firebase.auth().currentUser || {}).email || 'master', result: 'ok' }); } catch (_e) {}
                    /* The panel that showed the two links when this invite was
                       made is still on the screen, and copying from it now would
                       send a dead link to a real person. Revoked means the copy
                       buttons go, wherever they are. */
                    try {
                        var fresh = document.getElementById('invite-new');
                        if (fresh) fresh.innerHTML = '<p class="text-[10px] font-black uppercase tracking-widest text-red-300">Invite cancelled. Its links do not work any more.</p>';
                    } catch (_p) { }
                    if (typeof loadMasterInvites === 'function') loadMasterInvites();
                } catch (e) {}
            };

            window.openInviteVault = async function (token) {
                /* the invite may carry an id he typed; use it when it is there */
                let folder = 'v' + token;
                try {
                    const rec = await firebase.database().ref('invites/' + token + '/vaultId').once('value');
                    if (rec && rec.val()) folder = String(rec.val());
                } catch (e) { }
                try {
                    const already = await firebase.database().ref('users/' + folder).once('value');
                    if (already.exists()) {
                        if (typeof loadMasterInvites === 'function') loadMasterInvites();
                        return alert('That vault already exists (' + folder + '). Nothing was created.');
                    }
                } catch (e) { /* if the check cannot run, the create itself will refuse */ }
                /* the clients build their own vault. When he typed an id, this
                   button must not quietly create a second vault under the
                   generated one. */
                if (folder !== 'v' + token) {
                    return alert('This invite uses the id you typed (' + folder + '). The vault is made by the two of them when the second one finishes.');
                }
                const row = document.getElementById('inv-' + token);
                const err = document.getElementById('inv-' + token + '-err');
                const say = function (text) {
                    if (!err) return;
                    err.textContent = text;
                    err.classList.remove('hidden');
                };
                if (err) err.classList.add('hidden');
                const btn = row && row.querySelector('button');
                if (btn) { btn.disabled = true; btn.textContent = 'Opening...'; }
                try {
                    const out = await SanctuaryEngine.createVaultFromInvite(token);
                    if (typeof loadMasterInvites === 'function') loadMasterInvites();
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                    return out;
                } catch (e) {
                    say((e && e.message) ? e.message : 'That did not work. Nothing was spent; try again.');
                    if (btn) { btn.disabled = false; btn.textContent = 'Create their vault'; }
                }
            };

            window.loadMasterFeedback = async function () {
                const box = document.getElementById('feedback-list');
                if (!box) return;
                const clean = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const when = function (ms) {
                    const d = new Date(Number(ms) || 0);
                    const mins = Math.floor((Date.now() - d.getTime()) / 60000);
                    if (mins < 1) return 'just now';
                    if (mins < 60) return mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return hrs + ' hr ago';
                    return d.toLocaleDateString();
                };
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                try {
                    const snap = await firebase.database().ref('feedback').once('value');
                    const rows = [];
                    snap.forEach(function (child) {
                        const v = child.val() || {};
                        if (String(v.kind || '') === 'support') return; /* those live in the Support card */
                        rows.push({ t: String(v.t || ''), at: Number(v.at) || 0, page: String(v.page || ''), uid: String(v.uid || '') });
                    });
                    rows.sort(function (a, b) { return b.at - a.at; });
                    if (!rows.length) {
                        box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Nothing yet.</p>';
                        return;
                    }
                    box.innerHTML = rows.map(function (r) {
                        // the whole id: a cut-off one cannot be looked up anywhere
                        const who = r.uid ? ('signed in · ' + r.uid) : 'not signed in';
                        return '<div class="bg-black/40 border border-white/10 rounded-2xl p-4">' +
                            '<div class="flex items-center justify-between mb-2 gap-3">' +
                            '<span class="text-[10px] font-black uppercase tracking-widest text-emerald-300">' + clean(r.page || 'site') + '</span>' +
                            '<span class="text-[10px] font-black uppercase tracking-widest text-gray-500">' + clean(when(r.at)) + '</span>' +
                            '</div>' +
                            '<p class="text-white/90 text-[13px] leading-relaxed whitespace-pre-wrap break-words" dir="auto">' + clean(r.t) + '</p>' +
                            '<p class="text-[9px] font-black uppercase tracking-widest text-gray-600 mt-2">' + clean(who) + '</p>' +
                            '</div>';
                    }).join('');
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load feedback.</p>';
                }
            };

            /* ---------------- SUPPORT ----------------
               A ticket is one row in feedback marked kind:'support'. The state of a
               ticket lives in master_logs/support/<key>, which only the master may
               write, so the round trip needs no new rule. No replies, no email. */
            window.loadSupport = async function () {
                const box = document.getElementById('support-list');
                if (!box) return;
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                const esc = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const when = function (ms) {
                    const n = Number(ms) || 0;
                    if (!n) return 'no time';
                    const mins = Math.floor((Date.now() - n) / 60000);
                    if (mins < 1) return 'just now';
                    if (mins < 60) return mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return hrs + (hrs === 1 ? ' hr ago' : ' hr ago');
                    const days = Math.floor(hrs / 24);
                    return days + (days === 1 ? ' day ago' : ' days ago');
                };
                try {
                    const reads = [
                        firebase.database().ref('feedback').once('value'),
                        firebase.database().ref('master_logs/support').once('value').catch(function () { return null; })
                    ];
                    const results = await Promise.all(reads);
                    const fbSnap = results[0];
                    const states = (results[1] && results[1].val()) || {};
                    const rows = [];
                    fbSnap.forEach(function (child) {
                        const v = child.val() || {};
                        if (String(v.kind || '') !== 'support') return;
                        const st = states[child.key] || {};
                        rows.push({
                            key: String(child.key || ''),
                            text: String(v.t || ''),
                            at: Number(v.at) || 0,
                            screen: String(v.screen || v.page || ''),
                            uid: String(v.uid || ''),
                            shot: String(v.shot || ''),
                            status: String(st.status || 'open')
                        });
                    });
                    if (!rows.length) {
                        box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Nothing reported yet.</p>';
                        return;
                    }
                    const rank = { open: 0, reviewing: 1, resolved: 2 };
                    rows.sort(function (a, b) {
                        const ra = rank[a.status] == null ? 3 : rank[a.status];
                        const rb = rank[b.status] == null ? 3 : rank[b.status];
                        if (ra !== rb) return ra - rb;
                        return b.at - a.at;
                    });
                    box.innerHTML = rows.slice(0, 40).map(function (r) {
                        const tone = r.status === 'resolved' ? 'text-emerald-400' : (r.status === 'reviewing' ? 'text-amber-300' : 'text-sky-300');
                        const shot = r.shot
                            ? '<a href="' + esc(r.shot) + '" target="_blank" rel="noopener" class="text-[9px] font-black uppercase tracking-widest text-blue-300 underline">screenshot</a>'
                            : '';
                        const buttons = r.status === 'resolved'
                            ? '<button onclick="setSupportStatus(\'' + esc(r.key) + '\',\'reviewing\',\'' + esc(r.uid) + '\')" class="mt-3 bg-white/5 border border-white/10 text-white/60 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Reopen</button>'
                            : '<button onclick="setSupportStatus(\'' + esc(r.key) + '\',\'reviewing\',\'' + esc(r.uid) + '\')" class="mt-3 mr-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Reviewing</button>' +
                              '<button onclick="replySupport(\'' + esc(r.key) + '\',\'' + esc(r.uid) + '\')" class="mt-3 mr-2 bg-white/5 border border-white/10 text-white/70 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Reply</button>' +
                              '<button onclick="setSupportStatus(\'' + esc(r.key) + '\',\'resolved\',\'' + esc(r.uid) + '\')" class="mt-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Resolved</button>';
                        return '<div class="bg-black/40 border border-white/10 rounded-2xl p-4">' +
                            '<div class="flex items-center justify-between gap-3 mb-2">' +
                            '<span class="text-[10px] font-black uppercase tracking-widest ' + tone + '">' + esc(r.status) + '</span>' +
                            '<span class="text-[10px] font-black uppercase tracking-widest text-gray-500">' + esc(when(r.at)) + '</span>' +
                            '</div>' +
                            '<p class="text-white/90 text-[13px] leading-relaxed whitespace-pre-wrap break-words" dir="auto">' + esc(r.text) + '</p>' +
                            '<p class="text-[9px] font-black uppercase tracking-widest text-gray-600 mt-2">' + esc(r.screen || 'unknown screen') + (r.uid ? ' · ' + esc(r.uid) : '') + (shot ? ' · ' + shot : '') + '</p>' +
                            buttons +
                            '</div>';
                    }).join('');
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load the reports.</p>';
                }
            };

            window.setSupportStatus = async function (key, status, uid, reply) {
                if (!key) return;
                try {
                    var state = { status: String(status), at: Date.now() };
                    if (reply) state.reply = String(reply).slice(0, 800);
                    await firebase.database().ref('master_logs/support/' + key).set(state);
                    /* the console's copy is readable only by the master, so the
                       person who reported gets the same state under their own
                       vault, where they can read it and the master can write it */
                    if (uid) {
                        try { await firebase.database().ref('users/' + uid + '/support/' + key).set(state); } catch (e2) { }
                    }
                    if (typeof window.loadSupport === 'function') window.loadSupport();
                } catch (e) {
                    alert('Could not save that: ' + ((e && e.message) || e));
                }
            };

            window.replySupport = async function (key, uid) {
                if (!key) return;
                var line = prompt('One line back to them. It shows up in their settings under their ticket.');
                if (line === null) return;
                line = String(line).trim();
                if (!line) return;
                await window.setSupportStatus(key, 'reviewing', uid, line);
            };

            /* What the person sees: their own reports, and where each one stands. */
            window.zkPaintMyReports = function () {
                var box = document.getElementById('zk-feedback-mine');
                if (!box) return;
                var mine = [];
                try { mine = JSON.parse(localStorage.getItem('zk_my_reports') || '[]'); } catch (e) { mine = []; }
                if (!mine.length) { box.style.display = 'none'; return; }
                box.style.display = 'block';
                var uid = vaultId();
                var clean = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>]/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c];
                    });
                };
                box.innerHTML = mine.slice(0, 5).map(function (r) {
                    return '<div class="bg-white border border-gray-100 rounded-2xl p-3 mb-2 shadow-sm">' +
                        '<div class="flex items-center justify-between gap-2 mb-1">' +
                        '<span class="text-[9px] font-black uppercase tracking-widest text-[#ff7096]">#' + clean(String(r.key || '').slice(-6)) + '</span>' +
                        '<span class="text-[9px] font-black uppercase tracking-widest text-gray-400" data-zk-rep="' + clean(r.key || '') + '">sent</span>' +
                        '</div>' +
                        '<p class="text-[11px] text-gray-500" dir="auto" style="line-height:1.6">' + clean(String(r.t || '').slice(0, 140)) + '</p>' +
                        '<p class="text-[11px] text-gray-700 mt-1" dir="auto" data-zk-reply="' + clean(r.key || '') + '" style="line-height:1.6"></p>' +
                        '</div>';
                }).join('');
                if (!uid || !window.firebase || !firebase.database) return;
                mine.slice(0, 5).forEach(function (r) {
                    if (!r.key) return;
                    firebase.database().ref('users/' + uid + '/support/' + r.key).once('value').then(function (snap) {
                        var v = snap.val();
                        if (!v) return;
                        var st = box.querySelector('[data-zk-rep="' + r.key + '"]');
                        if (st) {
                            st.textContent = v.status === 'resolved' ? 'resolved' : (v.status === 'reviewing' ? 'we are on it' : 'sent');
                            st.style.color = v.status === 'resolved' ? '#059669' : (v.status === 'reviewing' ? '#B45309' : '#9ca3af');
                        }
                        var rp = box.querySelector('[data-zk-reply="' + r.key + '"]');
                        if (rp && v.reply) rp.textContent = v.reply;
                    }).catch(function () { });
                });
            };

            /* The room's own form. It writes one feedback row, which the rules let
               any visitor create, and nothing else. */
            window.openSupport = function () {
                const ov = document.getElementById('support-overlay');
                if (!ov) return;
                const msg = document.getElementById('support-msg');
                if (msg) { msg.textContent = ''; msg.className = 'text-[10px] font-black uppercase tracking-widest text-gray-400 mt-2'; }
                const where = document.getElementById('support-where');
                if (where) where.value = (location.pathname.split('/').pop() || 'vault.html');
                const ta = document.getElementById('support-text');
                if (ta) ta.value = '';
                ov.classList.remove('hidden');
                ov.style.display = 'flex';
                setTimeout(function () { try { if (ta) ta.focus(); } catch (e) { } }, 80);
            };
            /* The console header's support button. Same form, same write, one
               difference: the ticket names the console instead of the room. */
            window.openSupportFromConsole = function () {
                window.openSupport();
                const where = document.getElementById('support-where');
                if (where) where.value = 'master console';
            };
            window.closeSupport = function () {
                const ov = document.getElementById('support-overlay');
                if (!ov) return;
                ov.style.display = 'none';
                ov.classList.add('hidden');
            };
            window.sendSupport = async function () {
                const ta = document.getElementById('support-text');
                const where = document.getElementById('support-where');
                const fileEl = document.getElementById('support-file');
                const msg = document.getElementById('support-msg');
                const btn = document.getElementById('support-send');
                const say = function (text, tone) {
                    if (!msg) return;
                    msg.textContent = text;
                    msg.className = 'text-[10px] font-black uppercase tracking-widest mt-2 ' + (tone === 'bad' ? 'text-red-400' : (tone === 'ok' ? 'text-emerald-500' : 'text-gray-400'));
                };
                const text = ta ? ta.value.trim() : '';
                if (text.length < 4) { say('Write what happened first.', 'bad'); return; }
                if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
                try {
                    let shot = '';
                    const file = fileEl && fileEl.files && fileEl.files[0];
                    if (file) {
                        try {
                            const blob = (typeof compressToBlob === 'function') ? await compressToBlob(file, 1200, 0.7) : file;
                            shot = await uploadToStorage(blob, 'support/' + Date.now() + '.jpg', 'auto');
                        } catch (upErr) { shot = ''; }
                    }
                    const screen = String((where && where.value) || 'vault.html').slice(0, 120);
                    const row = { t: text.slice(0, 1200), at: Date.now(), page: screen, kind: 'support', screen: screen };
                    if (shot) row.shot = String(shot).slice(0, 500);
                    try {
                        if (typeof currentUser !== 'undefined' && currentUser && currentUser !== 'guest') row.uid = String(currentUser).slice(0, 128);
                    } catch (e) { }
                    /* keep the row's own key: it is the only handle the person
                       can quote back to us, and the settings box already shows
                       one. Same wording here so both doors read the same. */
                    const pushed = await firebase.database().ref('feedback').push(row);
                    const ticket = String((pushed && pushed.key) || '').slice(-6);
                    say(ticket ? ('Sent. Ticket #' + ticket + ' - it is in the support list now.') : 'Sent. It is in the support list now.', 'ok');
                    if (ta) ta.value = '';
                    if (fileEl) fileEl.value = '';
                    setTimeout(function () { window.closeSupport(); }, 1400);
                } catch (e) {
                    say('Could not send it: ' + ((e && e.message) || 'the database refused'), 'bad');
                } finally {
                    if (btn) { btn.disabled = false; btn.textContent = 'Send report'; }
                }
            };

            /* The Error Center: one row per distinct failure, with its count,
               its page and the vault it came from. Nothing private is stored on
               the row, so nothing private is shown here. */
            window.__errState = { severity: 'all', status: 'open', rows: [], alerts: 0 };

            function errWhen(ms) {
                const n = Number(ms) || 0;
                if (!n) return 'never';
                const mins = Math.floor((Date.now() - n) / 60000);
                if (mins < 1) return 'just now';
                if (mins < 60) return mins + ' min ago';
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return hrs + ' hr ago';
                const days = Math.floor(hrs / 24);
                return days + (days === 1 ? ' day ago' : ' days ago');
            }

            function errClean(v) {
                return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                });
            }

            window.setErrFilter = function (kind, value) {
                window.__errState[kind] = value;
                const row = document.getElementById(kind === 'severity' ? 'err-sev' : 'err-status');
                if (row) Array.prototype.forEach.call(row.querySelectorAll('button'), function (b) {
                    const on = b.getAttribute('data-f') === value;
                    b.className = 'err-chip ' + (on ? 'bg-white/10 text-white' : 'bg-white/5 text-white/50') + ' px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest';
                });
                window.renderErrors();
            };

            window.renderErrors = function () {
                const box = document.getElementById('errors-list');
                if (!box) return;
                const st = window.__errState;
                const rows = st.rows.filter(function (r) {
                    const sevOk = st.severity === 'all' || String(r.severity) === st.severity;
                    const stOk = st.status === 'all' || String(r.status) === st.status;
                    return sevOk && stOk;
                });
                const alert = document.getElementById('err-alert');
                if (alert) {
                    alert.hidden = !st.alerts;
                    alert.textContent = st.alerts ? (st.alerts + ' new critical error' + (st.alerts === 1 ? '' : 's') + ' waiting') : '';
                }
                if (!rows.length) {
                    box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Nothing here.</p>';
                    return;
                }
                box.innerHTML = rows.map(function (r) {
                    const tone = r.severity === 'critical' ? 'text-red-400' : (r.severity === 'error' ? 'text-amber-400' : 'text-blue-300');
                    const done = String(r.status) === 'resolved';
                    return '<div class="bg-black/40 border border-white/10 rounded-2xl p-4">' +
                        '<div class="flex items-center justify-between gap-3 mb-1">' +
                        '<span class="text-[10px] font-black uppercase tracking-widest ' + tone + '">' + errClean(r.severity) + ' · ' + errClean(r.category) + '</span>' +
                        '<span class="text-[10px] font-black uppercase tracking-widest text-gray-500">' + errClean(errWhen(r.lastSeen)) + '</span>' +
                        '</div>' +
                        '<p class="text-white/90 text-[13px] break-words" dir="auto">' + errClean(r.title) + '</p>' +
                        '<p class="text-[10px] font-black uppercase tracking-widest text-gray-500 mt-2">' +
                        errClean(r.page) + (r.vault ? ' · vault ' + errClean(r.vault) : '') + ' · seen ' + (Number(r.count) || 1) + ' time' + ((Number(r.count) || 1) === 1 ? '' : 's') +
                        '</p>' +
                        '<div class="flex flex-wrap gap-2 mt-3">' +
                        '<button onclick="setErrorStatus(\'' + errClean(r.fingerprint) + '\',\'' + (done ? 'open' : 'resolved') + '\')" class="bg-white/5 border border-white/10 text-white/70 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest">' + (done ? 'Reopen' : 'Mark resolved') + '</button>' +
                        '<button onclick="setErrorStatus(\'' + errClean(r.fingerprint) + '\',\'acknowledged\')" class="bg-white/5 border border-white/10 text-white/70 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest">Acknowledge</button>' +
                        '</div></div>';
                }).join('');
            };

            window.setErrorStatus = async function (fp, status) {
                try {
                    await firebase.database().ref('errors/' + fp + '/status').set(status);
                    const row = window.__errState.rows.filter(function (r) { return r.fingerprint === fp; })[0];
                    if (row) row.status = status;
                    window.renderErrors();
                } catch (e) {}
            };

            window.loadErrors = async function () {
                const box = document.getElementById('errors-list');
                if (!box) return;
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                try {
                    const snap = await firebase.database().ref('errors').once('value');
                    const rows = [];
                    snap.forEach(function (child) {
                        const v = child.val() || {};
                        rows.push({
                            fingerprint: String(v.fingerprint || child.key),
                            title: String(v.title || 'Unknown error'),
                            category: String(v.category || 'runtime'),
                            page: String(v.page || ''),
                            vault: String(v.vault || ''),
                            severity: String(v.severity || 'error'),
                            status: String(v.status || 'open'),
                            count: Number(v.count) || 1,
                            firstSeen: Number(v.firstSeen) || 0,
                            lastSeen: Number(v.lastSeen) || 0
                        });
                    });
                    rows.sort(function (a, b) { return b.lastSeen - a.lastSeen; });
                    window.__errState.rows = rows;
                    try {
                        const a = await firebase.database().ref('alerts').once('value');
                        let n = 0;
                        a.forEach(function (c) { const v = c.val() || {}; if (!v.seen) n++; });
                        window.__errState.alerts = n;
                    } catch (e) { window.__errState.alerts = 0; }
                    window.renderErrors();
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load the errors.</p>';
                }
            };

            /* The numbers the console opens on, each read from the database rather
               than kept as a tally that can drift. A node this console cannot read
               says so instead of showing a zero that looks like an answer. */
            window.loadOverviewCounts = async function () {
                const grid = document.getElementById('ov-grid');
                const note = document.getElementById('ov-note');
                if (!grid) return;
                window.hqReading(grid, 'the counts');
                const db = firebase.database();
                const cell = function (label, value, tone) {
                    /* one cell style for the whole console: same tile as This week */
                    return '<div class="hq-stat">' +
                        '<b' + (tone ? ' style="color:' + tone + '"' : '') + '>' + value + '</b>' +
                        '<span>' + label + '</span></div>';
                };
                const unreadable = [];
                const count = async function (path, filter) {
                    try {
                        const snap = await db.ref(path).once('value');
                        let n = 0;
                        snap.forEach(function (c) { if (!filter || filter(c.val() || {})) n++; });
                        return n;
                    } catch (e) { unreadable.push(path); return null; }
                };
                const show = function (n) { return n === null ? '—' : String(n); };
                const now = Date.now();

                const vaults = await count('users');
                let devices = null, online = 0;
                try {
                    const snap = await db.ref('users').once('value');
                    devices = 0;
                    snap.forEach(function (c) {
                        const node = c.val() || {};
                        /* the room writes users/<id>/sessions; reading settings.sessions
                           here is why every device count read zero */
                        const sess = node.sessions || {};
                        Object.keys(sess).forEach(function (k) {
                            devices++;
                            const seen = Number((sess[k] || {}).lastSeen) || 0;
                            if (seen && now - seen < 15 * 60000) online++;
                        });
                    });
                } catch (e) { if (unreadable.indexOf('users') === -1) unreadable.push('users'); }

                /* The state field stopped being written when the join flow dropped
                   its claim write, so both numbers read from what is really there:
                   the claims, and whether the invite can still be used. */
                const invClaims = function (v) {
                    const c = (v && v.claims) || {};
                    const a = !!(c.A && (c.A.him || c.A.uid));
                    const b = !!(c.B && (c.B.him || c.B.uid));
                    return { any: a || b, both: a && b };
                };
                const invitesOpen = await count('invites', function (v) {
                    const st = (v && v.state) || 'open';
                    if (st === 'revoked' || st === 'done') return false;
                    if (v && v.expiresAt && Date.now() > v.expiresAt) return false;
                    return !invClaims(v).both;
                });
                const invitesClaimed = await count('invites', function (v) {
                    const st = (v && v.state) || 'open';
                    if (st === 'claimed' || st === 'done') return true;
                    return invClaims(v).any;
                });
                const feedback = await count('feedback');

                window.hqFillBox(grid,
                    cell('Vaults', show(vaults)) +
                    cell('Devices', show(devices)) +
                    cell('Online now', show(devices === null ? null : online), '#3E9B6B') +
                    cell('Invites open', show(invitesOpen)) +
                    cell('Invites claimed', show(invitesClaimed)) +
                    cell('Feedback', show(feedback)));
                if (note) {
                    note.textContent = unreadable.length
                        ? ('not readable yet: ' + unreadable.join(', ') + ' - that node may not exist until its first write')
                        : '';
                }
            };

            /* Every device this vault has been opened on: what it is, when it first
               signed in, when it was last here. Revoking one needs the Admin SDK,
               which this project does not have, so there is no button that lies. */
            window.loadSupDevices = async function (folder) {
                const box = document.getElementById('sup-devices');
                const count = document.getElementById('sup-device-count');
                if (!box) return;
                const esc = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const ago = function (ms) {
                    const n = Number(ms) || 0;
                    if (!n) return 'never';
                    const mins = Math.floor((Date.now() - n) / 60000);
                    if (mins < 1) return 'just now';
                    if (mins < 60) return mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return hrs + ' hr ago';
                    const days = Math.floor(hrs / 24);
                    return days + (days === 1 ? ' day ago' : ' days ago');
                };
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                try {
                    const snap = await firebase.database().ref('users/' + folder + '/sessions').once('value');
                    const rows = [];
                    snap.forEach(function (c) {
                        const v = c.val() || {};
                        rows.push({
                            device: String(v.device || 'Browser'),
                            platform: String(v.platform || ''),
                            side: String(v.side || 'A'),
                            first: Number(v.at) || 0,
                            last: Number(v.lastSeen) || Number(v.at) || 0
                        });
                    });
                    rows.sort(function (a, b) { return b.last - a.last; });
                    if (count) count.textContent = rows.length + (rows.length === 1 ? ' device' : ' devices');
                    if (!rows.length) {
                        box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">No device has opened this vault yet.</p>';
                        return;
                    }
                    box.innerHTML = rows.map(function (r) {
                        return '<div class="flex items-start justify-between gap-3 border border-white/10 rounded-xl p-3">' +
                            '<div class="min-w-0">' +
                            '<p class="text-white/85 text-[12px] font-black">' + esc(r.device) + (r.platform ? ' · ' + esc(r.platform) : '') + '</p>' +
                            '<p class="text-[9px] font-black uppercase tracking-widest text-gray-600 mt-1">first seen ' + esc(ago(r.first)) + ' · side ' + esc(r.side) + '</p>' +
                            '</div>' +
                            '<span class="text-[9px] font-black uppercase tracking-widest ' + (Date.now() - r.last < 3600000 ? 'text-emerald-300' : 'text-gray-500') + '">' + esc(ago(r.last)) + '</span>' +
                            '</div>';
                    }).join('');
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load the devices.</p>';
                }
            };

            /* Every vault, how many devices it is open on, and when each device
               was last here. Read straight from users/, which only the master can
               read, so nothing of it is guessed or cached. */
            /* Only the master may delete a vault, so this is a button he presses,
               never something that runs on its own. */
            window.deleteVaultNode = async function (folder) {
                if (!folder) return;
                if (!window.confirm('Delete the vault ' + folder + '? This removes its data and cannot be undone.')) return;
                try {
                    if (window.ZKSafety) ZKSafety.allowDestroy('users/' + folder);
                    await firebase.database().ref('users/' + folder).remove();
                    /* A clean erase. The card tokens are keyed by token and the
                       room keeps a few nodes outside users/, so removing the
                       vault on its own left every card link pointing at a folder
                       that no longer existed. The vault is already gone, so each
                       of these is best effort: what is refused is reported, not
                       swallowed. */
                    var eraseLeft = [];
                    var eraseStep = async function (label, fn) {
                        try { await fn(); } catch (e) { eraseLeft.push(label + ' (' + ((e && (e.code || e.message)) || 'refused') + ')'); }
                    };
                    await eraseStep('card links', async function () {
                        var db0 = firebase.database();
                        var cSnap = await db0.ref('cards').once('value');
                        var kill = [];
                        cSnap.forEach(function (c) { var v = c.val() || {}; if (String(v.v || '') === String(folder)) kill.push(c.key); });
                        await Promise.all(kill.map(function (k) { return db0.ref('cards/' + k).remove(); }));
                    });
                    var erasePaths = ['presence', 'dq', 'together', 'knowme', 'knowme_meta', 'plant_meta', 'safety_audit'];
                    var eraseJobs = [];
                    for (var eraseI = 0; eraseI < erasePaths.length; eraseI++) {
                        (function (p) { eraseJobs.push(eraseStep(p, function () { return firebase.database().ref(p + '/' + folder).remove(); })); })(erasePaths[eraseI]);
                    }
                    /* waited for, not fired and forgotten: the report below is
                       only true if every attempt has already answered */
                    await Promise.all(eraseJobs);
                    if (eraseLeft.length) alert('Erased ' + folder + '. These could not be cleared: ' + eraseLeft.join('; '));
                    try { await firebase.database().ref('admin_recovery/partner_lookup').once('value').then(function (sn) {
                        const all = sn.val() || {}, kill = [];
                        Object.keys(all).forEach(function (k) { if (all[k] && all[k].folder === folder) kill.push(k); });
                        return Promise.all(kill.map(function (k) { return firebase.database().ref('admin_recovery/partner_lookup/' + k).remove(); }));
                    }); } catch (e) { /* the vault is gone either way */ }
                    if (typeof loadMasterVaults === 'function') loadMasterVaults();
                } catch (e) {
                    alert('Could not delete it: ' + ((e && (e.code || e.message)) || 'unknown'));
                }
            };

            window.copyJunkVaultList = function () {
                const list = (window.__junkVaults || []).join('\n');
                if (!list) { alert('No test leftovers found.'); return; }
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(list).catch(function () {});
                alert(list);
            };

            /* --- Cards: a key, not a login ---------------------------------
               A card link carries one random token. That token is the local part
               of a Firebase Auth identity that exists for that card alone, and
               the rules let that identity read this one vault and nothing else.
               So a card opens the vault with no sign-in, and killing one card is
               one atomic write: the card node and the vault's slot for it. The
               other card, the couple's own sign-in and the vault are untouched. */
            window.zkCardSlotsHtml = function (folder, list) {
                const clean = function (v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9_@.-]/g, ''); };
                const when = function (ms) {
                    const n = Number(ms) || 0;
                    if (!n) return 'never opened';
                    const mins = Math.floor((Date.now() - n) / 60000);
                    if (mins < 1) return 'opened just now';
                    if (mins < 60) return 'opened ' + mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return 'opened ' + hrs + (hrs === 1 ? ' hr ago' : ' hrs ago');
                    const days = Math.floor(hrs / 24);
                    return 'opened ' + days + (days === 1 ? ' day ago' : ' days ago');
                };
                const bySlot = { A: null, B: null };
                (list || []).forEach(function (c) { if (c && c.on && !bySlot[c.s]) bySlot[c.s] = c; });
                const slot = function (side) {
                    const c = bySlot[side];
                    const label = '<span class="shrink-0 w-4 text-[9px] font-black uppercase tracking-widest ' + (side === 'A' ? 'text-blue-400' : 'text-pink-400') + '">' + side + '</span>';
                    if (!c) {
                        return '<div class="flex flex-wrap items-center gap-2 mb-1.5">' + label +
                            '<span class="text-[10px] font-bold text-gray-600">no card</span>' +
                            '<button type="button" onclick="zkCardMake(\'' + clean(folder) + '\',\'' + side + '\')" class="bg-white/5 border border-white/10 text-white/70 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest">Create card ' + side + '</button>' +
                            '</div>';
                    }
                    return '<div class="flex flex-wrap items-center gap-2 mb-1.5">' + label +
                        '<span class="text-[10px] font-black uppercase tracking-widest text-emerald-300">active</span>' +
                        '<span class="text-[9px] text-gray-500 font-bold">' + clean(when(c.seen)) + '</span>' +
                        '<button type="button" onclick="zkCardCopy(\'' + clean(c.token) + '\')" class="bg-white/5 border border-white/10 text-white/70 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest">Copy link</button>' +
                        '<button type="button" onclick="zkCardRevoke(\'' + clean(c.token) + '\')" class="bg-red-500/10 border border-red-500/30 text-red-300 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest">Kill this card</button>' +
                        '</div>';
                };
                return slot('A') + slot('B');
            };

            /* --- The card, made from the room ---------------------------------
               The console can make a card, but the owner should not have to go
               to the console to get the key to their own room. Same token, same
               shape, same rules: one card, one vault, killed on its own. The
               rules let a signed-in member make a card for their own vault and
               nothing else. */
            window.zkCardLang = function () {
                try {
                    var id = (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : '';
                    var side = (window.currentSide || localStorage.getItem('zekra_partner_side') || 'A');
                    var v = localStorage.getItem('zk_lang_' + (id || 'vault') + '_' + side);
                    if (v && String(v).toLowerCase().indexOf('en') === 0) return 'en';
                } catch (e) { }
                return 'ar';
            };
            window.zkCardSay = function (ar, en) { return window.zkCardLang() === 'en' ? en : ar; };

            window.zkCardRoomVault = function () {
                try {
                    var id = (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : '';
                    if (!id && window.currentUser && window.currentUser !== 'guest') id = window.currentUser;
                    if (!id || id === 'master_root' || id === 'guest') return '';
                    return String(id);
                } catch (e) { return ''; }
            };

            window.zkCardRoomLink = function (token) {
                var base = window.location.origin + window.location.pathname.replace(/[^\/]*$/, '');
                return base + 'card.html?c=' + token;
            };

            window.zkCardRoomCopy = function (token, btn) {
                var link = window.zkCardRoomLink(token);
                var done = function () {
                    if (!btn) return;
                    var was = btn.textContent;
                    btn.textContent = window.zkCardSay('اتنسخ ✓', 'Copied ✓');
                    setTimeout(function () { btn.textContent = was; }, 2200);
                };
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(link).then(done, function () { });
                        return;
                    }
                } catch (e) { }
                try {
                    var ta = document.createElement('textarea');
                    ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
                    document.body.appendChild(ta); ta.select(); document.execCommand('copy');
                    document.body.removeChild(ta); done();
                } catch (e) { }
            };

            window.zkRenderCardBlock = async function () {
                var box = document.getElementById('zk-card-body');
                var title = document.getElementById('zk-card-title');
                if (!box) return;
                if (title) title.textContent = window.zkCardSay('كارت الخزنة', 'Vault card');
                var vault = window.zkCardRoomVault();
                if (!vault) {
                    box.innerHTML = '<p class="text-[11px] text-slate-400 font-bold leading-relaxed">' +
                        window.zkCardSay('سجّل دخول للخزنة الأول عشان تعمل كارت.', 'Sign in to the vault first to make its card.') + '</p>';
                    return;
                }
                var cards = {};
                try {
                    var snap = await firebase.database().ref('users/' + vault + '/settings/cards').once('value');
                    cards = snap.val() || {};
                } catch (e) { cards = {}; }
                var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
                var cardRow = function (slot) {
                    var side = slot === 'b' ? 'B' : 'A';
                    var row = cards[slot];
                    if (!row || !row.token) return '';
                    var link = window.zkCardRoomLink(row.token);
                    return '<div class="mt-3 rounded-2xl bg-white border border-slate-100 p-3">' +
                        '<div class="flex items-center justify-between gap-2">' +
                        '<span class="text-[9px] font-black uppercase tracking-widest text-slate-400">' + window.zkCardSay('كارت', 'Card') + ' ' + side + '</span>' +
                        '<div class="flex gap-2">' +
                        '<button type="button" onclick="window.zkCardRoomCopy(\'' + esc(row.token) + '\', this)" class="bg-slate-100 text-slate-700 rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-widest">' + window.zkCardSay('انسخ اللينك', 'Copy link') + '</button>' +
                        '<button type="button" onclick="window.zkCardRoomKill(\'' + slot + '\')" class="bg-red-50 text-red-600 border border-red-100 rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-widest">' + window.zkCardSay('ألغيه', 'Kill') + '</button>' +
                        '</div></div>' +
                        '<p class="mt-2 text-[10px] text-slate-500 font-bold break-all" dir="ltr" style="overflow-wrap:anywhere">' + esc(link) + '</p>' +
                        '</div>';
                };
                var have = (cards.a && cards.a.token ? 1 : 0) + (cards.b && cards.b.token ? 1 : 0);
                var intro = have
                    ? window.zkCardSay('ده لينك الكارت: بيفتح الأوضة على أي موبايل من غير اسم ولا باسورد. لو الكارت ضاع، الغيه واعمل واحد جديد.', 'This is the card link: it opens the room on any phone, with no name and no password. If a card is lost, kill it and make another.')
                    : window.zkCardSay('لسه مفيش كارت. الكارت بيفتح الأوضة على أي موبايل من غير تسجيل، ولو ضاع تقدر تلغيه.', 'No card yet. A card opens the room on any phone with no sign-in, and you can kill it if it is lost.');
                var addBtn = have < 2
                    ? '<div class="mt-3"><button type="button" onclick="window.zkCardRoomMake()" class="w-full bg-slate-900 text-white rounded-xl px-3 py-2.5 text-[10px] font-black uppercase tracking-widest">' +
                      (have ? window.zkCardSay('اعمل كارت تاني', 'Create a second card') : window.zkCardSay('اعمل كارت', 'Create my card')) + '</button></div>'
                    : '<p class="mt-3 text-[9px] font-black uppercase tracking-widest text-slate-400">' + window.zkCardSay('عندك كارتين', 'You have two cards') + '</p>';
                box.innerHTML = '<p class="text-[11px] text-slate-500 font-bold leading-relaxed">' + intro + '</p>' +
                    cardRow('a') + cardRow('b') + addBtn;
            };

            window.zkCardRoomMake = async function () {
                var box = document.getElementById('zk-card-body');
                var vault = window.zkCardRoomVault();
                if (!box || !vault) return;
                /* Two lines, not one. Making a card registers a new key with the
                   sign-in service, which on a slow connection takes long enough
                   that a single static line reads as a dead button - the first
                   one on a real vault took twelve seconds. Say what it is doing
                   and that it is working, not just that it is "making". */
                box.innerHTML = '<p class="text-[11px] text-slate-500 font-bold leading-relaxed">' +
                        window.zkCardSay('بنجهز الكارت…', 'Making the card…') + '</p>' +
                    '<p class="mt-1 text-[10px] text-slate-400 font-bold leading-relaxed">' +
                        window.zkCardSay('بنعمل مفتاح جديد ونحفظ اللينك. ده بياخد كام ثانية، سيب الصفحة مفتوحة.',
                            'Creating a new key and saving the link. This takes a few seconds - keep this page open.') + '</p>';
                var fail = function (msg) {
                    box.innerHTML = '<p class="text-[11px] text-red-600 font-bold leading-relaxed">' + msg + '</p>' +
                        '<button type="button" onclick="window.zkRenderCardBlock()" class="mt-3 bg-slate-900 text-white rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest">' + window.zkCardSay('حاول تاني', 'Try again') + '</button>';
                };
                try {
                    var snap = await firebase.database().ref('users/' + vault + '/settings/cards').once('value');
                    var have = snap.val() || {};
                    var slot = !have.a ? 'a' : (!have.b ? 'b' : '');
                    if (!slot) { window.zkRenderCardBlock(); return; }
                    var side = slot === 'b' ? 'B' : 'A';
                    var bytes = new Uint8Array(16);
                    (window.crypto || window.msCrypto).getRandomValues(bytes);
                    var token = '';
                    for (var i = 0; i < bytes.length; i++) token += ('0' + bytes[i].toString(16)).slice(-2);
                    var email = token + '@cards.athar.app';
                    var secondary = null;
                    try {
                        secondary = firebase.initializeApp(firebaseConfig, 'RoomCard' + Date.now().toString(36));
                        await secondary.auth().createUserWithEmailAndPassword(email, 'k' + token);
                    } catch (e) {
                        if (secondary) { try { await secondary.delete(); } catch (x) { } }
                        return fail(window.zkCardSay('مش عارف أعمل الكارت: ', 'Could not make the card: ') + esc2((e && e.message) || 'refused'));
                    }
                    try { if (secondary) await secondary.delete(); } catch (x) { }
                    var patch = {};
                    patch['cards/' + token] = { v: vault, s: side, e: email, on: true, at: Date.now() };
                    patch['users/' + vault + '/settings/cardEmails/' + slot] = email;
                    patch['users/' + vault + '/settings/cards/' + slot] = { token: token, e: email, at: Date.now() };
                    try { await firebase.database().ref().update(patch); }
                    catch (e) {
                        return fail(window.zkCardSay('الكارت اتعمل بس مش اتحفظ: ', 'The card was made but could not be saved: ') + esc2((e && e.message) || 'refused'));
                    }
                    await window.zkRenderCardBlock();
                } catch (e) {
                    fail(window.zkCardSay('حصل خطأ: ', 'Something failed: ') + esc2((e && e.message) || 'unknown'));
                }
                function esc2(v) { return window.zkEsc(v); }
            };

            window.zkCardRoomKill = async function (slot) {
                var vault = window.zkCardRoomVault();
                if (!vault) return;
                var ask = window.zkCardSay('تلغي الكارت ده؟ مش هيفتح الأوضة تاني. الكارت التاني والخزنة نفسها مش هيتغيروا.', 'Kill this card? It stops opening the room. The other card and the room itself are not touched.');
                if (!window.confirm(ask)) return;
                try {
                    var snap = await firebase.database().ref('users/' + vault + '/settings/cards/' + slot).once('value');
                    var row = snap.val() || {};
                    if (!row.token) { window.zkRenderCardBlock(); return; }
                    var patch = {};
                    patch['cards/' + row.token] = null;
                    patch['users/' + vault + '/settings/cardEmails/' + slot] = null;
                    patch['users/' + vault + '/settings/cards/' + slot] = null;
                    await firebase.database().ref().update(patch);
                } catch (e) {
                    window.alert(window.zkCardSay('مش عارف ألغي الكارت: ', 'Could not kill the card: ') + ((e && e.message) || 'refused'));
                }
                window.zkRenderCardBlock();
            };

            window.zkCardLink = function (token) {
                const base = window.location.origin + window.location.pathname.replace(/[^\/]*$/, '');
                return base + 'card.html?c=' + token;
            };

            window.zkCardCopy = function (token) {
                const link = window.zkCardLink(token);
                const done = function () { alert('Card link copied:\n\n' + link + '\n\nIt opens this vault with no sign-in. Whoever holds it can open the vault, so treat the card like a key.'); };
                try { navigator.clipboard.writeText(link).then(done, function () { alert(link); }); }
                catch (e) { alert(link); }
            };

            /* --- Copy the link that actually opens the vault ------------------
               A printed card, a QR and a partner's first message all carry one
               link. It used to be the vault link, which opens by itself only on
               a phone already signed in to that vault: on anyone else's phone it
               lands on a sign-in page. The card link is the one that opens the
               room with no name and no password, so that is what this button
               copies. A vault with no card gets one made here first, because a
               vault with no card has no link that works on a new phone. */
            window.zkCardEnsureAndCopy = async function (folder, side, btn) {
                if (!folder) return;
                const s = side === 'B' ? 'B' : 'A';
                const slot = s === 'B' ? 'b' : 'a';
                const say = function (msg, bad) {
                    if (btn) {
                        const was = btn.getAttribute('data-was') || btn.textContent;
                        btn.setAttribute('data-was', was);
                        btn.textContent = msg;
                        setTimeout(function () { btn.textContent = was; }, 2600);
                    }
                    if (bad) alert(msg);
                };
                try {
                    let token = '';
                    try {
                        const snap = await firebase.database().ref('users/' + folder + '/settings/cards/' + slot).once('value');
                        const row = snap.val() || {};
                        if (row.token) token = String(row.token);
                    } catch (e) { /* no card row yet */ }
                    if (!token) {
                        const bytes = new Uint8Array(16);
                        (window.crypto || window.msCrypto).getRandomValues(bytes);
                        for (let i = 0; i < bytes.length; i++) token += ('0' + bytes[i].toString(16)).slice(-2);
                        const email = token + '@cards.athar.app';
                        let secondary = null;
                        try {
                            secondary = firebase.initializeApp(firebaseConfig, 'ConsoleCard' + Date.now().toString(36));
                            await secondary.auth().createUserWithEmailAndPassword(email, 'k' + token);
                        } catch (e) {
                            if (secondary) { try { await secondary.delete(); } catch (x) { } }
                            return say('Could not make the card: ' + ((e && e.message) || 'refused'), true);
                        }
                        try { if (secondary) await secondary.delete(); } catch (x) { }
                        const patch = {};
                        patch['cards/' + token] = { v: folder, s: s, e: email, on: true, at: Date.now() };
                        patch['users/' + folder + '/settings/cardEmails/' + slot] = email;
                        patch['users/' + folder + '/settings/cards/' + slot] = { token: token, e: email, at: Date.now() };
                        try {
                            await firebase.database().ref().update(patch);
                        } catch (e) {
                            return say('The card was made but could not be saved: ' + ((e && e.message) || 'refused'), true);
                        }
                    }
                    const link = window.zkCardLink(token);
                    /* keep the link printed on the card in step with what was
                       copied, so the console never shows one thing and copies
                       another */
                    try {
                        if (btn) {
                            const row = btn.parentNode;
                            const code = row ? row.querySelector('code') : null;
                            if (code) { code.textContent = link; code.title = link; }
                        }
                    } catch (e) { }
                    const done = function () { say('Copied ✓'); };
                    try {
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            await navigator.clipboard.writeText(link);
                            return done();
                        }
                    } catch (e) { }
                    try {
                        const ta = document.createElement('textarea');
                        ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
                        document.body.appendChild(ta); ta.select(); document.execCommand('copy');
                        document.body.removeChild(ta);
                        return done();
                    } catch (e) { }
                    window.prompt('Card link (opens the vault with no sign-in):', link);
                } catch (e) {
                    say('Could not copy: ' + ((e && e.message) || 'refused'), true);
                }
            };

            window.zkCardMake = async function (folder, side) {
                const s = side === 'B' ? 'B' : 'A';
                const slotName = s === 'B' ? 'b' : 'a';
                const bytes = new Uint8Array(16);
                try { (window.crypto || window.msCrypto).getRandomValues(bytes); }
                catch (e) { alert('This browser cannot make a random card token.'); return; }
                let token = '';
                for (let i = 0; i < bytes.length; i++) token += ('0' + bytes[i].toString(16)).slice(-2);
                const email = token + '@cards.athar.app';
                const pass = 'k' + token;
                let secondary = null;
                try {
                    /* the card's own identity, made on a side app so this console
                       keeps the master session it is signed in with */
                    secondary = firebase.initializeApp(firebaseConfig, 'CardIssue' + Date.now().toString(36));
                    await secondary.auth().createUserWithEmailAndPassword(email, pass);
                } catch (e) {
                    if (secondary) { try { await secondary.delete(); } catch (x) { } }
                    alert('Could not make the card: ' + ((e && e.message) || 'the sign-in service refused'));
                    return;
                }
                try { await secondary.delete(); } catch (x) { }
                const patch = {};
                patch['cards/' + token] = { v: folder, s: s, e: email, on: true, at: Date.now() };
                patch['users/' + folder + '/settings/cardEmails/' + slotName] = email;
                try {
                    await firebase.database().ref().update(patch);
                } catch (e) {
                    alert('The card was made but could not be saved: ' + ((e && e.message) || 'the database refused') + '\n\nThe card rules may not be published yet.');
                    if (typeof loadMasterVaults === 'function') loadMasterVaults();
                    return;
                }
                if (typeof loadMasterVaults === 'function') loadMasterVaults();
                window.zkCardCopy(token);
            };

            window.zkCardRevoke = async function (token) {
                let card = null;
                try {
                    const all = window.__zkCardsByVault || {};
                    Object.keys(all).forEach(function (v) {
                        (all[v] || []).forEach(function (c) { if (c.token === token) card = c; });
                    });
                } catch (e) { card = null; }
                if (!card) { alert('That card is not loaded here. Refresh the vault list and try again.'); return; }
                if (!confirm('Kill this card? It stops opening the vault at once. The other card and the couple\'s own sign-in keep working, and nothing in the vault is deleted.')) return;
                const patch = {};
                patch['cards/' + token] = null;
                patch['users/' + card.v + '/settings/cardEmails/' + (card.s === 'B' ? 'b' : 'a')] = null;
                try {
                    await firebase.database().ref().update(patch);
                } catch (e) {
                    alert('Could not kill that card: ' + ((e && e.message) || 'the database refused'));
                    return;
                }
                if (typeof loadMasterVaults === 'function') loadMasterVaults();
            };

            window.loadMasterVaults = async function () {
                const box = document.getElementById('vaults-list');
                if (!box) return;
                const clean = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const when = function (ms) {
                    const n = Number(ms) || 0;
                    if (!n) return 'never';
                    const mins = Math.floor((Date.now() - n) / 60000);
                    if (mins < 1) return 'just now';
                    if (mins < 60) return mins + ' min ago';
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return hrs + ' hr ago';
                    const days = Math.floor(hrs / 24);
                    return days + (days === 1 ? ' day ago' : ' days ago');
                };
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                try {
                    const snap = await firebase.database().ref('users').once('value');

                    /* A card is a key: one token, one vault, killed on its own.
                       The console is the only place one is issued, so this read
                       is the master's. Until the cards rules are published this
                       read is refused, and the slots say so instead of lying. */
                    let cardsByVault = {};
                    let cardsOk = true;
                    try {
                        const cSnap = await firebase.database().ref('cards').once('value');
                        cSnap.forEach(function (c) {
                            const v = c.val() || {};
                            if (!v || !v.v) return;
                            const key = String(v.v);
                            (cardsByVault[key] = cardsByVault[key] || []).push({
                                token: String(c.key || ''),
                                s: v.s === 'B' ? 'B' : 'A',
                                on: v.on !== false,
                                seen: (v.seen && Number(v.seen.at)) || 0
                            });
                        });
                    } catch (e) { cardsOk = false; }
                    window.__zkCardsByVault = cardsByVault;

                    const rows = [];
                    snap.forEach(function (child) {
                        const v = child.val() || {}, st = v.settings || {}, sess = v.sessions || {};
                        const devs = Object.keys(sess).map(function (k) {
                            const d = sess[k] || {};
                            return { device: String(d.device || 'Browser'), side: String(d.side || 'A'), at: Number(d.at) || 0, seen: Number(d.lastSeen) || Number(d.at) || 0 };
                        }).sort(function (a, b) { return b.seen - a.seen; });
                        rows.push({ folder: String(child.key || ''), name: String(v.u || child.key || ''), display: String(st.vaultName || v.u || ''), partner: String(st.partnerB || ''), devs: devs, last: devs.length ? devs[0].seen : 0 });
                    });
                    rows.sort(function (a, b) { return b.last - a.last; });
                    if (!rows.length) {
                        box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">No vaults yet.</p>';
                        return;
                    }
                    /* A vault made by the old invite path is keyed by a generated
                       push id and has no name of its own. Those are the test
                       leftovers, so they are marked instead of hidden. */
                    const isJunk = function (r) {
                        const named = r.display && r.display !== r.folder;
                        return !named && /^[A-Za-z0-9_-]{18,}$/.test(r.folder);
                    };
                    window.__junkVaults = rows.filter(isJunk).map(function (r) { return r.folder; });
                    box.innerHTML = rows.map(function (r) {
                        const devs = r.devs.map(function (d) {
                            return '<span class="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest text-white/60">' +
                                clean(d.device) + ' · side ' + clean(d.side) + ' · ' + clean(when(d.seen)) + '</span>';
                        }).join('');
                        const junk = isJunk(r);
                        return '<div data-vault-card="' + clean(r.folder) + '" class="bg-black/40 border ' + (junk ? 'border-amber-500/30' : 'border-white/10') + ' rounded-2xl p-4 overflow-hidden">' +
                            '<div class="flex flex-wrap items-start justify-between gap-2 mb-1">' +
                            '<span class="text-white/90 text-[13px] font-black min-w-0 flex-1" dir="auto" style="overflow-wrap:anywhere;word-break:break-word">' + clean(r.display || r.name) + '</span>' +
                            (junk ? '<span class="shrink-0 text-[9px] font-black uppercase tracking-widest text-amber-300 border border-amber-500/30 rounded-lg px-2 py-1">test leftover</span>' : '') +
                            '</div>' +
                            '<p class="text-[9px] text-gray-500 font-mono mb-2 min-w-0" dir="ltr" style="letter-spacing:0;unicode-bidi:isolate;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">ID ' + clean(r.folder) + '</p>' +
                            '<p class="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-2">' +
                            r.devs.length + (r.devs.length === 1 ? ' device' : ' devices') + (r.devs.length ? ' · last seen ' + clean(when(r.last)) : '') + '</p>' +
                            '<div class="flex flex-wrap gap-2">' + (devs || '<span class="text-[10px] font-black uppercase tracking-widest text-gray-600">No device has opened this vault yet</span>') + '</div>' +
                            '<div class="mt-3 pt-3 border-t border-white/10">' +
                            '<p class="text-[9px] font-black uppercase tracking-widest text-gray-500 mb-2">Cards' +
                            '<span class="normal-case tracking-normal font-bold text-gray-600"> \u00b7 each card opens this vault, each card can be killed on its own</span></p>' +
                            (cardsOk ? '' : '<p class="text-[10px] font-bold text-amber-300 mb-2">Cards stay off until the new database rules are published.</p>') +
                            zkCardSlotsHtml(r.folder, cardsByVault[r.folder] || []) +
                            '</div>' +
                            '<div class="mt-3 flex flex-wrap gap-2">' +
                            '<button type="button" onclick="viewVaultInspect(\'' + clean(r.folder) + '\')" class="hq-mini">View page</button>' +
                            (junk ? '<button type="button" onclick="deleteVaultNode(\'' + clean(r.folder) + '\')" class="mt-3 bg-red-500/10 text-red-300 border border-red-500/30 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Delete this test vault</button>' : '') +
                            '</div>' +
                            '</div>';
                    }).join('');
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load the vaults.</p>';
                }
            };

            /* The way in for the partner, in the owner's own settings.
               Google came off the sign-in page, and the page code was never
               the door: the partner signs in with their own name and the
               password the owner set when the page was made, and picks their
               own the first time. This row used to ask for the partner's
               Gmail and then send the owner to a Google button and a code
               field that no longer exist. It now says what the door is and
               hands the owner one press that sends it, room name included. */
            window.zkInvitePartnerByEmail = function () {
                let folder = '';
                try {
                    folder = String((typeof currentUser !== 'undefined' && currentUser && currentUser !== 'guest') ? currentUser : '');
                } catch (e) { folder = ''; }
                if (!folder) {
                    try { folder = String((window.SanctuaryEngine && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : ''); } catch (e) { }
                }
                if (!folder || folder === 'undefined' || folder === 'null') return alert('Sign in to the vault first.');
                const row = document.getElementById('zk-partner-gmail-row');
                const note = document.getElementById('zk-partner-door-note');
                const link = document.getElementById('zk-partner-door-wa');
                if (row) row.classList.remove('hidden');
                /* the room's own name, because that is how the partner knows
                   which page is theirs; the folder only when the room has not
                   said its name yet */
                const vs = window.vaultState || {};
                let room = String(vs.n || '').trim();
                if (!room) {
                    const a = String(vs.parentA_name || '').trim(), b = String(vs.parentB_name || '').trim();
                    if (a && b) room = a + ' & ' + b;
                }
                if (!room) room = folder;
                const ar = (document.documentElement.getAttribute('data-zk-lang') || 'ar') !== 'en';
                const msg = ar
                    ? ('صفحتنا على أثر اسمها ' + room + '.\nادخل باسمك وكلمة السر اللي بعتهالك، وأول مرة تدخل هتختار كلمة سر جديدة.')
                    : ('Our page on Athr is ' + room + '.\nSign in with your name and the password I sent you. You will pick your own the first time.');
                if (note) note.textContent = msg.replace(/\n/g, ' ');
                if (link) link.href = 'https://wa.me/?text=' + encodeURIComponent(msg);
            };

            /* The names are kept in state as they are typed; the button is the
               explicit "yes, keep this" a person goes looking for in a sheet. */
            window.zkSaveNames = function () {
                try {
                    const isY = (typeof currentUser !== 'undefined' && currentUser === 'yossif') || (typeof currentSide !== 'undefined' && currentSide === 'A');
                    const myNameEl = document.getElementById('in-my-name');
                    const myNickEl = document.getElementById('in-my-nick');
                    const soulNickEl = document.getElementById('in-soul-nick');
                    if (myNameEl) { if (isY) vaultState.y_n = myNameEl.value; else vaultState.m_n = myNameEl.value; }
                    if (myNickEl) { if (isY) vaultState.y_nick = myNickEl.value; else vaultState.m_nick = myNickEl.value; }
                    if (soulNickEl) { if (isY) vaultState.m_nick = soulNickEl.value; else vaultState.y_nick = soulNickEl.value; }
                    if (typeof svDB === 'function') svDB();
                    if (typeof updateSoulUI === 'function') updateSoulUI();
                    const btn = document.querySelector('[onclick*="zkSaveNames"]');
                    if (btn) { const was = btn.getAttribute('data-was') || btn.innerText; btn.setAttribute('data-was', was); btn.innerText = 'Saved'; setTimeout(function () { btn.innerText = was; }, 1400); }
                } catch (e) { }
            };

            /* The console refuses to open while the master password is the one
               that was published in this repository's history. The check runs on
               the password that was actually typed at sign-in; the string itself
               is never stored here, only its hash, and never shown. */
            window.zkMasterRotationGate = function () {
                const gate = document.getElementById('master-rotate-gate');
                if (!gate) return false;
                let need = false;
                try {
                    need = !!(window.SanctuaryEngine && SanctuaryEngine.masterRotationRequired && SanctuaryEngine.masterRotationRequired());
                } catch (e) { need = false; }
                gate.style.display = need ? 'flex' : 'none';
                if (need) {
                    const msg = document.getElementById('rotate-msg');
                    if (msg && !msg.textContent) msg.textContent = 'Choose something you have never used on another site.';
                }
                return need;
            };

            window.zkSaveRotatedMaster = async function () {
                const a = document.getElementById('rotate-new-pass');
                const b = document.getElementById('rotate-new-pass2');
                const msg = document.getElementById('rotate-msg');
                const say = function (t, bad) {
                    if (!msg) return;
                    msg.textContent = t;
                    msg.style.color = bad ? '#FF8A8A' : '#8C8390';
                };
                const p1 = a ? a.value : '';
                const p2 = b ? b.value : '';
                if (p1.length < 8) return say('Use at least 8 characters.', true);
                if (p1 !== p2) return say('The two do not match.', true);
                try {
                    if (await SanctuaryEngine.isLeakedMasterPassword(p1)) {
                        return say('That is the same public password. Pick another one.', true);
                    }
                } catch (e) { }
                const user = firebase.auth().currentUser;
                if (!user) return say('Sign in again, then set the password.', true);
                say('Saving...', false);
                try {
                    await user.updatePassword(p1);
                    /* the legacy plaintext field, if any copy of it is still around */
                    try {
                        await window.firebaseData.ref('admin_config/master').update({ u: SanctuaryEngine.MASTER_USERNAME || 'master', p: null });
                    } catch (e) { }
                    try { SanctuaryEngine.clearMasterRotation(); } catch (e) { }
                    if (a) a.value = '';
                    if (b) b.value = '';
                    window.zkMasterRotationGate();
                    say('Done. The new password is the one that works now.', false);
                } catch (e) {
                    const code = (e && e.code) || '';
                    if (code === 'auth/requires-recent-login') {
                        say('Firebase wants a fresh sign-in before it changes the password. Sign out, sign in with the current one, then set the new one here.', true);
                    } else {
                        say('Could not change it: ' + ((e && e.message) || 'unknown error'), true);
                    }
                }
            };

            /* ---------- account status, and the log of who changed it ---------- */
            window.__supStatus = { current: 'active', next: null };

            function statusTone(s) {
                if (s === 'active') return 'text-emerald-300';
                if (s === 'pending') return 'text-blue-300';
                if (s === 'suspended') return 'text-amber-300';
                if (s === 'banned' || s === 'deleted') return 'text-red-300';
                return 'text-white/50';
            }

            window.renderStatus = function () {
                const chip = document.getElementById('sup-status-chip');
                if (chip) {
                    chip.textContent = window.__supStatus.current;
                    chip.className = 'text-[10px] font-black uppercase tracking-widest ' + statusTone(window.__supStatus.current);
                }
            };

            window.askStatus = function (next) {
                window.__supStatus.next = next;
                const box = document.getElementById('sup-status-confirm');
                const q = document.getElementById('sup-status-q');
                if (!box || !q) return;
                const who = (window.__supStatus.folder || 'this vault');
                const what = next === 'active' ? 'put back to active'
                    : next === 'suspended' ? 'suspended: they will not be able to sign in until you activate them again'
                    : next === 'banned' ? 'banned: they will not be able to sign in, and the card stays down'
                    : next === 'pending' ? 'put back to pending approval'
                    : next;
                q.textContent = 'Change ' + who + ' to ' + what + '?';
                box.classList.remove('hidden');
            };

            window.cancelStatus = function () {
                window.__supStatus.next = null;
                const box = document.getElementById('sup-status-confirm');
                if (box) box.classList.add('hidden');
            };

            window.applyStatus = async function () {
                const next = window.__supStatus.next, folder = window.__supStatus.folder;
                if (!next || !folder) return;
                const msg = document.getElementById('sup-status-msg');
                const user = firebase.auth().currentUser;
                const actor = (user && user.email) || 'master';
                try {
                    await firebase.database().ref('users/' + folder + '/settings/status').set(next);
                    window.__supStatus.current = next;
                    window.renderStatus();
                    window.cancelStatus();
                    if (msg) { msg.className = 'text-[10px] font-black uppercase tracking-widest text-emerald-300 mt-3'; msg.textContent = 'Now ' + next + '.'; }
                    /* the log is written after the change, and says what happened */
                    await firebase.database().ref('audit').push({ at: Date.now(), action: 'status:' + next, target: folder, actor: actor, result: 'ok' });
                } catch (e) {
                    if (msg) { msg.className = 'text-[10px] font-black uppercase tracking-widest text-red-300 mt-3'; msg.textContent = 'Could not change it: ' + ((e && e.message) || 'refused') ; }
                    try { await firebase.database().ref('audit').push({ at: Date.now(), action: 'status:' + next, target: folder, actor: actor, result: 'failed' }); } catch (_e) {}
                }
            };

            function auEsc(v) { return window.zkEsc(v); }
            function auWhen(ms) {
                const n = Number(ms) || 0;
                if (!n) return 'never';
                const mins = Math.floor((Date.now() - n) / 60000);
                if (mins < 1) return 'just now';
                if (mins < 60) return mins + ' min ago';
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return hrs + ' h ago';
                const days = Math.floor(hrs / 24);
                return days + (days === 1 ? ' day ago' : ' days ago');
            }

            window.loadAudit = async function () {
                const box = document.getElementById('audit-list');
                if (!box) return;
                box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading...</p>';
                try {
                    const snap = await firebase.database().ref('audit').limitToLast(40).once('value');
                    const rows = [];
                    snap.forEach(function (c) { const v = c.val() || {}; rows.push({ at: Number(v.at) || 0, action: String(v.action || ''), target: String(v.target || ''), actor: String(v.actor || ''), result: String(v.result || '') }); });
                    rows.sort(function (a, b) { return b.at - a.at; });
                    if (!rows.length) { box.innerHTML = '<p class="text-gray-500 text-[10px] font-black uppercase tracking-widest">Nothing logged yet.</p>'; return; }
                    box.innerHTML = rows.map(function (r) {
                        const bad = r.result !== 'ok';
                        return '<div class="flex items-start justify-between gap-3 bg-black/40 border border-white/10 rounded-xl p-3">' +
                            '<div class="min-w-0"><p class="text-white/85 text-[12px] break-words" dir="auto">' + auEsc(r.action) + ' · ' + auEsc(r.target) + '</p>' +
                            '<p class="text-[9px] font-black uppercase tracking-widest text-gray-600 mt-1 break-all" dir="auto">' + auEsc(r.actor) + '</p></div>' +
                            '<span class="text-[9px] font-black uppercase tracking-widest ' + (bad ? 'text-red-300' : 'text-emerald-300') + '">' + auEsc(r.result) + ' · ' + auEsc(auWhen(r.at)) + '</span>' +
                            '</div>';
                    }).join('');
                } catch (e) {
                    box.innerHTML = '<p class="text-red-400 text-[10px] font-black uppercase tracking-widest">Could not load the log.</p>';
                }
            };

            window.initMasterHQValues = function() {
                // Guard: prevent double initialization
                if (window.__initMasterHQRunning) return;
                window.__initMasterHQRunning = true;
                setTimeout(() => { window.__initMasterHQRunning = false; }, 3000);
                console.log("ZEKRA: Initializing Master HQ...");
                if (typeof loadMasterUsers === 'function') loadMasterUsers();
                if (typeof loadMasterOrders === 'function') loadMasterOrders();
                if (typeof loadTopupRequests === 'function') loadTopupRequests();
                if (typeof loadMasterFeedback === 'function') loadMasterFeedback();
                if (typeof loadMasterInvites === 'function') loadMasterInvites();
                if (typeof loadMasterVaults === 'function') loadMasterVaults();
                if (typeof loadOverviewCounts === 'function') loadOverviewCounts();
                if (typeof loadAudit === 'function') loadAudit();
                if (typeof loadErrors === 'function') loadErrors();
                if (typeof loadErrors === 'function') loadErrors();
                if (typeof window.zkMasterRotationGate === 'function') window.zkMasterRotationGate();
                if (typeof loadSupport === 'function') loadSupport();
            };

            /* The named door: View, on the row and on the device card. It opens the
               couple's page in inspect mode - same page, their content unreadable,
               nothing writable. */
            window.viewVaultInspect = function (folder) {
                var id = String(folder || '').trim();
                if (!id) return;
                try {
                    sessionStorage.setItem('zekra_master_view_uid', id);
                    sessionStorage.setItem('zekra_master_inspect', '1');
                } catch (e) { }
                window.location.href = 'vault.html?inspect=1';
            };

            /* The eye on a vault's row opens that vault's own page so the master can
               see what is wrong with it. Their words, pictures, drawings and tasks
               are unreadable there and the page is read-only - inspect-mode.js does
               that part - so the button shows him the page without handing him the
               couple's room. */
            window.viewUserSide = function(user, side) {
                if (!user) return;
                try {
                    sessionStorage.setItem('zekra_master_view_uid', user);
                    sessionStorage.setItem('zekra_master_inspect', '1');
                } catch (e) { }
                window.location.href = 'vault.html?inspect=1';
            };

            window.editUserSide = function(user, side) {
                console.log("ZEKRA: Editing user via inline popup", user);
                if (typeof openSuperAdminPanel === 'function') {
                    openSuperAdminPanel(user);
                } else {
                    alert("Error: openSuperAdminPanel function not found.");
                }
            };

            window.createNewSoulmatePrompt = async function() {
                const folderName = prompt("Enter Folder / Group Name (e.g., Solmit1):");
                if (!folderName) return;
                const userA = prompt("Enter Username for Partner A (e.g., Youssef):");
                if (!userA) return;
                const passA = prompt("Enter Password for Partner A:");
                if (!passA) return;
                const userB = prompt("Enter Username for Partner B (e.g., Maryam):");
                if (!userB) return;
                const passB = prompt("Enter Password for Partner B:");
                if (!passB) return;

                if (!confirm(`Create folder "${folderName}" containing "${userA}" and "${userB}"?`)) return;

                try {
                    const btn = document.querySelector('[onclick="createNewSoulmatePrompt()"]');
                    btn.innerHTML = '<i class="ri-loader-4-line animate-spin mr-2"></i> CREATING...';
                    btn.disabled = true;

                    await SanctuaryEngine.createNewFolderAccount(folderName, userA, passA, userB, passB);
                    alert(`✅ SUCCESS: Folder "${folderName}" created!\n\nPartner A: ${userA} / ${passA}\nPartner B: ${userB} / ${passB}\n\nSave these credentials now.`);
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("❌ FAILED: " + e.message);
                } finally {
                    const btn = document.querySelector('[onclick="createNewSoulmatePrompt()"]');
                    btn.innerHTML = '<i class="ri-user-add-line mr-2"></i> [+ New Soulmate]';
                    btn.disabled = false;
                }
            };

            window.wipeAllDataPrompt = async function() {
                if (!confirm("⚠️ DANGER: Are you absolutely sure you want to WIPE ALL USER DATA? This will delete the entire '/users/' node from the Realtime Database! This action is irreversible.")) return;
                
                const phrase = prompt("Type 'WIPE' to confirm:");
                if (phrase !== 'WIPE') return alert("Aborted.");

                try {
                    await firebase.database().ref('users').remove();
                    alert("🗑️ SUCCESS: The /users/ node has been wiped clean!");
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("❌ WIPE FAILED: " + e.message);
                }
            };

            window.deleteUserAccount = async function(username) {
                if (!confirm(`⚠️ DANGER: Are you absolutely sure you want to PERMANENTLY DELETE "${username}"? This will remove their record from the Database and their account from Firebase Auth.`)) return;
                
                const confirmPhrase = prompt(`Type "${username}" to confirm permanent deletion:`);
                if (confirmPhrase !== username) return alert("Confirmation failed. Deletion aborted.");

                try {
                    const res = await SanctuaryEngine.deleteUserAccount(username);
                    window.__hqIndex = null;
                    /* say exactly what went: the vault node, and whether the sign-in
                       record went with it. A vault deleted but a sign-in left behind
                       is a half-deletion, and he should hear that. */
                    alert(res && res.authRemoved
                        ? `🗑️ Deleted vault "${res.folder}" and its sign-in record.`
                        : `🗑️ Deleted vault "${res && res.folder ? res.folder : username}". Its sign-in record is still in Firebase Authentication - remove it there if you want the address free again.`);
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                    if (typeof window.loadHqNeedsYou === 'function') window.loadHqNeedsYou();
                } catch (e) {
                    alert("❌ DELETION FAILED: " + e.message);
                }
            };

            window.loadMasterOrders = function() {
                if (!window.firebaseData) return;
                const ORDERS_PATH = 'orders_database';
                window.firebaseData.ref(ORDERS_PATH).on('value', async snap => {
                    const listEl = document.getElementById('orders-container');
                    const dashboardFeed = document.getElementById('active-orders-feed');
                    const dashboardContainer = document.getElementById('dashboard-live-orders');
                    
                    if (!listEl) return;
                    listEl.innerHTML = '';
                    if (dashboardFeed) dashboardFeed.innerHTML = '';

                    const reqs = snap.val();
                    if (!reqs) {
                        const emptyHtml = '<p class="text-center text-gray-500/50 py-10 font-black text-xs tracking-widest uppercase italic">Queue Clear 🕊️</p>';
                        listEl.innerHTML = emptyHtml;
                        if (dashboardContainer) dashboardContainer.classList.add('hidden');
                        return;
                    }

                    const pendingList = Object.entries(reqs)
                        .map(([key, val]) => ({ id: key, ...val }))
                        .filter(r => r.status === 'pending')
                        .sort((a, b) => b.createdAt - a.createdAt);

                    /* does this order's name belong to a vault that exists? An
                       order that never became a vault is the one worth chasing. */
                    let vIdx = { byName: {} };
                    try { vIdx = await window.hqVaultIndex(); } catch (e) { }
                    const escV = function (v) {
                        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                        });
                    };
                    pendingList.forEach(function (r) {
                        const k = String(r.customerName || '').trim().toLowerCase();
                        r.__vault = (k && vIdx.byName[k]) ? vIdx.byName[k] : null;
                    });
                    const vaultLine = function (r) {
                        return r.__vault
                            ? '<p class="text-[9px] font-black uppercase tracking-widest" style="color:#3E9B6B">vault: ' + escV(r.__vault.label) + ' · ' + escV(r.__vault.folder) + '</p>'
                            : '<p class="text-[9px] font-black uppercase tracking-widest text-gray-500">no vault under this name yet</p>';
                    };

                    if (pendingList.length === 0) {
                        const emptyHtml = '<p class="text-center text-gray-500/50 py-10 font-black text-xs tracking-widest uppercase italic">Queue Clear 🕊️</p>';
                        listEl.innerHTML = emptyHtml;
                        if (dashboardContainer) dashboardContainer.classList.add('hidden');
                    } else {
                        if (dashboardContainer) dashboardContainer.classList.remove('hidden');
                    }

                    const renderOrder = r => {
                        const dateStr = new Date(r.createdAt || Date.now()).toLocaleString();
                        if (r.type === 'shop_order') {
                            return `
                                <div class="bg-[#1C1821] p-4 rounded-2xl border border-blue-500/10 flex flex-col gap-2 relative overflow-hidden shadow-lg mb-4">
                                    <div class="absolute -right-4 -bottom-4 opacity-5 text-[60px] pointer-events-none">🛍️</div>
                                    <div class="flex justify-between items-center z-10">
                                        <div>
                                            <h4 class="text-white font-black text-[10px] uppercase tracking-widest">${zkEsc(r.customerName)}</h4>
                                            <p class="text-blue-400 text-[11px] font-bold">${zkEsc(r.action)}</p>
                                            ${vaultLine(r)}
                                        </div>
                                        <button onclick="rejectOrder('${r.id}')" class="text-gray-500 hover:text-red-500 transition-colors"><i class="ri-delete-bin-line"></i></button>
                                    </div>
                                    <p class="text-[8px] text-gray-600 uppercase tracking-widest">${dateStr}</p>
                                </div>
                            `;
                        }
                        return `
                            <div class="bg-[#1C1821] p-5 rounded-2xl border border-white/5 flex flex-col gap-3 relative overflow-hidden shadow-lg mb-4">
                                <div class="absolute -right-4 -bottom-4 opacity-5 text-[80px] pointer-events-none">📦</div>
                                <div class="w-full">
                                    <h4 class="text-white font-black text-sm mb-1">${zkEsc(r.customerName)}</h4>
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="text-green-400 text-[9px] font-black bg-green-400/10 border border-green-400/20 px-2 py-1 rounded-lg">${zkEsc(r.customerPhone || 'N/A')}</span>
                                        <span class="text-blue-400 text-[8px] font-bold uppercase tracking-widest bg-blue-400/10 px-2 py-1 rounded-lg">${zkEsc(r.channel || 'web')}</span>
                                    </div>
                                    ${vaultLine(r)}
                                    <div class="grid grid-cols-2 gap-2 mt-4">
                                        <button onclick="approveOrder('${r.id}')" class="bg-green-600 text-white py-2 rounded-lg font-black uppercase tracking-widest text-[8px]">Approve</button>
                                        <button onclick="rejectOrder('${r.id}')" class="bg-red-500/10 text-red-500 py-2 rounded-lg font-black uppercase tracking-widest text-[8px]">Deny</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    };

                    /* Only draw the rows when there are rows: this line used to
                       overwrite the "Queue Clear" notice above with an empty string,
                       so an empty queue read as a blank card. */
                    if (pendingList.length) listEl.innerHTML = pendingList.map(renderOrder).join('');
                    if (dashboardFeed) dashboardFeed.innerHTML = pendingList.slice(0, 3).map(renderOrder).join('');
                });
            };

            window.loadTopupRequests = function() {
                if (currentRole === 'master' || currentUser === 'master2026') {
                    if (!window.firebaseData) {
                        console.warn('ZEKRA: loadTopupRequests skipped — Firebase not ready.');
                        return;
                    }
                    const listEl = document.getElementById('topups-container');
                    const orderEl = document.getElementById('orders-container');
                    if (!listEl || !orderEl) return;

                    // Real-time child_added listener for immediate feedback
                    window.firebaseData.ref('zekra_orders').on('child_added', snap => {
                        const item = snap.val();
                        if (!item || item.status !== "PENDING") return;
                        
                        const itemId = snap.key;
                        const cardHtml = item.type === 'topup_request' ? `
                            <div id="item-${itemId}" class="bg-[#1C1821] p-5 rounded-2xl border border-white/5 flex flex-col gap-3 relative overflow-hidden shadow-lg mb-4 animate-in slide-in-from-top duration-500">
                                <div class="absolute -right-4 -bottom-4 opacity-5 text-[80px] pointer-events-none">💎</div>
                                <div class="w-full">
                                    <h4 class="text-white font-black text-lg mb-1">${item.uid}</h4>
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="text-yellow-400 text-[11px] font-black bg-yellow-400/10 border border-yellow-400/20 px-3 py-1 rounded-lg">💎 ${item.coinsAmount} Coins</span>
                                        <span class="text-emerald-400 text-[11px] font-black bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-lg">💰 ${item.amountEGP} EGP</span>
                                    </div>
                                    <div class="mt-4">
                                        <p class="text-[10px] text-gray-400 font-black mb-2 uppercase italic">Receipt Screenshot:</p>
                                        ${item.screenshot && item.screenshot !== 'no-screenshot' ? `
                                            <img src="${item.screenshot}" onclick="window.open('${item.screenshot}','_blank')" class="w-full h-40 object-cover rounded-xl border border-white/10 cursor-zoom-in">
                                        ` : `<div class="p-4 bg-black/20 rounded-xl text-center text-[9px] text-gray-500">No Image Provided</div>`}
                                    </div>
                                    <div class="grid grid-cols-2 gap-3 mt-4">
                                        <button onclick="approveTopup('${itemId}', '${item.uid}', ${item.coinsAmount})" class="bg-green-600 text-white py-3 rounded-xl font-black uppercase tracking-widest text-[10px]">Approve</button>
                                        <button onclick="rejectTopup('${itemId}', '${item.uid}')" class="bg-red-900/20 text-red-500 py-3 rounded-xl font-black uppercase tracking-widest text-[10px]">Deny</button>
                                    </div>
                                </div>
                            </div>` : `
                            <div id="item-${itemId}" class="bg-[#1C1821] p-4 rounded-2xl border border-white/5 flex flex-col gap-2 relative overflow-hidden shadow-lg mb-4 animate-in slide-in-from-top duration-300">
                                <div class="absolute -right-4 -bottom-4 opacity-5 text-[60px] pointer-events-none">🛍️</div>
                                <div class="flex justify-between items-center z-10">
                                    <div>
                                        <h4 class="text-white font-black text-sm">${item.uid}</h4>
                                        <p class="text-blue-400 text-[11px] font-bold">${item.action || 'Custom Order'}</p>
                                    </div>
                                    <button onclick="rejectTopup('${itemId}', '${item.uid}')" class="text-gray-500 hover:text-red-500"><i class="ri-delete-bin-line"></i></button>
                                </div>
                                <p class="text-[9px] text-gray-600 uppercase tracking-widest">${new Date(item.timestamp || Date.now()).toLocaleString()}</p>
                            </div>`;

                        if (item.type === 'topup_request') {
                            listEl.insertAdjacentHTML('afterbegin', cardHtml);
                        } else {
                            orderEl.insertAdjacentHTML('afterbegin', cardHtml);
                        }
                    });

                    // Also handle updates/deletes
                    window.firebaseData.ref('zekra_orders').on('child_removed', snap => {
                        const el = document.getElementById(`item-${snap.key}`);
                        if (el) el.remove();
                    });
                    window.firebaseData.ref('zekra_orders').on('child_changed', snap => {
                        const val = snap.val();
                        if (val.status !== "PENDING") {
                            const el = document.getElementById(`item-${snap.key}`);
                            if (el) el.remove();
                        }
                    });
                }
            }

            window.approveTopup = async function (reqId, userId, amount) {
                if (!window.firebaseData) return alert("Firebase connection not active.");
                if (confirm(`Approve ${amount} coins for ${userId}?`)) {
                    try {
                        const userRef = window.firebaseData.ref(`users/${userId}`);
                        const snap = await userRef.once('value');
                        const data = snap.val();
                        const currentCoins = (data && data.coins_marium) || 0;
                        await userRef.update({ coins_marium: currentCoins + amount });
                        await window.firebaseData.ref(`zekra_orders/${reqId}`).update({ status: 'APPROVED' });
                        try { await window.firebaseData.ref(`users/${userId}/shop_orders/${reqId}`).update({ status: 'APPROVED' }); } catch (mirrorErr) {}
                        alert("✅ Success! Coins added to user account.");
                    } catch (e) {
                        alert("❌ Error: " + e.message);
                    }
                }
            };

            window.rejectTopup = async function (reqId, userId) {
                if (!window.firebaseData) return alert("Firebase connection not active.");
                if (confirm("Reject this top-up request?")) {
                    await window.firebaseData.ref(`zekra_orders/${reqId}`).remove();
                    if (userId) { try { await zkAdminDestroy(window.firebaseData, `users/${userId}/shop_orders/${reqId}`); } catch (mirrorErr) {} }
                }
            };


            window.approveOrder = async function (reqId) {
                if (confirm("Confirm this order is printed and completed?")) {
                    await window.firebaseData.ref(`orders_database/${reqId}`).update({ status: 'completed' });
                    alert('Order marked as Completed! ✅');
                }
            };

            window.rejectOrder = function (id) {
                if (confirm('Are you sure you want to REJECT and DELETE this order?')) {
                    window.firebaseData.ref(`orders_database/${id}`).remove();
                }
            };

            window.saveStore = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/settings/globalControls/storeTheme`).set(activeStoreTheme);
                    alert("Remote Store Setup Saved! 🎨");
                } catch (e) { alert(e.message); }
            };

            window.triggerSurprise = function (type) {
                const target = superAdminTarget || currentUser;
                if (firebase.apps.length > 0) {
                    firebase.database().ref(`users/${target}/triggers/surprise`).set({
                        type: type,
                        at: Date.now(),
                        active: true
                    });
                    alert(`Surprise ${type} deployed to ${target}! 🚀`);
                }
            };

            

            // Final Deployment Security Embed
            document.addEventListener('contextmenu', e => e.preventDefault());
        