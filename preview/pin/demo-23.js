(function () {
    function beat() {
        try {
            var s = (window.SanctuaryEngine && SanctuaryEngine.getCurrentUser) ? SanctuaryEngine.getCurrentUser() : null;
            if (!s || !s.id || s.role === 'master') return;
            if (!window.firebase || !firebase.auth || !firebase.auth().currentUser) return;
            SanctuaryEngine.recordSession(s.id, s.side);
        } catch (e) {}
    }
    document.addEventListener('DOMContentLoaded', function () { setTimeout(beat, 2500); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
    setInterval(beat, 300000);
})();
