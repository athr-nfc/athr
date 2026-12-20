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

## The glow (chosen: the middle one)

He picked the middle of the three strengths. It is the only one left, in one value:

    --zk-corner-glow: drop-shadow(0 0 4px rgba(255,255,255,.9)) drop-shadow(0 0 12px rgba(255,255,255,.9)) drop-shadow(0 0 28px rgba(214,96,140,.55));

Applied as stacked `drop-shadow()` filters, so the light follows the ink rather than sitting in a box. No badge,
no ring, no heavy shadow. This is settled - do not soften or strengthen it.

`--zk-corner-glow-anim` stays `none`. The breathing keyframe is still in the stylesheet but nothing uses it, and
`prefers-reduced-motion` turns animation off, so no motion ships unless he asks for it.

## The chat button

The `Chat` word is off `#zk-chat-btn` in both files; the icon and its `aria-label="Open our chat"` stay.

## Two languages

The corner follows the language already stored for this person and side (`zk_lang_<vault>_<side>`), written to
`data-zk-lang` on `<html>`; absent a stored choice it stays Arabic. Nothing on either page set that attribute
before.

- Arabic: `assets/athar-mark-maroon.svg`, his mark, maroon, 56x56.
- English: `assets/athr-wordmark.png`, his own wordmark, his navy `#1B3355` ink, 108.44x56. This is his file,
  untouched - not a recoloured copy. There is no second copy of it in the tree.
- The light behind the English one is rose rather than white: `--zk-corner-glow-en`, using `#C86D86`, the rose
  already in his maroon mark.

Two facts worth knowing: `<html lang="en">` is static in both files, `window.ZK_I18N` is referenced three times
and defined nowhere in the repo, and the `#zk-lang-pick` element the picker code looks for is not in either page.
There is no live language switch today - demo.html hardcodes the English wordmark by hiding `.zk-room-word-ar`.

His wordmark also carries a pale cyan halo of its own, inside the PNG (partial-alpha pixels around `#C0FFFF`), so
a rose shadow that replaces that halo would mean editing his file, not adding CSS.

## The glow (chosen: the middle one)

He picked the middle of the three strengths. It is the only one left, in one value:

    --zk-corner-glow: drop-shadow(0 0 4px rgba(255,255,255,.9)) drop-shadow(0 0 12px rgba(255,255,255,.9)) drop-shadow(0 0 28px rgba(214,96,140,.55));

Applied as stacked `drop-shadow()` filters, so the light follows the ink rather than sitting in a box. No badge,
no ring, no heavy shadow. This is settled - do not soften or strengthen it.

`--zk-corner-glow-anim` stays `none`. The breathing keyframe is still in the stylesheet but nothing uses it, and
`prefers-reduced-motion` turns animation off, so no motion ships unless he asks for it.

## The chat button

The `Chat` word is off `#zk-chat-btn` in both files; the icon and its `aria-label="Open our chat"` stay.

## One colour, two languages

The corner is maroon in both languages - `#4E1727`, the ink of his Arabic mark. Arabic is
`assets/athar-mark-maroon.svg`. English is `assets/athr-wordmark-maroon.png`: his own navy wordmark
(`assets/athr-wordmark.png`) recoloured to that same maroon with its alpha untouched, no redraw. The English box
is wider because the wordmark is 457x236, so at 56 high it measures 108.44 wide.

Which one shows is read from the language already stored for this person and side (`zk_lang_<vault>_<side>`),
written to `data-zk-lang` on `<html>`; absent a stored choice it stays Arabic. Nothing on either page set that
attribute before.

Two facts worth knowing: `<html lang="en">` is static in both files, `window.ZK_I18N` is referenced three times
and defined nowhere in the repo, and the `#zk-lang-pick` element the picker code looks for is not in either page.
There is no live language switch today - demo.html hardcodes the English wordmark by hiding `.zk-room-word-ar`.

An earlier pass made both gold. That was wrong: the gold read weak on the pink ground and he rejected it. The
gold file is gone from the tree; there is one recoloured English wordmark, not two.

## The English halo, two candidates

His wordmark carries a cyan wash inside the PNG. Two candidate edits were rendered, changing only those pixels:

1. `#C86D86` - the rose already in his maroon mark.
2. `#F0B7C8` - the paler pink that sits closer to the page.

Frames are `halo-1-rose-arabic.png`, `halo-1-rose-english.png`, `halo-2-pale-arabic.png`,
`halo-2-pale-english.png`. The Arabic is identical in both - the halo question is only in his English artwork.
The candidate PNGs themselves are not in the tree; when he picks one it becomes the single English asset.
