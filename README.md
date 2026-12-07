# qiita-articles

Qiita の記事を AI エージェントの力を借りて管理するリポジトリ。

## セットアップ方法

ツールチェーン管理に **mise**、スクリプトなどで使用する Node のパッケージマネージャに**pnpm** を採用しています。

```sh
mise install
pnpm install
```

## コマンド

| コマンド               | 内容                                                                       |
| ---------------------- | -------------------------------------------------------------------------- |
| `pnpm new <name>`      | 新たに記事を作成する                                                       |
| `pnpm preview`         | プレビューを起動する(保存すると自動で反映)                                 |
| `pnpm build`           | `articles/` を Qiita CLI の構成に変換して `dist/` に出力する               |
| `pnpm sync`            | `dist/` の記事 id と更新日時を `articles/*/qiita.metadata.json` に書き戻す |
| `pnpm qiita <command>` | `dist/` で qiita-cli を実行する (例: `pnpm qiita version`)                 |
| `pnpm fmt`             | フォーマット (oxfmt)                                                       |
| `pnpm lint`            | リントと自動修正 (oxlint でコード、textlint で `articles/`)                |

## 記事のディレクトリ構成

```
articles/<name>/
├── ARTICLE.md            # 記事本文
├── qiita.metadata.json   # 記事のメタデータ (CI が自動更新するため手で編集しない)
└── images/               # 記事で使う画像
```

- `<name>` は記事を区別するための名前であり、後から自由に変えることができる
- Qiita の記事は `qiita.metadata.json` の `id` で識別される
  - 初回投稿時に CI が `id` と `updated_at` を書き戻してコミットするため、投稿後は `git pull` すること

## 画像の扱い

Qiita はリポジトリ内の画像を扱えないため、ビルド時に `./images/foo.png` を `https://raw.githubusercontent.com/<owner>/<repo>/main/articles/<name>/images/foo.png` に書き換えています。

## 公開の流れ

1. `pnpm new <name>` で新しく記事を作成する
2. `pnpm preview` でブラウザのプレビューを確認しながら記事を書いていく
3. main に push すると、**GitHub Actions** が qiita-cli で Qiita に投稿し、メタデータを書き戻す
4. `ignorePublish: true` は下書き(投稿されない)、`ignorePublish: false` で投稿される
   - `private: true` にすると限定共有記事になる
