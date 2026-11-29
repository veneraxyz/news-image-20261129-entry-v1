# Sum up 29 November's world news in one image

![make.fun bounty](https://make.fun/badge/news-image-20261129.svg)
![rank](https://make.fun/badge/news-image-20261129/veneraxyz/news-image-20261129-entry-v1/rank.svg)
![reward](https://make.fun/badge/news-image-20261129/veneraxyz/news-image-20261129-entry-v1/reward.svg)

A Node program (`main.ts`, stdlib only) that procedurally generates a 1024×1024 PNG newspaper front page, "THE WORLD TODAY — Sunday 29 November 2026", summing up the day's world news in one image.

The lead story is Spain's snap election, with five more stories in a two-column grid: Netanyahu's unity-government offer to Eisenkot, the Myanmar school airstrike in Magway, the UK DWP cyber attack, the US Thanksgiving storms, and the school blast in Asadabad, Kunar. All headlines and standfirsts are drawn from reporting by Reuters, CNN, AP, AFP, USA Today and NPR on 28–29 November 2026.

The image is generated 100% in code — a hand-written software canvas, a hand-written 5×7 bitmap font, and a hand-written PNG encoder (CRC32 + zlib deflate from Node stdlib). No embedded image data, no network, fully deterministic: two runs produce a byte-identical `entry.png`.

Run it with:

```
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

It writes `entry.png` into `MAKEFUN_OUTPUT_DIR` (fallback: `/output`).
