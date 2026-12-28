import assert from "node:assert/strict";
import { tag33 } from "../src/labels33.js";
for (const [w, h] of [
  [1280, 720],
  [844, 390],
  [667, 375],
  [390, 844],
  [1024, 768],
]) {
  const s = Math.max(w < h ? 0.75 : 0.54, Math.min(w / 1100, h / 610));
  const radio = {
    y: w < h ? h * 0.73 : Math.max(49 * s, 34),
    halfW: Math.min(w * 0.48, 289 * Math.max(s, 0.78)),
    halfH: 39 * Math.max(s, 0.78),
  };
  let total = 0,
    visible = 0;
  for (const panel of [null, radio])
    for (const ceiling of [54 * s, 0.21 * h])
      for (const r of [18, 35, 62])
        for (let x = w * 0.1; x < w * 0.9; x += 13)
          for (let y = h * 0.1; y < h * 0.81; y += 13) {
            total++;
            const t = tag33(x, y, r, s, w, h, ceiling, panel, 151 * s);
            if (!t) continue;
            visible++;
            const [u, v] = t;
            assert(
              u > 45 * s &&
                u < w - 45 * s &&
                v > ceiling + 11 * s &&
                v < h - 60 * s,
            );
            assert(u > 257 * s || v > 161 * s);
            if (panel)
              assert(
                Math.abs(v - panel.y) > panel.halfH + 11 * s ||
                  Math.abs(u - w / 2) > panel.halfW + 45 * s,
              );
            assert(
              Math.hypot(
                Math.max(0, Math.abs(x - u) - 45 * s),
                Math.max(0, Math.abs(y - v) - 11 * s),
              ) >= r,
            );
          }
  assert(visible > total * 0.7);
  console.log("Side labels", w, visible, total);
}
