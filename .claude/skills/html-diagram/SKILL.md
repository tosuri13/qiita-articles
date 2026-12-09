---
name: html-diagram
description: HTMLで構成図やシステム図を描いてPNGに書き出す。構成図・アーキテクチャ図・システム図を作るときに使う。
---

# html-diagram

`.html`を書き、`render.sh`でPNGに書き出したら画像を見て、見づらいところがあれば直す。`.html`とPNGは`articles/<name>/images/`に置き、記事からは`./images/<name>.png`で参照する。

## テンプレート

```html
<!doctype html>
<meta charset="utf-8" />
<link rel="stylesheet" href="../../../.claude/skills/html-diagram/diagram.css" />
<script src="../../../.claude/skills/html-diagram/diagram.js"></script>

<div class="diagram row">
  <div class="box" id="a" data-title="枠の名前">
    <div class="node" id="b"><img src="<アイコンのURL>" />ラベル</div>
  </div>
  <div class="node" id="c"><img src="<アイコンのURL>" />ラベル</div>
</div>

<script>
  edge("b", "c", "線のラベル");
</script>
```

- 記事に載せるので横長にする
- 配置は`row`(横並び)、`col`(縦並び)、`grid`(`--cols`列の格子)、`box`(タイトル付きの枠)の入れ子で決める
  - 間隔は`style="--gap: 48px"`で変える(`grid`は`--gap: <縦> <横>`)
  - 枠の中身は中央にそろう
- 矢印は`edge(from, to, label, { dash, both, offset })`で引く
  - ラベルは横線なら線の上、縦線なら線の右に置かれる。長いときは`\n`で改行する
  - 同じ要素の間に2本引くときは`offset`(px)で平行にずらす。正の値なら進行方向の右側、負の値なら左側にずれ、ラベルもずらした側に置かれる
  - `from`と`to`は`id`で、辺を指定するときは`"id:b"`のように`t`/`r`/`b`/`l`を付ける
  - 矢印の長さは要素の間隔で決まるので、ラベルが収まるように`--gap`を広げる
- アイコン
  - サービスのロゴ: `https://cdn.simpleicons.org/<slug>`
  - それ以外: Tossfaceの絵文字(公式リポジトリのSVG) `https://cdn.jsdelivr.net/gh/toss/tossface@v1.6.1/dist/svg/u<CODEPOINT>.svg`
    - `<CODEPOINT>`は大文字の16進数(例: 💻 → `u1F4BB.svg`)
    - ZWJシーケンスなどの複数コードポイントは`_`でつなぐ(例: 🧑‍💻 → `u1F9D1_u200D_u1F4BB.svg`)
    - 色や形を変えると二次的著作物として禁止されるので、そのまま使う
  - URLは`curl -sI`で200が返るか確認してから使う

## 書き出し

```sh
.claude/skills/html-diagram/render.sh articles/<name>/images/<name>.html
```

線と要素・ラベルの重なりや、ラベルに対して短すぎる線があれば警告が出るので、なくなるまで直す。
