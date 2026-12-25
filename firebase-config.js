/**
 * ZEKRA FIREBASE CONFIGURATION 🛡️
 * Initialized for Zekra-9454 Platform
 */

const firebaseConfig = {
    apiKey: "AIzaSyCIFqGpG3OgQPG9xWMqk0fY9pqwaoe7jk8",
    authDomain: "zekra-9454.firebaseapp.com",
    databaseURL: "https://zekra-9454-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "zekra-9454",
    // Storage migrated to Cloudinary 🛡️
    messagingSenderId: "758732830703",
    appId: "1:758732830703:web:bc19e4deb21f5cd00a281a",
    measurementId: "G-63LVWXMD6X"
};

// Initialize Firebase.
// The SDK arrives in its own script tags just above this file. If one of those
// did not arrive - a slow connection, a blocked request - this file used to
// throw "firebase is not defined" and the page came up with no database at all.
// Wait for the SDK instead, and if it never turns up, ask for it once more.
function zekraLoadFirebaseSdkAgain() {
    var names = ['firebase-app.js', 'firebase-database.js', 'firebase-auth.js'];
    /* The first retry asks this site for its own copy of the SDK. The page and
       the SDK then come from the same place, so a phone that cannot reach
       gstatic - a school network, an office filter, a bad route - still gets a
       room instead of a page whose buttons do nothing. The next retry goes back
       to gstatic, in case this site is the one having the problem. */
    var local = !window.__zekraSdkLocalTried;
    window.__zekraSdkLocalTried = true;
    var base = local ? 'vendor/firebasejs/8.10.1/' : 'https://www.gstatic.com/firebasejs/8.10.1/';
    names.forEach(function (name) {
        var s = document.createElement('script');
        s.src = base + name + '?retry=' + Date.now();
        document.head.appendChild(s);
    });
}

(function zekraInitFirebase() {
    if (typeof firebase === 'undefined' || !firebase.initializeApp) {
        window.__zekraFirebaseTries = (window.__zekraFirebaseTries || 0) + 1;
        if (window.__zekraFirebaseTries === 8 || window.__zekraFirebaseTries === 24) zekraLoadFirebaseSdkAgain();
        if (window.__zekraFirebaseTries < 40) setTimeout(zekraInitFirebase, 250);
        return;
    }
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    // Global Reference for easier access in legacy scripts
    window.firebaseData = firebase.database();
    console.log("🛡️ ZEKRA: Firebase Connection Establised.");
})();