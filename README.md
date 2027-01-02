# BLOCKY 事業管理ポータル

チームでタスク・決定事項・事業計画・商品・議事録・収益試算を共有するサイトです。

> このリポジトリは公開設定です。見積額・担当者名・利益配分などの事業データはコードに書かず、共有データベースに保存します。初期データのファイルは `private/`（Git対象外）に置きます。

## 構成

| 場所 | 役割 |
|---|---|
| `webapp/` | 画面（Next.js の静的書き出し）。`webapp/out/` が公開される |
| `worker/` | API（Cloudflare Workers）。入力検証は `worker/lib/kinds.js` |
| `schema.sql` | D1 のテーブル。初回アクセス時に自動作成される |
| `webapp/lib/sim.ts` | 収益計算 |

写真は R2 の `blocky/` 以下に保存します。旧アプリのテーブル（`projects`・`shots`）と写真には触れません。

## 公開の手順

1. Cloudflare の Worker 設定「変数とシークレット」に、シークレットとして `EDIT_CODE`（推測されにくい8文字以上）を登録する。
2. 同じ場所に `VIEW_CODE`（8文字以上、`EDIT_CODE` とは別の値）も登録する。登録するまで、サイトには何も表示されない。「ビルド」の中の変数欄ではなく「ランタイム変数とシークレット」に入れる。
3. 本番用のブランチに反映してデプロイする。
4. サイトを開き、「編集コードを入力する」→ 初期データのファイルを選ぶ。

### お客さんのアンケート

`/survey/` は閲覧コードなしで開けるお客さん用のページです。答えは `/voices/` で見られます（閲覧コードが必要。名前と連絡先は編集コードを入れた人だけ）。`?from=salon-店の名前` を付けると、店ごとに数えます。送信後の「案内を受け取る」ボタンの行き先は、`webapp/lib/survey.ts` の `NEWS` に入れます（空の間は「準備中」と出ます）。選択肢を変えるときは `webapp/lib/survey.ts` と `worker/lib/survey.js` を両方直します。

### ページの分け方

- `/` … お客さん用の販売ページ（`webapp/components/SalesPage.tsx`）。誰でも見られるので、原価や社内のメモは書かない。今は注文を受けず、アンケートへ案内する。
- `/survey/` … アンケート。誰でも答えられる。
- `/team/` と、そのほかのページ … メンバー用。閲覧コードが要る。

### アンケートの答えを Notion へ写す

答えは必ず D1 に保存し、そのあと Notion の表「アンケートの答え」へ写します（`worker/lib/notion.js`）。送れなかった分は、次の回答のときか、1時間ごとに送り直します。

1. Notion でインテグレーションを作り、事業ノートのページに「接続」で追加する。
2. その鍵を、Cloudflare のシークレットに `NOTION_TOKEN` という名前で登録する。登録するまで、Notion には何も送らない。

### 支払い（Stripe）

`STRIPE_SECRET_KEY` に、Stripeの**テスト用**シークレットキー（`sk_test_` で始まるもの）をシークレットとして登録すると、購入ページで支払いを試せます。本番用のキーでは動かないようにしてあります（`worker/lib/pay.js`）。商品は「商品」で希望販売価格を円で入れたものだけ買えます。お客さんの名前や住所はStripeだけに保存されます。

コードを変えたいときは、シークレットの値を変更します。以前のコードは使えなくなります。写真は推測できない長いURLで配信しており、`VIEW_CODE` の対象外です。

## 変更するとき

```sh
cd webapp && npm ci
npm run typecheck && npm test
npm run build            # webapp/out を更新。変更と一緒にコミットする
```

保存する項目を増やすときは、`worker/lib/kinds.js`（検証）と `webapp/lib/kinds.ts`（入力フォーム）の両方に追加します。

内容をまとめて更新するときは、データファイルの項目に `from`（前に配った内容。複数版なら配列）を付けます。「その他」→「データファイルを読み込む」で、人が書きかえていない欄だけが新しくなります。

## テスト

APIのテストは、空のローカルデータベースで起動したサーバーに対して実行します。本番には実行しないでください。

```sh
npx wrangler@4 dev --var EDIT_CODE:local-test-code --var VIEW_CODE:local-view-code
node --test worker/tests/api.test.mjs   # 別のターミナルで
# 支払いのテストは、起動時に --var STRIPE_SECRET_KEY:sk_test_local --var STRIPE_API:http://localhost:8799 を足す
node --test worker/tests/pay.test.mjs
node --test worker/tests/survey.test.mjs
# Notionのテストは、起動時に --var NOTION_TOKEN:ntn_local --var NOTION_API:http://localhost:8796 を足し、ほかのテストと分けて動かす
node --test worker/tests/notion.test.mjs
```

同じサーバーで10分以内に再実行すると、コード間違いの制限により失敗します。`.wrangler/` を消してやり直してください。
