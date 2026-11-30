# Self-hosted web fonts

The site uses the existing DM Sans (400, 500, 600, 700) and Manrope (400, 500,
600, 700, 800) font files, converted from TrueType to WOFF2 with FontTools 4.66.1
and Brotli 1.2.0. The original SIL Open Font License notices are retained in
`dm-sans-license.txt` and `manrope-license.txt`.

No glyphs were removed and no weights or typography styles were changed. Every
glyph outline, character map, horizontal advance/side bearing, and weight class
was compared with its original font after conversion. Font loading remains
self-hosted with `font-display: swap`, requiring no external font service.

| Font | Original TTF bytes | WOFF2 bytes |
| --- | ---: | ---: |
| DM Sans 400 | 48,280 | 19,164 |
| DM Sans 500 | 48,308 | 19,412 |
| DM Sans 600 | 48,280 | 19,192 |
| DM Sans 700 | 48,200 | 19,488 |
| Manrope 400 | 94,972 | 30,316 |
| Manrope 500 | 95,060 | 30,052 |
| Manrope 600 | 95,096 | 30,404 |
| Manrope 700 | 94,928 | 30,620 |
| Manrope 800 | 95,688 | 29,132 |
| **Total** | **668,812** | **227,780** |

This reduces the complete font asset set by 65.9%. A browser downloads only the
weights used on the requested page; these totals are asset sizes, not a measured
page-load time improvement. The replacement WOFF2 files preserve the original
fonts' appearance, rather than fetching a potentially different font release.
