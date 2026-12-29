/* ==========================================================================
   ATHAR · the plant's answers, found rather than invented

   This file is the whole of the assistant's brain, and it has no model in it.
   A question is matched against a written list of things the site actually
   does (wod/knowledge.json); the best entry above a threshold is the answer,
   and the entry's id travels back with it so anyone can see where it came
   from. Below the threshold there is no answer: the sheet says it is not sure
   and offers the support button that already exists.

   Why this shape: the failure that matters is not "she did not know", it is
   "she made something up and the person believed her". A model cannot answer
   a how-to here because it is never asked one.

   Arabic is normalised the way people type it: no diacritics, alef and ya and
   ta-marbuta folded, tatweel dropped. English gets a light stem. Neither side
   is translated; the entry carries both.
   ========================================================================== */
(function (root, factory) {
    var api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.WODEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var DIACRITICS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;

    function norm(s) {
        s = String(s == null ? '' : s).toLowerCase();
        s = s.replace(DIACRITICS, '');
        s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');   /* alef forms */
        s = s.replace(/\u0649/g, '\u064a');                        /* alef maqsura */
        s = s.replace(/\u0629/g, '\u0647');                        /* ta marbuta */
        s = s.replace(/\u0624/g, '\u0648');
        s = s.replace(/\u0626/g, '\u064a');
        s = s.replace(/[\u200c\u200d\u200e\u200f]/g, '');
        s = s.replace(/[^\p{L}\p{N}]+/gu, ' ');
        return s.trim().replace(/\s+/g, ' ');
    }

    var EN_STOP = {};
    ('the a an of to in on for is are was do does did i my me we our you your it this that these those with and or if not no ' +
     'how what where when why which who can could should would use using used want need get got make made there here about from ' +
     'at by as be been being have has had so then than them they he she his her its cannot cant could would should may might must shall please help').split(' ').forEach(function (w) { EN_STOP[w] = 1; });

    var AR_STOP = {};
    ('ازاي إزاي ايه ايش فيه في على علي من انا أنا انت أنت هو هي ده دي دا بس مش و او أو لو كام امتى متى مين ليه ليش بتاع عشان علشان ' +
     'الي إلى اللي حاجة حاجه ممكن عايز عاوز محتاج اروح اقول اعمل أعمل بعمل يبقى يكون كان فين بتعرفي تعرفي عايزه عاوزة حلو').split(' ').forEach(function (w) { AR_STOP[norm(w)] = 1; });

    function stem(w) {
        if (/^[a-z]+$/.test(w)) {
            if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
            if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
            if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
            if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
            if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
            return w;
        }
        if (w.length > 3 && w.indexOf('\u0627\u0644') === 0) return w.slice(2);  /* the article */
        return w;
    }

    function tokens(s) {
        var out = [];
        norm(s).split(' ').forEach(function (w) {
            if (!w) return;
            if (EN_STOP[w] || AR_STOP[w]) return;
            var t = stem(w);
            if (t.length < 2) return;
            out.push(t);
        });
        return out;
    }

    var THRESHOLD = 0.45;

    /* Words that mean "this is about me", not "this is about the site". They
       only decide the fallback, never the answer: a site entry that scores
       above the threshold always wins. */
    var PERSONAL = ['متضايق', 'مضايق', 'زعلان', 'زعلانه', 'مخنوق', 'مش عارف', 'مش عارفه', 'خايف', 'خايفه',
        'وحشتني', 'اعتذر', 'أعتذر', 'اتكلم', 'أتكلم', 'حاسس', 'حاسه', 'تعبان', 'محتاج اتكلم',
        'sad', 'upset', 'angry', 'hurt', 'lonely', 'apolog', 'sorry', 'miss', 'fight', 'argu',
        'feel', 'feeling', 'cry', 'scared', 'worried', 'talk to', 'advice', 'what should i do',
        'تفرحها', 'أفرحها', 'محتار', 'مش عارفه اعمل', 'مش عارف اعمل', 'زعلانة', 'مبسوط',
        /* A greeting is not a how-to either. Without these, saying hello to the
           plant lands on "I am not sure about that one", which reads as a
           machine that did not hear you. The site answers are checked first, so
           "hello, how do I invite my partner" still gets the invite answer. */
        'ازيك', 'ازيكم', 'عامل ايه', 'عامله ايه', 'اخبارك', 'ايه الاخبار', 'صباح الخير',
        'مساء الخير', 'هاي', 'hello', 'good morning', 'good evening', 'how are you'];

    function build(entries) {
        var docs = entries.map(function (e) {
            /* the Arabic side is indexed as fully as the English one: title,
               where and every step. Indexing only the Arabic title meant a
               natural Arabic question shared too few words with it to clear the
               threshold, so the sheet said it was not sure - the plant looked
               like it could not answer Arabic at all. */
            var bag = tokens([e.title, e.ar, (e.phrases || []).join(' '), e.where, (e.steps || []).join(' '),
                e.whereAr, (e.stepsAr || []).join(' '), (e.limitsAr || []).join(' ')].join(' '));
            var set = {};
            bag.forEach(function (t) { set[t] = (set[t] || 0) + 1; });
            return {
                entry: e,
                set: set,
                title: tokens(e.title + ' ' + (e.ar || '')),
                phrases: (e.phrases || []).map(norm).filter(function (p) { return p.length > 3; })
            };
        });
        var df = {};
        docs.forEach(function (d) { Object.keys(d.set).forEach(function (t) { df[t] = (df[t] || 0) + 1; }); });
        var N = docs.length || 1;
        var idf = {};
        Object.keys(df).forEach(function (t) { idf[t] = Math.log(1 + N / df[t]); });
        return { docs: docs, idf: idf, entries: entries };
    }

    function search(index, query) {
        var q = norm(query);
        if (!q) return [];
        var qt = [];
        var seen = {};
        tokens(query).forEach(function (t) { if (!seen[t]) { seen[t] = 1; qt.push(t); } });
        var qWeight = 0;
        qt.forEach(function (t) { qWeight += index.idf[t] || Math.log(1 + index.docs.length); });
        if (!qWeight) return [];

        var out = index.docs.map(function (d) {
            var hit = 0;
            qt.forEach(function (t) { if (d.set[t]) hit += index.idf[t] || Math.log(1 + index.docs.length); });
            var coverage = hit / qWeight;

            var phrase = 0;
            d.phrases.forEach(function (p) {
                if (q === p) phrase = Math.max(phrase, 0.55);
                else if (q.indexOf(p) >= 0 || p.indexOf(q) >= 0) phrase = Math.max(phrase, 0.45);
            });

            var titleHit = 0, titleAll = d.title.length || 1;
            d.title.forEach(function (t) { if (seen[t]) titleHit++; });
            var titleCoverage = titleHit / titleAll;

            var score = Math.min(1, coverage * 0.8 + phrase * 0.5 + titleCoverage * 0.2);
            var hits = 0;
            qt.forEach(function (t) { if (d.set[t]) hits++; });
            return { id: d.entry.id, entry: d.entry, score: Math.round(score * 1000) / 1000, hits: hits, phrase: phrase > 0 };
        }).filter(function (r) { return r.score > 0; });

        out.sort(function (a, b) { return b.score - a.score || a.id.localeCompare(b.id); });
        return out;
    }

    function isPersonal(query) {
        var q = norm(query);
        for (var i = 0; i < PERSONAL.length; i++) {
            var p = norm(PERSONAL[i]);
            if (p && q.indexOf(p) >= 0) return true;
        }
        return false;
    }

    /* The one decision the rest of the site depends on. */
    function route(index, query) {
        var ranked = search(index, query);
        var best = ranked[0] || null;
        /* An answer needs both a score and evidence behind it: two separate
           words the entry actually talks about, or one whole phrase from it.
           One generic word ("book", "light") is not enough to answer from. */
        var solid = best && best.score >= THRESHOLD && (best.hits >= 2 || best.phrase);
        if (solid) {
            return { kind: 'site', entry: best.entry, score: best.score, ranked: ranked.slice(0, 4) };
        }
        if (isPersonal(query)) {
            return { kind: 'personal', entry: null, score: best ? best.score : 0, ranked: ranked.slice(0, 3) };
        }
        return { kind: 'unsure', entry: null, score: best ? best.score : 0, ranked: ranked.slice(0, 3) };
    }

    return {
        version: 1,
        THRESHOLD: THRESHOLD,
        norm: norm,
        tokens: tokens,
        build: build,
        search: search,
        route: route,
        isPersonal: isPersonal
    };
});
