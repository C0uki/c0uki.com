// 日本語を、改行してよいまとまりに分ける。CSS の auto-phrase は Safari / Firefox で効かないので、ビルド時に区切る
import { loadDefaultJapaneseParser } from 'budoux';

const parser = loadDefaultJapaneseParser();
const MAX = 12; // これより長くはつなげない（スマホの1行の半分くらい）
const NBSP = '\u00a0'; // 改行しない空白

/** 前のまとまりが次の言葉にかかっていて、間で改行すると読みにくいか */
function joins(prev: string, next: string) {
  const a = prev.trim();
  const b = next.trim();
  if (/[、。・）]$/.test(a) || /^[（]/.test(b)) return false;
  if (a.length <= 2) return true; // 影の｜刃
  const length = (a + b).length;
  if (b.length <= 4 && /。$/.test(b)) return length <= 17; // 日本一周すごろく｜ゲーム。
  if (length > MAX) return false;
  return (
    /[のないうくすつぬぶむるただ]$/.test(a) || // 自分の｜手で、低い｜レイヤーから、遊べる｜ゲームや
    (b.length <= 6 && /。$/.test(b)) // 作り直すのが｜好きです。
  );
}

export function phrases(text: string): string[] {
  const out: string[] = [];
  for (const part of parser.parse(text)) {
    const prev = out.at(-1);
    if (prev && joins(prev, part)) out[out.length - 1] += part;
    else out.push(part);
  }
  return out.map((p) =>
    p
      .replace(/[!-~]+(?: \/ [!-~]+)+/g, (list) => list.replaceAll(' ', NBSP)) // Rust / TypeScript / Python
      .replace(/(?<=\S) (?=\/)/g, NBSP) // 行の頭に / を置かない
      .replace(/(?<=[A-Za-z0-9]) (?=[ぁ-ん用])/g, NBSP) // Windows で、Windows 用
      .replace(/）(?=内)/g, '）\u2060') // （テザリング）内
      .replace(/^\S.*$/, (s) => (s.length <= MAX + 2 ? s.replace(/ (?=\S)/g, NBSP) : s)),
  );
}
