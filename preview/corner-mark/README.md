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
