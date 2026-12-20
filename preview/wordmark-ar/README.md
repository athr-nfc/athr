# أثر as an asset, cut from his sheet

Source: the title block of the keychain sheet he sent (`864x1152`), region `x 305-393, y 33-94`.
Nothing else from the title is in the cut: not the dot separator, not `ATHAR`, not the subtitle line.

Cut method: flat-colour extraction. The ink colour is sampled from the glyph core (`#9C8762`), the paper
(`#F7F4ED`) is knocked out, and alpha comes from ink coverage per pixel. Because the glyph is one flat
colour, the alpha is colour-independent, which is why the same shape recolours cleanly to white, cream
and ink without any retouching of the edges.

| file | colour | use |
| --- | --- | --- |
| `assets/athr-wordmark-ar.png` | `#9C8762` gold, his colour | cream, light grounds |
| `assets/athr-wordmark-ar-white.png` | `#FFFFFF` | Nile, dark grounds |
| `assets/athr-wordmark-ar-cream.png` | `#FBF4E6` | Nile |
| `assets/athr-wordmark-ar-ink.png` | `#121820` | print, high contrast |

Native size: **84 x 57 px** (ink 82 x 55, 1 px transparent pad). Not upscaled, not retypeset.

Measured ceilings (see `proof-ladder.png`, `proof-insitu.png`):
- crisp at native 84 px wide;
- still clean at 105 px (1.25x);
- softening from 126 px (1.5x);
- visibly an upscale at 168 px (2x) and unusable at 210 px and above.

On a 2x screen the same ceiling arrives at half the CSS width: 42-60 CSS px is crisp, 84 CSS px is
already slightly soft, 126 CSS px reads as a blurry upscale.
