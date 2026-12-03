# c0uki.com

Couki のポートフォリオ。Astro で作った静的サイトです。

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ に出力
```

## 構成

| パス | 内容 |
|---|---|
| `src/pages/` | ページ。ファイルを足すとそのままページになります |
| `src/layouts/Base.astro` | 共通の枠（ヘッダー、言語切り替え） |
| `src/components/` | `T.astro`（日英の文）、`ProjectCard.astro`（作品カード） |
| `src/data/projects.json` | 作品の情報。ここを書き換えるとカードが変わります |
| `src/styles/global.css` | 配色（端末のライト / ダーク設定に自動で合わせる）と見た目 |

## 作品を足す

`src/data/projects.json` に1件足します。

```json
{
  "id": "my-app",
  "name": "名前",
  "label": "released",
  "description": { "ja": "日本語の説明", "en": "English description" },
  "tags": ["TypeScript"],
  "links": { "github": "https://github.com/C0uki/my-app", "site": null }
}
```

- `label` は `released`（公開中）/ `developing`（開発中）/ `planned`（構想中）。
- 並び順はラベルごと（公開中 → 開発中 → 構想中）で、同じラベルの中は書いた順です。
- `hold: true` を付けた作品は表示されません。

## 言語

日本語と英語の文は、どちらも HTML に入っています。最初の表示はブラウザの言語設定（日本語以外は英語）で決まり、選び直した言語は `localStorage` に保存されます。
