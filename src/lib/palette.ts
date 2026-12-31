// 作品ごとの配色を決める。
// 背景色と差し色を画像から取り出し（管理画面で指定があればそれを使い）、
// 文字色などは、読みやすいコントラストになるように計算する。
import sharp from 'sharp';

export interface Palette {
  bg: string;
  ink: string;
  sub: string;
  accent: string;
  onAccent: string;
  bar: string;
  track: string;
}

type Lch = [l: number, c: number, h: number];

// ---- 色の変換（OKLCH ⇔ sRGB） ----
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function rgbToLch(r: number, g: number, b: number): Lch {
  const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  return [L, Math.hypot(a, bb), Math.atan2(bb, a)];
}

function lchToRgb([L, C, h]: Lch): number[] {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** 画面に出せない鮮やかさは、出せるところまで落とす */
function toHex([L, C, h]: Lch): string {
  const l = Math.min(1, Math.max(0, L));
  let c = C;
  let rgb = lchToRgb([l, c, h]);
  while (c > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
    c = Math.max(0, c - 0.004);
    rgb = lchToRgb([l, c, h]);
  }
  return '#' + rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('');
}

const isHex = (s?: string | null): s is string => /^#[0-9a-f]{6}$/i.test(s ?? '');
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const fromHex = (hex: string): Lch => rgbToLch(...(channels(hex) as [number, number, number]));

export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = channels(hex).map((v) => toLinear(v / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** すべての相手に対して min 以上のコントラストになるまで、明るさを dir の向きへ動かす */
function push(color: Lch, against: string[], min: number, dir: 1 | -1): string {
  let [l, c, h] = color;
  let hex = toHex([l, c, h]);
  while (against.some((a) => contrast(hex, a) < min) && l > 0 && l < 1) {
    l += dir * 0.01;
    hex = toHex([l, c, h]);
  }
  return hex;
}

// ---- 画像から2色を選ぶ ----
async function pick(file: string): Promise<{ bg: Lch; accent: Lch }> {
  const { data } = await sharp(file).resize(96, 60, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = `${r >> 5},${g >> 5},${b >> 5}`;
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += r; e.g += g; e.b += b;
    buckets.set(key, e);
  }
  const total = data.length / 3;
  const colors = [...buckets.values()]
    .map((e) => ({ share: e.n / total, lch: rgbToLch(e.r / e.n, e.g / e.n, e.b / e.n) }))
    .sort((a, b) => b.share - a.share);

  const bg = colors[0].lch;
  // 差し色: 背景と見分けがつき、鮮やかで、ある程度の面積がある色
  const score = ({ share, lch: [l, c, h] }: (typeof colors)[number]) => {
    const hue = Math.abs(Math.atan2(Math.sin(h - bg[2]), Math.cos(h - bg[2]))) / Math.PI;
    return c * Math.min(1, share / 0.01) ** 0.5 * (0.4 + Math.abs(l - bg[0]) + hue * Math.min(1, bg[1] / 0.05));
  };
  const accent = colors.reduce((a, b) => (score(b) > score(a) ? b : a)).lch;

  // 白・黒・灰色ばかりの画像は、差し色の色味を背景に混ぜる
  if (bg[1] < 0.02) return { bg: bg[0] > 0.6 ? [0.89, 0.055, accent[2]] : [Math.max(0.2, bg[0]), 0.035, accent[2]], accent };
  return { bg, accent };
}

export async function makePalette(opts: { file?: string; cover: string; background?: string | null; accent?: string | null }): Promise<Palette> {
  const cover = fromHex(opts.cover);
  const auto = opts.file
    ? await pick(opts.file)
    : { bg: [0.27, Math.min(0.07, cover[1]), cover[2]] as Lch, accent: [0.8, Math.max(0.09, Math.min(0.15, cover[1])), cover[2]] as Lch };
  let bg = isHex(opts.background) ? fromHex(opts.background) : auto.bg;
  const accent = isHex(opts.accent) ? fromHex(opts.accent) : auto.accent;

  // 中間の明るさの背景では白も黒も読みにくいので、明暗どちらかに寄せる
  const dark = contrast(toHex(bg), '#ffffff') > contrast(toHex(bg), '#111111');
  bg = fromHex(push(bg, [dark ? '#ffffff' : '#111111'], 7.5, dark ? -1 : 1));
  const bgHex = toHex(bg);
  const [l, c, h] = bg;

  const bar = dark ? toHex([l + 0.07, c, h]) : toHex([0.985, Math.min(0.012, c), h]);
  const dir = dark ? 1 : -1;
  const ink = push([dark ? 0.96 : 0.28, Math.min(0.03, c), h], [bgHex, bar], 7, dir);
  const sub = push([dark ? 0.7 : 0.5, Math.min(0.06, c), h], [bgHex, bar], 4.5, dir);
  const accentHex = push(accent, [bgHex, bar], 3, dir);
  const onDark = toHex([0.2, Math.min(0.04, accent[1]), accent[2]]);
  // 差し色の上の文字は、そのままで読める色を選ぶ。どちらも足りなければ、背景との差が開く向きに差し色を動かす
  const readable = ['#ffffff', onDark].find((v) => contrast(accentHex, v) >= 4.5);
  const onAccent = readable ?? (dark ? onDark : '#ffffff');
  const finalAccent = push(fromHex(accentHex), [onAccent], 4.5, dir);
  const track = toHex(dark ? [l + 0.2, c, h] : [0.82, Math.min(0.03, c), h]);
  return { bg: bgHex, ink, sub, accent: finalAccent, onAccent, bar, track };
}

/** ジャケットの上の文字色 */
export const inkOn = (hex: string) => (contrast(hex, '#ffffff') >= 3 ? '#ffffff' : '#1b1b1b');
export const safeHex = (hex: string | null | undefined, fallback: string) => (isHex(hex) ? hex : fallback);
export const cssVars = (p: Palette) =>
  `--bg:${p.bg};--ink:${p.ink};--sub:${p.sub};--accent:${p.accent};--on-accent:${p.onAccent};--bar:${p.bar};--track:${p.track}`;
