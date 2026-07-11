# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## リポジトリの状態

このリポジトリは営業日報システムの設計ドキュメント(`docs/`)に加え、`docs/requirements.md` 10章の使用技術(TypeScript / Next.js App Router / shadcn+Tailwind / Prisma / Vitest)に基づき `create-next-app` で初期化したNext.jsアプリの雛形を含む。画面・API・DBスキーマの実装コードはまだない(雛形のみ)。

gitリポジトリ化済み(`git init`)で、GitHubリモート `origin` は `https://github.com/KOU160/nippou.git`(デフォルトブランチ `main`)。devcontainer環境ではリポジトリの所有者がrootでユーザーがvscodeのため、初回セットアップ時に `git config --global --add safe.directory /workspaces/example5` の実行と、ローカルの `user.email`/`user.name` 設定が必要だった(コンテナが再作成されるとこの設定が失われる可能性がある点に注意)。

### ビルド/lint/テストコマンド

- `npm install` — 依存関係のインストール
- `npm run dev` — 開発サーバー起動
- `npm run build` — 本番ビルド
- `npm run lint` — ESLint実行(`eslint.config.mjs`、`eslint-config-next` の flat config)
- `npm run test` — Vitest実行(`vitest run`、単発実行・CI向け)
- `npm run test:watch` — Vitestをwatchモードで実行(ローカル開発向け)
- テストは `vitest.config.ts`(environment: jsdom、`resolve.tsconfigPaths: true` でNext.jsの `@/*` パスエイリアスを解決)と `vitest.setup.ts`(`@testing-library/jest-dom` のマッチャー登録)で構成。テストファイルは対象ファイルと同じディレクトリに `*.test.ts` / `*.test.tsx` として配置する(例: `app/page.test.tsx`)
- pre-commitフックはHusky(`.husky/pre-commit`)+ lint-staged(`package.json` の `lint-staged` フィールド)で構成。ステージされた `*.{js,jsx,ts,tsx}` に対して `eslint --fix` を実行し、エラーがあればコミットをブロックする(warningでは止まらない)。`npm install` 時に `prepare` スクリプトが `.husky/` を有効化する
- `make help` でデプロイ含む主要コマンド一覧を表示できる(`Makefile` 参照)。`make docker-build` はローカルDockerビルド、`make deploy` はビルド・Artifact Registryへのpush・Cloud Runデプロイを一括実行(いずれも要 `gcloud` 認証)

### CI/CD(GitHub Actions → Cloud Run)

- GCPプロジェクト: `nippou-502012` / リージョン: `asia-northeast1` / Cloud Runサービス名・Artifact Registryリポジトリ名: `sales-daily-report`
- GitHubリポジトリ: `KOU160/nippou`
- `.github/workflows/ci-cd.yml` — `test` ジョブ(lint・`tsc --noEmit`・Vitest)は push/PR で常時実行。`deploy` ジョブは `test` 成功後、`main` へのpush時のみ実行し、Dockerイメージをビルドして Artifact Registry に push、Cloud Run にデプロイする
- GCPへの認証は Workload Identity Federation(サービスアカウントJSONキーは使わない)。GitHub Actions Secretsに `GCP_WORKLOAD_IDENTITY_PROVIDER` と `GCP_SERVICE_ACCOUNT` の設定が必要(値は `scripts/gcp-bootstrap.sh` の実行結果として出力される)
- `scripts/gcp-bootstrap.sh` — Artifact Registryリポジトリ・デプロイ用サービスアカウント・Workload Identity Pool/Providerを作成する初回セットアップスクリプト。ユーザー自身が `gcloud auth login` 済みの状態でローカル実行する必要がある(Claude Codeはこのプロジェクトの認証情報を持たないため代理実行できない)
- `Dockerfile` は Next.js の `output: "standalone"`(`next.config.ts`)を前提としたマルチステージビルド。Cloud Runの `PORT` 環境変数(既定8080)をそのまま `server.js` に渡す構成
- Prisma導入時、DBアクセスにCloud SQLやシークレットを使う場合はCloud Runの実行時サービスアカウントを別途作成し、最小権限を付与すること(現状はCloud Runのデフォルトサービスアカウントを使用)
- デプロイ済みURL(2026-07-11時点、mainへのpushのたびに同URLへ再デプロイされる): `https://sales-daily-report-485173493327.asia-northeast1.run.app`
- **Cloud Runは `--allow-unauthenticated` で公開設定**(`.github/workflows/ci-cd.yml` の `deploy-cloudrun` ステップの `flags`)。アプリ側にまだ認証機能がないため暫定的に誰でもアクセス可能。本番相当のデータを扱う前に、アプリ側認証の実装 or Cloud Run側のアクセス制限(`--no-allow-unauthenticated` + IAP等)への切り替えを検討すること

### 使用技術と現在の構成

- 言語: TypeScript / フレームワーク: Next.js(App Router、`app/` ディレクトリ、`--no-src-dir`)
- スタイル: Tailwind CSS(`@tailwindcss/postcss`)。shadcn/ui は未初期化(`npx shadcn@latest init` は未実行)
- テスト: Vitest + React Testing Library(`@testing-library/react` / `@testing-library/jest-dom` / `@testing-library/user-event`)+ jsdom
- Prisma・OpenAPI(Zod)は `docs/requirements.md` 10章で指定されているが未導入
- デプロイ: Google Cloud Run(GitHub Actions経由、詳細は上記CI/CDセクション参照)
- Next.jsのメジャーバージョンが16系のため、生成された `AGENTS.md` に「学習データにある知識と異なる可能性があるため `node_modules/next/dist/docs/` を確認してから実装すること」という注意書きがある。実装作業の前に一読すること

## ドキュメント一式(`docs/`)

以下の4つのドキュメントは一体の設計をなしており、どれか1つを変更する場合は他のドキュメントとの整合性を保つこと:

- `docs/requirements.md` — 機能要件と正式なER図(Mermaid `erDiagram`)。エンティティ名・フィールド・ステータスの列挙値(例: `DAILY_REPORT.status: draft/submitted/approved/rejected`)についての一次情報源。
- `docs/screen_definitions.md` — 画面一覧(`SC-01`〜`SC-12`)、Mermaidによる画面遷移図、画面ごとの項目・操作の一覧。要件定義書の章番号を参照している。
- `docs/api_design.md` — REST API設計(エンドポイント、リクエスト/レスポンスのJSON例、権限モデル、Mermaidによるステータス遷移シーケンス図)。各エンドポイントの対応画面IDを参照している。
- `docs/test_specification.md` — テストケース(`TC-{領域}-{連番}`)と、上記3ドキュメントの該当箇所への対応を示すトレーサビリティ表。

4ドキュメントすべてに共通する重要な設計判断(変更する場合は4ファイル同時に更新すること):

- 日報(`DAILY_REPORT`)は作成時点の部署・上長をスナップショットとして保持する(`departmentSnapshot` / `managerIdSnapshot`)。これにより、後から部署異動が発生しても過去日報の閲覧・承認権限は変化しない。権限判定は現在の `SALES_PERSON.managerId` ではなく、このスナップショットを用いる。
- ステータス遷移: `draft → submitted → approved`(終端)、または `submitted → rejected`。`rejected` は `draft` と同様その場で編集可能で、再提出すると `submitted` に戻る。差戻し理由コメントは**任意**(未入力可、100文字以内)で、入力した場合のみコメントスレッドに自動投稿される(`isRejectionComment: true`)。
- 訪問記録(`VISIT_RECORD`)は `visitedAt`・`durationMinutes`・`resultStatus`(固定5区分: 商談中/受注/失注/再訪問予定/情報提供のみ)を持つ。
- 未提出リマインドはユーザー操作を伴わないサーバー側バッチ(RESTエンドポイントとしては非公開)で、`NOTIFICATION_LOG` に送信結果を記録する。
- 休職・長期休暇(`ABSENCE`)はリマインド通知の対象除外判定にのみ使う(日報の作成・閲覧・承認や集計には影響しない)。`DAILY_REPORT` とは異なりスナップショットを持たず、操作権限は常に**現在の** `SALES_PERSON.managerId` に従う。したがって部署異動が発生すると、既存レコードの管理権限も自動的に新しい上長へ移る。
- 休職・長期休暇の登録・編集・削除は、管理者(全営業担当者が対象)に加えて上長(自分の部下のみが対象)も行える。

各ドキュメント末尾の「今後の検討事項」セクションは未解決の論点を管理している。設計上の疑問がある場合は、確定事項と決めつける前にまずそこを確認すること。

## 開発コンテナ

`.devcontainer/` はNode.jsとClaude Code CLIを含むUbuntuベースの開発コンテナを定義している。`post-create.sh` はユーザースコープで3つのMCPサーバーを登録する: `context7`(ライブラリドキュメント)、`playwright`(ブラウザ自動化)、`serena`(GitHub上のソースを`uvx`経由で取得、IDEアシスタントコンテキスト)。これらはコンテナのセットアップに関する事項であり、アプリケーション自体の一部ではない。
