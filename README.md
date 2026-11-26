# 230の空間群を3Dで見る / The 230 Space Groups in 3D

230個すべての空間群について、単位胞の中の対称要素・等価位置・実在の結晶構造をブラウザ上で3D表示する静的サイトです（日本語 / English）。
結晶外形と点群を扱う [The 32 Crystal Classes in 3D](https://crystalsymmetry.github.io/morphology/)（Frank Hoffmann 氏）に着想を得て、その「結晶構造・空間群版」として作成しました。コードとデザインは独自実装です。

An interactive, static web page that shows the symmetry elements, equivalent positions and example crystal structures of all 230 space groups.

## できること

- **230空間群の選択** — 晶系タブと点群ごとの一覧、番号・記号（`62`, `Pnma`, `P21/c`, `D2h`）での検索、← → キーで前後へ
- **対称要素の3D表示** — 回転軸・らせん軸（破線）・回反軸・鏡映面・映進面（破線の縁と映進ベクトルの矢印）・対称心。種類ごとに表示切替、ラベル、軸方向／面の真横からの視点
- **一般位置と特殊位置** — 試験原子を x, y, z スライダーで動かすと等価位置がすべて追従し、対称要素の上で重なって数が減る様子が見える。ワイコフ位置（全1731個）の選択、多重度とサイト対称性の表示
- **対称操作のアニメーション** — 操作（または対称要素の ▶）をクリックすると、構造の複製がらせん運動・鏡映・反転などで連続的に動き、元の構造に重なる
- **実在の結晶構造 50例** — 岩塩、ダイヤモンド、石英、ルチル、ペロブスカイト、方解石、ガーネットなど
- **投影図** — a / b / c 方向の2D投影（ITA の図に準じた記号。高さと掌性の表示つき）
- **クイズ** — 対称要素を隠したパターンから空間群を当てる
- ライト / ダーク表示、スマートフォン対応

## ローカルで見る

`index.html` をブラウザで直接開けば動きます（ビルド不要・外部通信なし）。サーバー経由で見る場合:

```sh
python3 -m http.server 8000   # → http://localhost:8000/
```

## GitHub Pages で公開する

1. GitHub で空のリポジトリを作る（例: `space-groups`）
2. このディレクトリを push する

   ```sh
   git remote add origin git@github.com:<ユーザー名>/space-groups.git
   git push -u origin main
   ```
3. リポジトリの **Settings → Pages → Build and deployment** で *Deploy from a branch*、ブランチ `main` / フォルダ `/ (root)` を選ぶ
4. 数分後に `https://<ユーザー名>.github.io/space-groups/` で公開されます

パスはすべて相対指定なので、リポジトリ名は何でも構いません。

## 構成

| パス | 内容 |
| --- | --- |
| `index.html`, `css/style.css` | ページ本体とスタイル |
| `js/core.js` | 空間群の計算（対称操作の解析、対称要素の導出、軌道、サイト対称性、ワイコフ位置の判定） |
| `js/viewer.js` | three.js による3D表示とアニメーション |
| `js/diagram.js` | 2D投影図（SVG） |
| `js/app.js`, `js/i18n.js` | 画面の制御、日英の文字列 |
| `js/examples.js` | 実在構造のデータ |
| `data/spacegroups.js` | 230空間群の対称操作・記号・ワイコフ位置（自動生成） |
| `tools/build_data.py` | 上記データの生成スクリプト |
| `vendor/three.min.js` | three.js r149 |

## データについて

- 設定は ITA の標準設定です: 単斜晶系は b 軸主軸、原点が2通りある群は原点選択 2、菱面体格子は六方軸。
- 対称操作と記号は [spglib](https://spglib.readthedocs.io/) の Hall 記号データベース、ワイコフ位置は [PyXtal](https://github.com/MaterSim/PyXtal) の表から取得し、生成時に両者を相互検証しています（一般位置が一致すること、各特殊位置の軌道が表の多重度と一致すること）。
- 対称要素の位置、らせん・映進成分、映進面の名前（a, b, c, n, d, e, g）、サイト対称性は、対称操作からブラウザ内で計算しています。
- 実在構造の格子定数と原子座標は文献値を丸めたもので、結合距離と配位数が既知の値に合うことを確認しています。厳密な値が必要な場合は原論文やデータベースを参照してください。
- 立方晶系など対称要素が非常に多い群では、初期状態で一部の種類だけを表示します（ツールバーで切替）。投影図では視線に対して傾いた要素は描きません。

データを作り直す場合:

```sh
pip install spglib numpy
curl -LO https://raw.githubusercontent.com/MaterSim/PyXtal/master/pyxtal/database/wyckoff_list.csv
python tools/build_data.py wyckoff_list.csv
```

## クレジット

- 着想: Frank Hoffmann, [The 32 Crystal Classes in 3D](https://crystalsymmetry.github.io/morphology/)
- [three.js](https://threejs.org/)（MIT License、`vendor/three.LICENSE.txt`）
- [spglib](https://spglib.readthedocs.io/)（BSD-3-Clause）、[PyXtal](https://github.com/MaterSim/PyXtal)（MIT License）
