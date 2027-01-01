# c0uki.com

Couki のポートフォリオ。Astro で作った静的サイトです。作品を曲のように並べた、音楽アプリ風のデザインにしています。

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ に出力
npm run check    # 型の検査
```

## 管理画面で編集する

<https://c0uki.com/esd/> で、作品とプロフィールを編集できます（[Sveltia CMS](https://sveltiacms.app/)）。保存すると `main` ブランチにコミットされ、Cloudflare Pages のビルドが終わるとサイトに出ます。元に戻したいときは、GitHub でそのコミットを取り消します。

### 最初の1回: アクセストークンを作る

1. GitHub の [Fine-grained tokens](https://github.com/settings/personal-access-tokens/new) を開く
2. **Repository access** で「Only select repositories」を選び、`C0uki/c0uki.com` だけを指定する
3. **Permissions → Repository permissions** で **Contents** を「Read and write」にする
4. 作ったトークンを、管理画面の「アクセストークンを使用してログイン」に貼り付ける

トークンはそのブラウザに保存されます。共用の PC では使わず、使い終わった端末ではログアウトしてください。期限が切れたら作り直します。

## 構成

| パス | 内容 |
|---|---|
| `src/data/projects.json` | 作品の情報 |
| `src/data/profile.json` | 自己紹介と連絡先 |
| `src/assets/works/` | 作品の画面の画像 |
| `src/assets/icons/` | 作品のアイコン（一覧・再生バー・画像のない作品の画面） |
| `src/lib/palette.ts` | 配色の計算 |
| `src/lib/works.ts` | データを画面用にまとめる処理 |
| `src/lib/phrases.ts` | 日本語を文節で改行するための区切り（[BudouX](https://github.com/google/budoux)） |
| `src/components/` | `TrackList`（一覧）、`WorkPanel` / `ProfilePanel`（右の画面）、`PlayerBar`（再生バー）、`T`（日英の文） |
| `src/scripts/player.ts` | 作品の切り替え、キー操作、絞り込み |
| `public/esd/config.yml` | 管理画面の項目 |
| `public/.well-known/discord` | Discord の「接続」に c0uki.com を載せるための確認用。消さない |

`public/esd/cms/` は、ビルドや開発サーバーの起動時に npm パッケージから写されるファイルです。

## 作品の決まり

- `label` は `released`（公開中）/ `developing`（開発中）/ `planned`（構想中）。並び順はこの順で、同じラベルの中は `projects.json` に書いた順です。
- `hold: true` の作品は表示されません。
- 公開ページと GitHub は、作品画面の「公開ページを開く」「GitHub を開く」ボタンから開きます。入力していないほうのボタンは出ません。再生バーは作品を選ぶためだけに使います。
- `image` は横長（16:10 くらい）がおすすめです。空なら、ジャケット（`cover`）の絵を大きく表示します。
- `cover.icon` は一覧と再生バーに出る絵です。SVG / PNG / JPEG / WebP が使えます。320×200 の横長で描き、中央の正方形だけで絵が成り立つようにすると、一覧でも大きな画面でもきれいに出ます。正方形の画像も使えます。空なら `cover.text` の文字を出します。
- 今のアイコンは ArtCraft の [VectorCraft](https://getartcraft.com/apps/vectorcraft) で描いた SVG です。
- `id` は URL の `#` に付きます（例: `https://c0uki.com/#dentya`）。変えると共有済みのリンクが切れます。

## 配色

作品を選ぶと、サイト全体の色が変わります。背景色と差し色はビルド時に画像から選びます。画像がなければジャケットの色を使います。`colors` に色を入れると、そちらを優先します。

文字色は、背景とのコントラストが 4.5:1 以上になるように計算します。指定した色が読みにくいときは、明るさだけ少し変わることがあります。

## 言語

日本語と英語の文は、どちらも HTML に入っています。最初の表示はブラウザの言語設定（日本語以外は英語）で決まり、選び直した言語は `localStorage` に保存されます。
