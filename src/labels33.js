// Keep a projected rescue/gate label anchored while the camera banks.
// If every side is obstructed, keep the reticle, bearing and tracker alone.
export function tag33(x, y, r, s, w, h, ceiling, radio, sideBottom) {
  const half = 45 * s,
    gap = 14 * s,
    edge = Math.max(26 * s, r);
  const safeX = Math.min(w - half - 8 * s, Math.max(half + 8 * s, x));
  const near = x < w / 2 ? 1 : -1;
  const valid = (px, py) => {
    if (
      px < half + 5 * s ||
      px > w - half - 5 * s ||
      py < ceiling + gap ||
      py > h - 70 * s
    )
      return false;
    if (px - half < 212 * s && py < sideBottom + gap) return false;
    if (
      radio &&
      Math.abs(py - radio.y) < radio.halfH + gap &&
      Math.abs(px - w / 2) < radio.halfW + half + 6 * s
    )
      return false;
    return true;
  };
  if (x < 0 || x > w || y < 0 || y > h) return;
  if (valid(safeX, y - edge - gap)) return [safeX, y - edge - gap];
  if (valid(safeX, y + edge + gap)) return [safeX, y + edge + gap];
  for (const sign of [near, -near]) {
    const px = x + sign * (edge + half + 6 * s);
    if (valid(px, y)) return [px, y];
  }
}
