import { bake } from './sketch';
import { ROOMS, cover, back } from './scenes';
const FONT = 'Cormorant';
const b64 = (a: Uint8Array) => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
(window as any).bakeAll = (W: number) => {
  const out: { name: string; size: number; data: string }[] = []; const meta: any[] = [];
  const add = (name: string, size: number, d: Uint8Array) => out.push({ name, size, data: b64(d) });
  add('cover', W, bake(W, 7, FONT, true, cover)); add('back', W, bake(W, 8, FONT, true, back));
  ROOMS.forEach((r, i) => {
    if (r.name !== 'launch') { add(`${r.name}-left`, W, bake(W, 100 + i * 10, FONT, true, r.left)); add(`${r.name}-right`, W, bake(W, 101 + i * 10, FONT, true, r.right)); }
    add(`${r.name}-floor`, W / 2, bake(W / 2, 102 + i * 10, FONT, true, r.floor));
    meta.push({ name: r.name, popups: r.popups.map((p) => ({ size: +p.size.toFixed(4), at: p.at.map((v) => +v.toFixed(4)) })) });
    r.popups.forEach((p, j) => { const S = Math.min(W, Math.max(256, Math.round((p.size * W * 1.15) / 128) * 128)); add(`${r.name}-pop${j}`, S, bake(S, 200 + i * 10 + j, FONT, false, p.draw, 7)); });
  });
  return { out, meta };
};
