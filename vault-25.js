/* the chat button: one tap, at the bottom, always in the same place */
(function () {
    var b = document.getElementById('zk-chat-btn');
    if (!b) return;
    b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (window.openSoulChat) window.openSoulChat();
    });
})();
