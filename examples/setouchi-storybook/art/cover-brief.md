# 封面生圖說明：瀨戶內跳島五日（虛構示範）

You are making the layered artwork for the cover of a phone travel handbook. Use ONLY your built-in image generation tool for pictures. Do not search the web. Do not write drawing code. Work only inside this folder's `art/raw/`.

## Style (all pictures must look like pages of ONE picture book)

Hand-painted contemporary picture-book illustration with a vintage travel-poster feeling: warm gouache shapes, fine ink-like contour lines in dark brown, subtle paper grain, soft evening light. Palette: deep teal sea, apricot and peach sky, cream clouds, olive green, small vermilion accents. Original artwork: no existing characters, no existing artworks, no landmark sculptures, no brands. Absolutely no text, letters, numbers, signs, logos, borders or watermarks.

## Step 1: `cover-full.png`

One full-bleed landscape 16:9 picture, highest quality, of a calm Seto Inland Sea evening. It will be cropped to a tall phone screen, so everything important sits in the horizontal centre 45 percent.

- Top 55 percent: open, calm sky with a large pale-gold sun a little right of centre at about 38 percent height, soft clouds only near the left and right edges.
- Horizon at exactly 62 percent of the height. On it, two or three overlapping rounded green islands with a few tiny village roofs, and hazier blue islands behind them.
- Sea from the horizon to the bottom, gentle horizontal brush ripples, a soft gold reflection under the sun. Keep the bottom 25 percent calm and a bit darker.
- One small, cute, old-fashioned island ferry, pure side view, bow pointing RIGHT, white hull with a vermilion stripe, waterline at 74 percent height, about 28 percent of the picture width. A calico cat with a tiny green backpack sits on the front deck looking ahead.
- Right edge: a stone sea wall with an olive tree. Left edge: a leaning olive branch entering from the upper left corner.

## Step 2: the same picture as separate layers

Look at `cover-full.png` and paint each part again as its own picture, same design, same light, same line quality. Each is a separate 16:9 landscape image generation.

1. `sky.png`: full-bleed sky, sun and clouds only. No sea, no islands, no objects. The sky continues down to the bottom edge.
2. `sea.png`: full-bleed water only, seen from the same angle, filling the whole frame from top to bottom. No horizon, no sky, no objects.
3. `islands.png`: only the islands with the village roofs, as one wide group with a flat straight bottom edge, on a perfectly flat solid magenta background (#FF00FF).
4. `ferry.png`: only the ferry with the cat, pure side view, bow pointing RIGHT, whole hull visible with a flat bottom, large in the frame, on a perfectly flat solid magenta background (#FF00FF). No water, no shadow, no spray.
5. `olive-right.png`: only the stone sea wall with the olive tree growing on it, complete, not cut off, on a perfectly flat solid magenta background (#FF00FF).
6. `olive-left.png`: only the leaning olive branch with leaves and a few olives, its cut end at the upper left, on a perfectly flat solid magenta background (#FF00FF).

For the magenta pictures: the background must be one uniform flat #FF00FF with no gradient, texture, shadow or glow, and nothing in the subject may be pink or magenta. Leave clear magenta margin on all sides.

## Finish

Copy every picture into `art/raw/` with the exact file names above. Open each one and check it against its line above. If one is clearly wrong (ferry facing left, text in the picture, background not flat magenta, part cut off), generate it once more. End with a short list: file name, pixel size, and any problem that remains.
