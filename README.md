# Packet Town

街にケーブルや機器を配置し、青いサーバーから全戸に通信を届けるパズル。最初の面では中央の空き3マスにケーブルを置いて通信テストを押します。[仕様とIssue案](docs/GAME.md)

## 起動

Node.js 22.12 以上、npm、Bash、Python 3 を使用します。

```sh
npm ci
npm run dev
```

- npm test でルールのテスト、npm run build で型チェックと dist 生成、npm run preview でビルド結果を確認します。
- bash scripts/test.sh で共通テンプレートの検証も実行します。クラウドの初期化には bash scripts/setup.sh を使えます。
- 公開時に配信するのは dist の中身だけです。外部APIや画像の取得は不要です。
