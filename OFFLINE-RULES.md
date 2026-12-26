# The offline worker: rules that are deliberate

These are decisions, not accidents. Please do not "fix" them back.

1. **The page and its scripts come from the network. The copy answers only when
   the network fails.** No clock, no timeout, no race. A connection that is
   there gets the server's file however slow it is.
2. **No version stamps on script addresses.** Asking for `index-1.js?v=<hash>`
   would make a stale copy impossible, and it was tried and rejected. On
   Egyptian mobile data a failed fetch is not rare, and a versioned script
   cannot fall back to the copy: the page would load without that script. A
   stale label on a working page beats a current page that is missing its
   engine.
3. **The four-minute window is accepted.** A new worker precaches the shell
   before it activates, so a returning visitor can stay on the previous worker
   for a few minutes on a slow connection. Their page is still the network's.
4. **The cache name is bumped only when the worker's own code changes.** A
   deploy that changes the page or a script needs no bump; the worker re-checks
   itself on every visit and the old caches are deleted when the new one
   activates.
5. **The master console is never served from the copy.** If the network is
   gone it fails rather than running old admin code.
