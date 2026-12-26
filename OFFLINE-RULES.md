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
3. **A new worker takes over at once and fills its shell afterwards.** It used
   to precache before activating, which on a slow connection kept a phone on
   the previous worker - and its previous scripts - for minutes after a fix had
   shipped. Now install takes over immediately, activate carries the previous
   copies across before dropping the old cache, and the shell is filled in the
   background, skipping anything already held. Measured takeover after this
   change: about three seconds, with the room page already in the cache.
4. **The cache name is bumped only when the worker's own code changes.** A
   deploy that changes the page or a script needs no bump; the worker re-checks
   itself on every visit and the old caches are deleted when the new one
   activates.
5. **The master console is never served from the copy.** If the network is
   gone it fails rather than running old admin code.

6. **The copy a phone holds is the room as it last opened online.** Carrying
   copies across a worker switch does not make them older than they were: the
   age of the copy is the time since that phone last opened the room with a
   connection, and the next online open replaces the page and every script,
   because both are network-first. The thing to watch is a change in the shape
   of the stored data: an old page reading a new record is the one way a
   carried copy can be worse than nothing, so keep data changes readable by the
   previous build.
