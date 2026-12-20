# One charm alone: the sign-in screen and the buy page

## Sign-in (real page, `login.html`)

One charm above the card, centred, with the card not overlapped. The crop keeps the bouquet, the pot with
the face, and the stand; it drops the split ring and the chain, which are what make the full charm tall.
A pot-only crop was tried first and it slices the stand posts mid-way, so it reads as a cut picture rather
than a mark - `head-pot-only.png` is that crop if the stand has to go.

Constrained by height, not width: `max-height:132px` (108px under 480), `width:auto`, so the mark lands at
about 89-112 CSS px wide and never grows taller than the space above the card. Measured: 390 gives a
112x108 image, centred at x=195 with the card starting 20px below it; 1280 gives 109x132 at x=640 with a
26px gap.

The page's ground is Nile (#A9C6D8) already, which is why the earlier "cream" and "Nile" frames were
identical - there was never a cream variant to shoot.

Open item for the live-site agent: this page's brandline still uses the English script wordmark
(`assets/athr-wordmark.png`). The instruction is that the login page always takes the Arabic أثر, so that
swap belongs with the wordmark work, not here.

## Buy page (layout preview, not the live page)

`pl-buy-*.html` are self-contained layout previews: one charm alone in a tile panel, the Arabic name and
English caption beside it, and the price shown as a dash - which is the site's own convention for an unset
price (index.html line 4234). No price, no packaging and no picking flow is invented.
The real buy flow lives inside index.html's studio and was not restructured.
