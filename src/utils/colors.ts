export const PALETTE = {
  background: 0x0a0a0f,
  gridLine: 0x1a1a2e,
  defaultCell: 0x16213e,
  defaultCellA: 0x0d2b1a,
  defaultCellB: 0x0d1f2b,
  defaultCellC: 0x2b0d1a,
  highlightA: 0x00ff88,
  highlightB: 0x00ccff,
  highlightC: 0xff006e,
  accumulateEnd: 0xffbe0b,
  activeBeam: 0xffbe0b,
  wmmaTileOutline: 0x8338ec,
  text: 0xe0e0e0,
} as const;

export function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const rr = Math.round(ar + (br - ar) * t);
  const rg = Math.round(ag + (bg - ag) * t);
  const rb = Math.round(ab + (bb - ab) * t);
  return (rr << 16) | (rg << 8) | rb;
}

export function colorToHex(c: number): string {
  return "#" + c.toString(16).padStart(6, "0");
}

export function hexToArray(c: number): [number, number, number] {
  return [((c >> 16) & 0xff) / 255, ((c >> 8) & 0xff) / 255, (c & 0xff) / 255];
}