/* ==========================================================================
   ATHAR · three shakes opens the chat

   A couple lying on a bed with the room open does not want to find a small
   round button at the bottom of the screen. Shaking the phone three times
   opens the chat from anywhere in the room.

   Three things make this safe rather than twitchy:

   1. A jolt is measured as the change in the acceleration vector between two
      readings, not as the size of the reading itself. Gravity is a constant
      in every reading, so it never counts as movement; a hand moving is a
      change. Walking, a phone in a pocket, a knock on the table: small
      changes, or one big one.
   2. A shake has to change direction. Three jolts inside one second, each in
      the opposite direction from the one before it, is a back-and-forth. A
      phone lifted off a table is three jolts in the same direction, and it
      does nothing. A single knock is one jolt, and it does nothing.
   3. It stands down while a person is writing. If the caret is in the chat's
      input, or in any field, or the chat is already open, or the room is
      covered by one of its sheets, a shake is ignored and the counter starts
      over - so a phone shaken while typing never jumps.

   The gesture needs no permission on Android Chrome, which is the phone most
   of these rooms are opened on. iOS asks once, from a tap: the first touch
   anywhere in the room is the tap that asks, and a refusal is remembered for
   the visit and never shown as an error. A phone with no motion sensor, or a
   browser that refuses to talk about one, simply never gets the gesture: the
   button at the bottom is still there, exactly as it was.

   No dependency on anything in the room, and no styles: this file listens and
   calls window.openSoulChat, which is the same function the button calls.
   ========================================================================== */
(function () {
    'use strict';

    /* ---------- the part that decides, with no browser in it ----------
       feed() takes one reading - {x, y, z, t} in m/s2 and milliseconds - and
       answers 'fire' on the reading that completes a shake, otherwise null.
       It is exported for the test, which feeds it walking, a knock, a lift
       and a real shake without a phone. */
    function createDetector(options) {
        var cfg = options || {};
        var MIN_HITS = cfg.minHits || 3;             /* three jolts */
        var WINDOW_MS = cfg.windowMs || 1000;        /* inside one second */
        var JOLT = cfg.jolt || 9;                    /* m/s2 between readings */
        var MIN_GAP_MS = cfg.minGapMs || 90;         /* one movement is one jolt */
        var COOLDOWN_MS = cfg.cooldownMs || 2500;    /* one shake, one open */
        var MAX_SAMPLE_GAP_MS = cfg.maxSampleGapMs || 400; /* stream paused: start over */

        var last = null;          /* previous reading */
        var hits = [];            /* the jolts of the shake in progress */
        var lastFire = -1e9;

        function reset() {
            last = null;
            hits = [];
        }

        function feed(sample) {
            if (!sample || typeof sample.x !== 'number' || typeof sample.y !== 'number' || typeof sample.z !== 'number') return null;
            var t = typeof sample.t === 'number' ? sample.t : Date.now();

            if (!last) { last = { x: sample.x, y: sample.y, z: sample.z, t: t }; return null; }
            var dt = t - last.t;
            /* A reading that arrives twice, or after the sensor went quiet for
               a while, says nothing about how the phone moved. Start over
               rather than compare across the gap: a phone that sat still for
               half a second and was then picked up is not a shake. */
            if (dt <= 0 || dt > MAX_SAMPLE_GAP_MS) { last = { x: sample.x, y: sample.y, z: sample.z, t: t }; hits = []; return null; }

            var dx = sample.x - last.x;
            var dy = sample.y - last.y;
            var dz = sample.z - last.z;
            var moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
            last = { x: sample.x, y: sample.y, z: sample.z, t: t };

            if (moved < JOLT) return null;

            /* which way it went, on the axis that moved most */
            var axis = Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz) ? dx
                     : (Math.abs(dy) >= Math.abs(dz) ? dy : dz);
            var sign = axis < 0 ? -1 : 1;

            var previous = hits.length ? hits[hits.length - 1] : null;

            /* the same movement, seen again a few readings later */
            if (previous && t - previous.t < MIN_GAP_MS) return null;

            /* the same direction twice in a row is not a shake: it is a lift,
               a knock, or a phone being put down */
            if (previous && previous.sign === sign) { hits = []; return null; }

            hits.push({ t: t, sign: sign });
            while (hits.length && t - hits[0].t > WINDOW_MS) hits.shift();

            if (hits.length >= MIN_HITS) {
                hits = [];
                if (t - lastFire < COOLDOWN_MS) return null;
                lastFire = t;
                return 'fire';
            }
            return null;
        }

        return { feed: feed, reset: reset };
    }

    /* ---------- the part that listens to the phone ---------- */
    var api = { createDetector: createDetector };

    if (typeof window === 'undefined' || typeof document === 'undefined') {
        /* node: the test */
        if (typeof module === 'object' && module.exports) module.exports = api;
        return;
    }

    var MotionEvent = window.DeviceMotionEvent;
    if (!MotionEvent) {
        /* no motion sensor in this browser, or the browser will not say:
           nothing is added and nothing is said */
        window.ZkShake = api;
        return;
    }

    var detector = createDetector();
    var listening = false;
    var asking = false;

    function writing() {
        var el = document.activeElement;
        if (!el) return false;
        var tag = String(el.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        try { if (el.isContentEditable) return true; } catch (e) { }
        return false;
    }

    /* the gesture only exists where the button would be: not on the landing
       page, not in a sheet, not with the chat already open */
    function available() {
        if (document.hidden) return false;
        var body = document.body;
        if (!body) return false;
        if (body.classList.contains('chat-open')) return false;
        if (body.classList.contains('zk-room-open')) return false;
        return typeof window.openSoulChat === 'function';
    }

    function onMotion(event) {
        if (!available() || writing()) { detector.reset(); return; }
        var a = event.accelerationIncludingGravity || event.acceleration;
        if (!a || a.x === null || a.x === undefined) { detector.reset(); return; }
        var verdict = detector.feed({ x: a.x, y: a.y, z: a.z, t: Date.now() });
        if (verdict !== 'fire') return;
        try {
            window.openSoulChat();
            document.dispatchEvent(new CustomEvent('zk:shake-open'));
        } catch (e) { }
    }

    function start() {
        if (listening) return;
        listening = true;
        window.addEventListener('devicemotion', onMotion, { passive: true });
    }

    function askOnce() {
        /* iOS 13 and later: the sensor is behind a permission that can only be
           asked for from a tap. Android asks nothing and never reaches here. */
        if (typeof MotionEvent.requestPermission !== 'function') { start(); return; }
        var remembered = '';
        try { remembered = sessionStorage.getItem('zk_shake_permission') || ''; } catch (e) { }
        if (remembered === 'granted') { start(); return; }
        if (remembered === 'denied') { stopAsking(); return; }
        if (asking) return;
        asking = true;
        var answer;
        try { answer = MotionEvent.requestPermission(); }
        catch (e) { asking = false; stopAsking(); return; }
        if (!answer || typeof answer.then !== 'function') { asking = false; stopAsking(); return; }
        answer.then(function (state) {
            asking = false;
            try { sessionStorage.setItem('zk_shake_permission', state === 'granted' ? 'granted' : 'denied'); } catch (e) { }
            if (state === 'granted') start();
            else stopAsking();
        }).catch(function () {
            asking = false;
            try { sessionStorage.setItem('zk_shake_permission', 'denied'); } catch (e) { }
            stopAsking();
        });
    }

    var GESTURES = ['touchend', 'click', 'keydown'];
    function stopAsking() {
        for (var i = 0; i < GESTURES.length; i++) document.removeEventListener(GESTURES[i], askOnce, true);
    }
    function begin() {
        if (typeof MotionEvent.requestPermission !== 'function') { start(); return; }
        /* the first tap anywhere in the room is the tap that asks */
        for (var i = 0; i < GESTURES.length; i++) document.addEventListener(GESTURES[i], askOnce, { capture: true, passive: true });
    }

    window.ZkShake = api;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin);
    else begin();

    /* a phone that goes to sleep, or a tab left in the background, comes back
       with a jump in its readings; the first readings after a return are not
       a shake */
    document.addEventListener('visibilitychange', function () { detector.reset(); });
})();
