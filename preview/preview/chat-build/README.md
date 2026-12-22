# The chat, direction B, built

This is the chosen direction built into the two real pages, not a mockup. `demo.html` and `vault.html` carry the same
patch; nothing here is a separate page.

## What changed

- The look is one appended `<style id="zk-chat-b">` block at the very end of each page, so it wins without touching
  the older rules: the pink ground, the plant bled into it at 5%, the cream incoming bubble and the rose outgoing one,
  the day rule with its two rose dots, the cream composer pill, and the same treatment for the settings pane behind
  the three dots.
- The header keeps his mark with the glow, the name in Poppins, and the presence text in the hand-written face under
  it (`Online now` / `Last seen 7:42`, the words the room already produced).
- The default avatar is his mark: `assets/athar-avatar-maroon.svg`, his maroon artwork with a 12% padded viewBox, so
  it sits in a circle without being cropped. It replaces the heart. A portrait uploaded from settings still wins.
- The day rule is new. A message stores only a clock time, so the date comes from the Firebase push key, whose first
  eight characters are the millisecond stamp. A key that does not decode to a sane date draws no separator rather
  than a wrong one.
- Wide screens keep a 680px column instead of running edge to edge.

## What was left alone

Sending, photos, video, voice notes, the unread badge, the typing indicator, the custom chat background, the settings
fields and their handlers, the logout and Gmail rows, and the way messages are written to the room's data. No markup
was rewritten: the patch is CSS plus four small additions to the render path.

## How the pictures were made

`shoot.js` opens `demo.html`, swaps in a stub Firebase that answers the messages path with a fixed snapshot, and calls
the page's own `listenChat()` through `window.__demoListenChat`. The bubbles and the day rules are therefore rendered
by the real code path; only the conversation is sample copy. It needs `python3 -m http.server` on the repo and
`puppeteer-core` with a local Chrome.

## Open, for him or for Main

- The `V2` watermark is a page-wide fixed stamp and still lands on the composer's send button inside the chat.
- The script line under the name carries the presence text, not a fixed line.
- `preview/corner-mark` adds `assets/athar-avatar.svg`, which is the gold artwork (#D8C08A). Gold was dropped, so this
  branch uses a maroon avatar instead. When the two branches meet, one of the two files should go.
