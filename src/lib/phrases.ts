// 日本語を文節に分ける。改行を文節の切れ目だけにするため（CSS の auto-phrase は Safari / Firefox で効かない）
import { loadDefaultJapaneseParser } from 'budoux';

const parser = loadDefaultJapaneseParser();

export function phrases(text: string): string[] {
  const out: string[] = [];
  for (const part of parser.parse(text)) {
    const prev = out.at(-1);
    // 「影の｜刃」のような短すぎる区切りはつなげる
    if (prev && prev.trim().length <= 2 && !/[、。]$/.test(prev)) out[out.length - 1] += part;
    else out.push(part);
  }
  // 「Windows で」のような英字と日本語の間や、短い文節の中の空白では改行しない
  return out.map((p) =>
    p.trim().length <= 14
      ? p.replace(/(?<=\S) (?=\S)/g, '\u00a0')
      : p.replace(/(?<=[A-Za-z0-9]) (?=[ぁ-んァ-ヶ一-龠])/g, '\u00a0'),
  );
}
