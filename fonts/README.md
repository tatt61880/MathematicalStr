# Noto Sans Math

変換結果の表示に使用するフォントです。外部のフォント配信サービスには接続せず、このディレクトリーから読み込みます。

- 配布元: https://github.com/google/fonts/tree/main/ofl/notosansmath
- 原本: `NotoSansMath-Regular.ttf`（Version 3.000）
- ライセンス: SIL Open Font License 1.1。全文は `OFL.txt` を参照してください。
- 同梱ファイルは原本を WOFF 形式に変換したものです。グリフの追加・削除やデザインの変更はしていません。

# STIX Two Math

太字・斜体・太字斜体の英字と太字の数字に使用し、Noto Sans Math のサンセリフと区別します。
コピーする文字列や変換表は変更しません。

- [配布元](https://github.com/google/fonts/tree/main/ofl/stixtwomath) の `STIXTwoMath-Regular.ttf`（Version 2.12 b168a）を使用しています。
- ライセンスは SIL Open Font License 1.1 です。[STIX-OFL.txt](STIX-OFL.txt) に全文を収録しています。
- 使用する文字のみを FontTools で抽出し、WOFF2 に変換しています。

```
pyftsubset STIXTwoMath-Regular.ttf --unicodes=U+210E,U+1D400-1D49B,U+1D7CE-1D7D7 --flavor=woff2 --output-file=STIXTwoMath-Subset.woff2 --drop-tables+=MATH --layout-features='' --name-IDs='*'
```
