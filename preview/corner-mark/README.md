# The room's corner carries his mark

His vector mark, three colourways, one variable each.

    :root{
      --zk-corner-mark: url("assets/athar-mark-maroon.svg");
      --zk-corner-size: 56px;
    }

Switching colourway is the first line; switching 56 to 72 is the second. The markup is not touched.

The SVGs are his artwork traced to vector with the background path stripped and the viewBox cropped to the
mark (`viewBox="37 49 925 925"`), so the box IS the ink - unlike the PNG, which carried about 4% margin
inside its 916 px square. At 56 px the mark is 56 px, and it stays sharp at any size.

Measured in the browser: 56x56 CSS px at top 16, left 16, at 390 and at 1280. Nothing beside it.

`#zk-couple-eyebrow` (the "بيننا · BETWEEN US" line) is removed from vault.html. The CSS rules that styled
it are left in place and now match nothing; the document title still reads "أثر · بيننا".

The pictures are demo.html, because vault.html's room needs a signed-in session to render. vault.html gets
the identical corner rules and markup change; it was measured through demo.html only.

## The glow (two intensities)

The same mark, same place, plus a light around it. Two variables sit next to the size and colour ones:

    --zk-corner-glow:   rgba(255,255,255,.95);   /* the near halo */
    --zk-corner-glow-2: rgba(214,96,140,.42);    /* the wider rose light */
    --zk-corner-glow-anim: none | zk-corner-breathe 5s ease-in-out infinite;

Applied as two stacked `drop-shadow()` filters, so the glow follows the ink rather than sitting in a box.
No badge, no ring, no heavy shadow.

**Steady:** `--zk-corner-glow-anim: none`. The light is held at full strength.
**Breathing:** `--zk-corner-glow-anim: zk-corner-breathe 5s ease-in-out infinite`. Opacity eases .74 to 1 and
back over five seconds. Nothing flashes; the change is slow enough to read as a breath, not a blink.

The two frames of the breathing cycle are captured frozen at trough and at peak (`animation-play-state:paused`
with `animation-delay:0s` and `-2.5s`), so the range is visible rather than caught at a random moment.

On a dark ground the same two variables carry cream instead: `rgba(251,244,230,.6)` and `rgba(214,96,140,.35)`.

`prefers-reduced-motion` is not honoured yet. If the breathing version ships, it needs that guard.

## The chat button

The `Chat` word is off `#zk-chat-btn` in both files; the icon and its `aria-label="Open our chat"` stay.

## Gold, and the two languages

The corner is gold in both languages now. Arabic is `assets/athar-mark-gold.svg`; English is
`assets/athr-wordmark-gold.png`, his navy wordmark recoloured to `#8A6E3C` with its alpha untouched - no redraw,
no new artwork. The English box is wider because the wordmark is 457x236, so at 56 high it measures 108.44 wide.

Which one shows is read from the language already stored for this person and side
(`zk_lang_<vault>_<side>`), written to `data-zk-lang` on `<html>`; absent a stored choice it stays Arabic.
Nothing on either page set that attribute before.

Two facts worth knowing: `<html lang="en">` is static in both files, `window.ZK_I18N` is referenced three
times and defined nowhere in the repo, and the `#zk-lang-pick` element the picker code looks for is not in
either page. So there is no live language switch today - demo.html simply hardcodes the English wordmark by
hiding `.zk-room-word-ar`.

Gold on the pink ground is the weak spot: at 56px the pale gold of the mark nearly melts into #FCE4EC, and the
English wordmark reads olive. Maroon was stronger on this ground. Both are in `corner-gold-ar-390.png` and
`corner-gold-en-390-zoom.png` for the call.
