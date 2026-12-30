# 数学用文字列

英数字を数学用の太字・斜体・筆記体・白抜き文字、丸囲み文字、上付き・下付き数字などに変換するツールです。

[数学用文字列変換ツールを開く](https://tatt61880.github.io/MathematicalStr/)

## 使い方

`x2` と入力すると、太字の「𝐱𝟐」、斜体の「𝑥2」、上付き数字を使った「x²」などが並びます。各結果の「コピー」で、改行を含めた文字列全体をコピーできます。
「全角英数字も変換」をオンにすると、`ｘ２` でも同じ結果になります。

すでに変換した文字を別の種類に変えるときは、入力欄に貼り付けて「標準の英数字に戻す」を押します。日本語や絵文字はそのまま残ります。入力内容はブラウザ内で処理し、送信・保存しません。

## 変換規則とフォント

- [src/converter.js](src/converter.js) の `definitions` に、変換先の文字範囲と例外を定義しています。たとえば斜体の `h` には「ℎ」を使います。標準の英数字に戻すための対応表も同じ定義から作ります。
- [src/main.js](src/main.js) が変換結果の表示とコピーを担当します。同梱フォントの[配布元・変換方法・ライセンス](fonts/README.md)も参照してください。
- [変換テスト](tests/converter.test.cjs) では、[従来の出力例](tests/fixtures/original.json) との一致や、変換した英数字を元に戻せることを確認します。

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。

## ローカルでの確認

[index.html](index.html) をブラウザで開くだけで利用できます。

```
npm ci
npm test
npm run lint
```

`npm run lint` はHTMLを検証し、JavaScriptとCSSを自動修正・整形します。`npm run lint:fix` ではHTMLの検証を省きます。
`npm run lint:check` はファイルを書き換えずに検査します。GitHub Pages には、整形チェックを含む検査に合格したコミットだけを公開します。

公開版のヘッダーには、配信用のHTMLを生成した日付を日本時間で表示します。日付にマウスを合わせるかタップすると、時刻も確認できます。ローカル版は `LOCAL` と表示します。
