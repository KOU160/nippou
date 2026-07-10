# 営業日報システム API設計書

`docs/requirements.md`(要件定義)、`docs/screen_definitions.md`(画面定義)に基づくREST API設計。

## 1. 概要

- スタイル: REST API
- データ形式: JSON (`Content-Type: application/json`)
- 文字コード: UTF-8
- ベースURL: `https://{host}/api/v1`

## 2. 共通仕様

### 2.1 認証

- Bearer トークン方式(JWT想定)。`POST /auth/login` で取得したトークンを以降のリクエストの `Authorization` ヘッダーに付与する。

```
Authorization: Bearer {access_token}
```

- 未認証・トークン切れの場合は `401 Unauthorized` を返す。

### 2.2 権限モデル

| ロール | 説明 |
| --- | --- |
| 営業担当者(SALES) | 自分の日報の作成・編集・提出、自分の日報へのコメント閲覧・投稿。 |
| 上長(MANAGER) | 部下(`managerId` が自分の営業担当者)の日報閲覧・コメント・承認。自分の部下の休職・休暇の登録/編集/削除。SALES権限も併せ持つ。 |
| 管理者(ADMIN) | 顧客マスタ・営業マスタの登録/編集/無効化。休職休暇マスタは全営業担当者分を登録/編集/削除。 |

各エンドポイントの「必要権限」欄で、誰がアクセス可能かを示す。権限がないリソースへのアクセスは `403 Forbidden` を返す。

### 2.3 日時・日付形式

- 日時: ISO 8601 (`2026-07-10T09:30:00+09:00`)
- 日付のみ: `YYYY-MM-DD`

### 2.4 一覧系のページネーション

クエリパラメータ:

| パラメータ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `page` | int | 1 | ページ番号(1始まり) |
| `pageSize` | int | 20 | 1ページの件数(最大100) |

レスポンス共通形式(一覧系):

```json
{
  "items": [ /* ... */ ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalCount": 42
  }
}
```

### 2.5 共通エラーレスポンス

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容に誤りがあります。",
    "details": [
      { "field": "visitRecords", "message": "訪問記録は1件以上必要です。" }
    ]
  }
}
```

| HTTPステータス | code 例 | 説明 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | 入力値不正 |
| 401 | `UNAUTHORIZED` | 未認証 |
| 403 | `FORBIDDEN` | 権限不足 |
| 404 | `NOT_FOUND` | 対象リソースが存在しない |
| 409 | `CONFLICT` | 状態不整合(例: 承認済み日報の編集、同一日付の日報重複) |
| 500 | `INTERNAL_ERROR` | サーバー内部エラー |

## 3. エンドポイント一覧

| メソッド | パス | 概要 | 対応画面 |
| --- | --- | --- | --- |
| POST | /auth/login | ログイン | SC-01 |
| POST | /auth/logout | ログアウト | - |
| GET | /auth/me | ログインユーザー情報取得 | SC-02 |
| GET | /sales-persons | 営業担当者一覧取得 | SC-09 |
| GET | /sales-persons/{id} | 営業担当者詳細取得 | SC-10 |
| POST | /sales-persons | 営業担当者新規登録 | SC-10 |
| PUT | /sales-persons/{id} | 営業担当者更新 | SC-10 |
| DELETE | /sales-persons/{id} | 営業担当者無効化(論理削除) | SC-09 |
| GET | /customers | 顧客一覧取得 | SC-07 |
| GET | /customers/{id} | 顧客詳細取得 | SC-08 |
| POST | /customers | 顧客新規登録 | SC-08 |
| PUT | /customers/{id} | 顧客更新 | SC-08 |
| DELETE | /customers/{id} | 顧客無効化(論理削除) | SC-07 |
| GET | /daily-reports | 日報一覧・検索(自分/部下) | SC-03, SC-06 |
| GET | /daily-reports/{id} | 日報詳細取得(訪問記録含む) | SC-04, SC-05 |
| POST | /daily-reports | 日報新規作成(下書き) | SC-04 |
| PUT | /daily-reports/{id} | 日報更新(下書き・差戻しのみ) | SC-04 |
| DELETE | /daily-reports/{id} | 日報削除(下書きのみ) | SC-04 |
| POST | /daily-reports/{id}/submit | 日報提出(下書き・差戻しから) | SC-04 |
| POST | /daily-reports/{id}/approve | 日報承認 | SC-05 |
| POST | /daily-reports/{id}/reject | 日報差戻し | SC-05 |
| GET | /daily-reports/{id}/comments | コメント一覧取得 | SC-05 |
| POST | /daily-reports/{id}/comments | コメント投稿 | SC-05 |
| GET | /absences | 休職・休暇一覧取得 | SC-11 |
| GET | /absences/{id} | 休職・休暇詳細取得 | SC-12 |
| POST | /absences | 休職・休暇新規登録 | SC-12 |
| PUT | /absences/{id} | 休職・休暇更新 | SC-12 |
| DELETE | /absences/{id} | 休職・休暇削除 | SC-11 |

## 4. API詳細

### 4.1 認証

#### POST /auth/login

- 概要: メールアドレス・パスワードで認証し、アクセストークンを発行する。
- 必要権限: なし

リクエスト:

```json
{
  "email": "taro.sato@example.com",
  "password": "********"
}
```

レスポンス `200 OK`:

```json
{
  "accessToken": "eyJhbGciOi...",
  "expiresIn": 3600,
  "user": {
    "id": 1,
    "name": "佐藤太郎",
    "role": "MANAGER"
  }
}
```

エラー: `401 UNAUTHORIZED`(メール/パスワード不一致)

#### POST /auth/logout

- 概要: アクセストークンを失効させる。
- 必要権限: ログイン済み全ユーザー
- レスポンス: `204 No Content`

#### GET /auth/me

- 概要: ログイン中のユーザー情報(ロール含む)を取得する。
- 必要権限: ログイン済み全ユーザー

レスポンス `200 OK`:

```json
{
  "id": 1,
  "employeeCode": "E0001",
  "name": "佐藤太郎",
  "department": "営業一部",
  "position": "課長",
  "email": "taro.sato@example.com",
  "managerId": null,
  "role": "MANAGER"
}
```

### 4.2 営業マスタ

#### GET /sales-persons

- 概要: 営業担当者を検索・一覧取得する。
- 必要権限: ADMIN

クエリパラメータ:

| パラメータ | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `name` | string | 任意 | 氏名の部分一致 |
| `department` | string | 任意 | 部署の完全一致 |
| `isActive` | boolean | 任意 | 有効/無効フィルタ(未指定時は有効のみ) |
| `page`, `pageSize` | int | 任意 | 2.4節参照 |

レスポンス `200 OK`:

```json
{
  "items": [
    {
      "id": 2,
      "employeeCode": "E0002",
      "name": "鈴木花子",
      "department": "営業一部",
      "position": "主任",
      "email": "hanako.suzuki@example.com",
      "managerId": 1,
      "managerName": "佐藤太郎",
      "isActive": true
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "totalCount": 1 }
}
```

#### GET /sales-persons/{id}

- 概要: 営業担当者の詳細を取得する。
- 必要権限: ADMIN
- レスポンス `200 OK`: 上記一覧要素と同一項目 + `createdAt`, `updatedAt`
- エラー: `404 NOT_FOUND`

#### POST /sales-persons

- 概要: 営業担当者を新規登録する。
- 必要権限: ADMIN

リクエスト:

```json
{
  "employeeCode": "E0003",
  "name": "田中一郎",
  "department": "営業二部",
  "position": "担当",
  "email": "ichiro.tanaka@example.com",
  "managerId": 1
}
```

- レスポンス: `201 Created`(登録後の詳細を返す)
- バリデーション: `employeeCode`/`email` は一意、`managerId` は自身のIDと同一不可(循環参照防止)
- エラー: `400 VALIDATION_ERROR`, `409 CONFLICT`(employeeCode/email重複)

#### PUT /sales-persons/{id}

- 概要: 営業担当者情報を更新する。
- 必要権限: ADMIN
- リクエスト: POSTと同様の項目(部分更新ではなく全項目指定)
- レスポンス: `200 OK`
- エラー: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 CONFLICT`

#### DELETE /sales-persons/{id}

- 概要: 営業担当者を無効化する(論理削除、`isActive=false`)。
- 必要権限: ADMIN
- レスポンス: `204 No Content`
- エラー: `404 NOT_FOUND`, `409 CONFLICT`(自身を上長に持つ有効な部下が存在する場合など、運用ルールに応じて拒否)

### 4.3 顧客マスタ

#### GET /customers

- 概要: 顧客を検索・一覧取得する。
- 必要権限: 営業担当者含む全ログインユーザー(参照は全員可、登録/編集はADMIN)

クエリパラメータ:

| パラメータ | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `name` | string | 任意 | 顧客名の部分一致 |
| `industry` | string | 任意 | 業種の完全一致 |
| `isActive` | boolean | 任意 | 有効/無効フィルタ(未指定時は有効のみ) |
| `page`, `pageSize` | int | 任意 | 2.4節参照 |

レスポンス `200 OK`:

```json
{
  "items": [
    {
      "id": 10,
      "name": "株式会社サンプル",
      "industry": "製造業",
      "address": "東京都千代田区...",
      "phone": "03-1234-5678",
      "contactPerson": "山田様",
      "isActive": true
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "totalCount": 1 }
}
```

#### GET /customers/{id}

- 概要: 顧客詳細を取得する。
- 必要権限: 全ログインユーザー
- レスポンス `200 OK`: 上記要素 + `createdAt`, `updatedAt`
- エラー: `404 NOT_FOUND`

#### POST /customers

- 概要: 顧客を新規登録する。
- 必要権限: ADMIN

リクエスト:

```json
{
  "name": "株式会社サンプル",
  "industry": "製造業",
  "address": "東京都千代田区...",
  "phone": "03-1234-5678",
  "contactPerson": "山田様"
}
```

- レスポンス: `201 Created`
- バリデーション: `name` 必須
- エラー: `400 VALIDATION_ERROR`

#### PUT /customers/{id}

- 概要: 顧客情報を更新する。
- 必要権限: ADMIN
- レスポンス: `200 OK`
- エラー: `400 VALIDATION_ERROR`, `404 NOT_FOUND`

#### DELETE /customers/{id}

- 概要: 顧客を無効化する(論理削除)。
- 必要権限: ADMIN
- レスポンス: `204 No Content`
- エラー: `404 NOT_FOUND`

### 4.4 日報

#### GET /daily-reports

- 概要: 日報を検索・一覧取得する。営業担当者は自分の日報のみ、上長は自分の日報に加え部下の日報も `salesPersonId` 指定で取得できる。
- 必要権限: SALES(自分の分), MANAGER(部下指定時)

クエリパラメータ:

| パラメータ | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `salesPersonId` | int | 任意 | 未指定時はログインユーザー自身。MANAGERが部下のIDを指定した場合はその部下の日報を返す。SALESが他者を指定した場合は `403` |
| `dateFrom` | date | 任意 | 対象期間の開始日 |
| `dateTo` | date | 任意 | 対象期間の終了日 |
| `status` | string | 任意 | `draft` / `submitted` / `approved` / `rejected` |
| `page`, `pageSize` | int | 任意 | 2.4節参照 |

レスポンス `200 OK`:

```json
{
  "items": [
    {
      "id": 100,
      "salesPersonId": 2,
      "salesPersonName": "鈴木花子",
      "reportDate": "2026-07-10",
      "status": "submitted",
      "visitCount": 3,
      "submittedAt": "2026-07-10T18:05:00+09:00",
      "updatedAt": "2026-07-10T18:05:00+09:00"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "totalCount": 1 }
}
```

> 権限判定の注記: `salesPersonId` を指定した場合の可否判定は、指定先の日報群に紐づく `managerIdSnapshot`(各日報の作成時点の上長)に基づく。組織変更(部署異動)があっても、過去日報は当時の上長のみが参照でき、現在の `SALES_PERSON.managerId` には依存しない。

#### GET /daily-reports/{id}

- 概要: 日報詳細(訪問記録一覧、Problem、Plan含む)を取得する。
- 必要権限: 本人、または当該日報の `managerIdSnapshot` に該当する上長

レスポンス `200 OK`:

```json
{
  "id": 100,
  "salesPersonId": 2,
  "salesPersonName": "鈴木花子",
  "reportDate": "2026-07-10",
  "status": "submitted",
  "departmentSnapshot": "営業一部",
  "managerIdSnapshot": 1,
  "managerNameSnapshot": "佐藤太郎",
  "problem": "A社の見積回答待ちが長期化している。",
  "plan": "B社へ新製品提案の再訪問を行う。",
  "visitRecords": [
    {
      "id": 1001,
      "customerId": 10,
      "customerName": "株式会社サンプル",
      "visitContent": "新製品Xのデモを実施。次回提案書提出予定。",
      "visitedAt": "2026-07-10T10:00:00+09:00",
      "durationMinutes": 45,
      "resultStatus": "商談中",
      "sortOrder": 1
    },
    {
      "id": 1002,
      "customerId": 11,
      "customerName": "有限会社テスト",
      "visitContent": "定期フォロー訪問。特に課題なし。",
      "visitedAt": "2026-07-10T14:00:00+09:00",
      "durationMinutes": 20,
      "resultStatus": "情報提供のみ",
      "sortOrder": 2
    }
  ],
  "submittedAt": "2026-07-10T18:05:00+09:00",
  "approvedAt": null,
  "rejectedAt": null,
  "createdAt": "2026-07-10T09:00:00+09:00",
  "updatedAt": "2026-07-10T18:05:00+09:00"
}
```

- `resultStatus` の許容値: `商談中` / `受注` / `失注` / `再訪問予定` / `情報提供のみ`
- `departmentSnapshot` / `managerIdSnapshot` は日報作成時に `SALES_PERSON` の現在値からコピーされ、以後その日報については固定される(4.4節末尾の注記も参照)。
- エラー: `403 FORBIDDEN`(本人・`managerIdSnapshot`の上長以外)、`404 NOT_FOUND`

#### POST /daily-reports

- 概要: 日報を新規作成する(下書き状態で作成)。
- 必要権限: SALES(自分の分のみ作成可)

リクエスト:

```json
{
  "reportDate": "2026-07-10",
  "problem": "A社の見積回答待ちが長期化している。",
  "plan": "B社へ新製品提案の再訪問を行う。",
  "visitRecords": [
    {
      "customerId": 10,
      "visitContent": "新製品Xのデモを実施。",
      "visitedAt": "2026-07-10T10:00:00+09:00",
      "durationMinutes": 45,
      "resultStatus": "商談中",
      "sortOrder": 1
    },
    {
      "customerId": 11,
      "visitContent": "定期フォロー訪問。",
      "visitedAt": "2026-07-10T14:00:00+09:00",
      "durationMinutes": 20,
      "resultStatus": "情報提供のみ",
      "sortOrder": 2
    }
  ]
}
```

- レスポンス: `201 Created`(作成後の詳細を返す。`status` は `draft`)
- バリデーション: `visitRecords` は1件以上必須、各行の `customerId`/`resultStatus` 必須(`resultStatus` は5区分のいずれか)、同一 `salesPersonId` + `reportDate` の日報が既に存在する場合は `409 CONFLICT`
- サーバー側処理: `departmentSnapshot` / `managerIdSnapshot` は、作成者(ログインユーザー)の現在の `SALES_PERSON.department` / `managerId` から自動的にコピーされる(リクエストでは指定不可)。
- エラー: `400 VALIDATION_ERROR`, `409 CONFLICT`

#### PUT /daily-reports/{id}

- 概要: 下書き・差戻し状態の日報を更新する(訪問記録・Problem・Planを含め全体を置き換え)。
- 必要権限: 本人(SALES)、かつ `status` が `draft` または `rejected` のもののみ
- リクエスト: POSTと同様の項目
- レスポンス: `200 OK`
- 備考: `status` は更新後も変化しない(`draft`のまま、または`rejected`のまま)。再提出は別途 `submit` を呼び出す。
- エラー: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`(`status` が `draft`/`rejected` 以外の場合)

#### DELETE /daily-reports/{id}

- 概要: 下書き状態の日報を削除する。
- 必要権限: 本人(SALES)、かつ `status = draft` のもののみ
- レスポンス: `204 No Content`
- エラー: `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`

#### POST /daily-reports/{id}/submit

- 概要: 下書き・差戻し状態の日報を提出する(`status: draft|rejected → submitted`)。
- 必要権限: 本人(SALES)
- リクエスト: なし(空ボディ)
- レスポンス `200 OK`: 更新後の日報詳細(`submittedAt` 更新)
- エラー: `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`(`status` が `draft`/`rejected` 以外)

#### POST /daily-reports/{id}/approve

- 概要: 提出済みの日報を承認する(`status: submitted → approved`)。
- 必要権限: 当該日報の `managerIdSnapshot` に該当する上長(MANAGER)
- リクエスト: なし(空ボディ)
- レスポンス `200 OK`: 更新後の日報詳細(`approvedAt` 設定)
- エラー: `403 FORBIDDEN`(上長以外)、`404 NOT_FOUND`、`409 CONFLICT`(`status` が `submitted` 以外)

#### POST /daily-reports/{id}/reject

- 概要: 提出済みの日報を差戻す(`status: submitted → rejected`)。理由コメントが指定された場合のみコメントスレッドに自動投稿する。
- 必要権限: 当該日報の `managerIdSnapshot` に該当する上長(MANAGER)

リクエスト:

```json
{
  "comment": "A社の見積は再度金額を確認してから提出してください。"
}
```

- `comment` は任意項目(省略可)。指定する場合は100文字以内。
- バリデーション: `comment` を指定した場合のみ100文字以内かをチェック(必須チェックなし)
- レスポンス `200 OK`: 更新後の日報詳細(`rejectedAt` 設定)。`comment` を指定した場合のみ、その内容で `isRejectionComment: true` のコメントが作成される。省略時はコメントは作成されない。
- エラー: `400 VALIDATION_ERROR`(`comment`が100文字を超える場合)、`403 FORBIDDEN`(上長以外)、`404 NOT_FOUND`、`409 CONFLICT`(`status` が `submitted` 以外)

### 4.5 コメント

#### GET /daily-reports/{id}/comments

- 概要: 指定日報のコメントスレッドを投稿日時昇順で取得する。
- 必要権限: 本人、または当該営業担当者の上長

レスポンス `200 OK`:

```json
{
  "items": [
    {
      "id": 5000,
      "dailyReportId": 100,
      "commenterId": 1,
      "commenterName": "佐藤太郎",
      "commentText": "A社の見積は再度金額を確認してから提出してください。",
      "isRejectionComment": true,
      "createdAt": "2026-07-10T18:30:00+09:00"
    },
    {
      "id": 5001,
      "dailyReportId": 100,
      "commenterId": 1,
      "commenterName": "佐藤太郎",
      "commentText": "A社の件、私からも一度先方に確認してみます。",
      "isRejectionComment": false,
      "createdAt": "2026-07-10T19:00:00+09:00"
    }
  ]
}
```

- エラー: `403 FORBIDDEN`, `404 NOT_FOUND`

#### POST /daily-reports/{id}/comments

- 概要: 日報にコメントを投稿する。
- 必要権限: 本人、または当該営業担当者の上長

リクエスト:

```json
{
  "commentText": "承知しました。進捗があれば共有します。"
}
```

- レスポンス: `201 Created`(投稿されたコメントを返す。`isRejectionComment` は常に `false`)
- バリデーション: `commentText` は1文字以上必須
- エラー: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 NOT_FOUND`

### 4.6 バッチ処理(未提出リマインド通知)

ユーザー操作を伴わない、サーバー側の定期バッチ処理。REST APIとしては公開しない。

| 項目 | 内容 |
| --- | --- |
| 実行タイミング | 毎日固定時刻(例: 18:00)、平日(月〜金)のみ実行 |
| 対象抽出条件 | 当日の `reportDate` を持つ `DAILY_REPORT` の `status` が `submitted` または `approved` **ではない**(未作成、または `draft`/`rejected` のまま)有効な(`isActive=true`)営業担当者。ただし当日を含む `ABSENCE`(休職・休暇)期間が登録されている営業担当者は対象から除外する。 |
| 通知内容 | 「本日分の日報が未提出です」旨のメール(SC-04への導線リンクを含む) |
| 送信結果の記録 | `NOTIFICATION_LOG` に対象者・対象日付・送信日時・チャネル(`email`)・成否(`sent`/`failed`)を1件ずつ記録する |

- 冪等性: 同一 `salesPersonId` + `targetDate` に対して1日1回のみ送信する(バッチの重複実行時は `NOTIFICATION_LOG` の存在チェックでスキップ)。
- 通知チャネルはメールのみとし、システム内通知やチャット連携等の拡張は行わない。
- 管理者向けの送信履歴参照API(例: `GET /notifications`)は将来拡張の検討候補とし、本版では未実装。

### 4.7 休職・休暇マスタ

#### GET /absences

- 概要: 休職・休暇期間を検索・一覧取得する。
- 必要権限: ADMIN(全営業担当者が対象)、MANAGER(自分の部下のみが対象)

クエリパラメータ:

| パラメータ | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `salesPersonId` | int | 任意 | 対象営業担当者で絞り込み。MANAGERが自分の部下以外を指定した場合は `403` |
| `activeOn` | date | 任意 | 指定日時点で有効な期間(`startDate <= activeOn <= endDate`)のみ絞り込み |
| `page`, `pageSize` | int | 任意 | 2.4節参照 |

> MANAGERが `salesPersonId` を省略した場合は、自分の部下全員分の休職・休暇期間が返る(ADMINが省略した場合は全営業担当者分)。
>
> 権限判定の注記: `ABSENCE` の操作可否は、`DAILY_REPORT` の `managerIdSnapshot` とは異なり、常に **現在の** `SALES_PERSON.managerId` に基づく。部署異動があった場合、異動前に登録済みのレコードも含め、管理権限は自動的に新しい上長へ移り、異動前の上長はそれらのレコードを操作できなくなる(`403 FORBIDDEN`)。

レスポンス `200 OK`:

```json
{
  "items": [
    {
      "id": 1,
      "salesPersonId": 2,
      "salesPersonName": "鈴木花子",
      "startDate": "2026-08-01",
      "endDate": "2026-08-31",
      "reason": "私傷病休暇"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "totalCount": 1 }
}
```

#### GET /absences/{id}

- 概要: 休職・休暇期間の詳細を取得する。
- 必要権限: ADMIN、または対象者の上長(MANAGER)
- レスポンス `200 OK`: 上記要素 + `createdAt`, `updatedAt`
- エラー: `403 FORBIDDEN`(対象者が自分の部下ではないMANAGER)、`404 NOT_FOUND`

#### POST /absences

- 概要: 休職・休暇期間を新規登録する。
- 必要権限: ADMIN(任意の営業担当者)、MANAGER(自分の部下のみ)

リクエスト:

```json
{
  "salesPersonId": 2,
  "startDate": "2026-08-01",
  "endDate": "2026-08-31",
  "reason": "私傷病休暇"
}
```

- レスポンス: `201 Created`
- バリデーション: `salesPersonId`/`startDate`/`endDate` 必須、`endDate >= startDate`、`reason` は任意
- 権限チェック: MANAGERが指定した `salesPersonId` は自分の部下(`managerId` が自分)である必要がある
- エラー: `400 VALIDATION_ERROR`, `403 FORBIDDEN`(MANAGERが自分の部下以外を指定)、`404 NOT_FOUND`(`salesPersonId` が存在しない)

#### PUT /absences/{id}

- 概要: 休職・休暇期間を更新する。
- 必要権限: ADMIN、または対象者の上長(MANAGER)
- リクエスト: POSTと同様の項目
- レスポンス: `200 OK`
- エラー: `400 VALIDATION_ERROR`, `403 FORBIDDEN`(自分の部下以外が対象のMANAGER)、`404 NOT_FOUND`

#### DELETE /absences/{id}

- 概要: 休職・休暇期間を削除する(物理削除)。
- 必要権限: ADMIN、または対象者の上長(MANAGER)
- レスポンス: `204 No Content`
- エラー: `403 FORBIDDEN`(自分の部下以外が対象のMANAGER)、`404 NOT_FOUND`

## 5. 日報ステータス遷移とAPIの関係

```mermaid
sequenceDiagram
    actor S as 営業担当者
    actor M as 上長
    participant API as API

    S->>API: POST /daily-reports (下書き作成)
    API-->>S: 201 Created (status=draft)
    S->>API: PUT /daily-reports/{id} (下書き編集、複数回可)
    API-->>S: 200 OK
    S->>API: POST /daily-reports/{id}/submit
    API-->>S: 200 OK (status=submitted)

    M->>API: GET /daily-reports?salesPersonId={id}&status=submitted
    API-->>M: 200 OK (対象日報一覧)
    M->>API: POST /daily-reports/{id}/comments
    API-->>M: 201 Created

    alt 承認する場合
        M->>API: POST /daily-reports/{id}/approve
        API-->>M: 200 OK (status=approved)
    else 差戻す場合
        M->>API: POST /daily-reports/{id}/reject (comment任意)
        API-->>M: 200 OK (status=rejected, comment指定時のみ理由コメント自動投稿)
        S->>API: PUT /daily-reports/{id} (rejected状態のまま再編集)
        API-->>S: 200 OK
        S->>API: POST /daily-reports/{id}/submit
        API-->>S: 200 OK (status=submitted, 再度上長の確認待ちへ)
    end
```

日次バッチ(4.6節)は上記フローと非同期に、未提出の営業担当者へリマインドメールを送信する。

## 6. 今後の検討事項

- 顧客・営業マスタのCSV一括登録/エクスポートAPIの要否
- 日報一覧・部下日報一覧でのソート順(未承認優先など)の仕様
- コメントの既読管理(未読件数バッジ用)APIの要否
- レートリミット・監査ログ(誰がいつ何を更新したか)の方針
- リマインドバッチの失敗時リトライ方針、祝日カレンダーの参照元
- 管理者向け通知送信履歴API(`GET /notifications`)の実装要否
- `POST /absences` における同一営業担当者の期間重複チェックの要否・厳密度
