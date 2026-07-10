# 営業日報システム テスト仕様書

`docs/requirements.md`(要件定義)、`docs/screen_definitions.md`(画面定義)、`docs/api_design.md`(API設計)に基づくテスト仕様。

## 1. 目的・適用範囲

本書は、営業日報システムの機能要件が正しく実装されていることを検証するためのテストケースを定義する。対象は主に結合テスト(API単位)および画面を通じたシナリオテストとし、正常系・異常系・境界値の観点を含む。

## 2. テストレベル・方針

| レベル | 内容 | 主な確認方法 |
| --- | --- | --- |
| 単体テスト | 各APIエンドポイントのロジック・バリデーション単位での検証 | 自動テスト(想定) |
| 結合テスト | API設計書のエンドポイントを実際に呼び出し、リクエスト/レスポンス・権限・状態遷移を検証 | 本書 5章のテストケース |
| シナリオ(E2E)テスト | 画面定義書の画面遷移に沿って、日報作成〜提出〜承認〜コメントの一連の流れを検証 | 本書 6章のシナリオテスト |
| 非機能テスト | 性能・セキュリティ・可用性等の観点を簡易的に確認 | 本書 7章 |

- テストケースIDの命名規則: `TC-{機能略称}-{連番}`
- 期待結果には、該当するAPI設計書のHTTPステータスコード・`error.code`を明記する。

## 3. テスト環境

- テスト用データベースに、以下の初期データを投入した状態を前提とする。
  - 営業担当者: 上長(MANAGER)2名以上(うち1名は過去に部署異動で上長が交代した部下を持つ)、部下(SALES)2名以上(うち1名は他の上長の部下とする)、管理者(ADMIN)1名
  - 顧客: 有効な顧客2件以上
  - 日報: 下書き/提出済み/承認済み/差戻しの各ステータスのサンプルを1件以上。うち1件は異動前の上長のもとで作成・承認された過去日報とする
  - 通知履歴: `NOTIFICATION_LOG` は初期状態で0件
  - 休職・休暇: `ABSENCE` は初期状態で0件(必要なテストケースの前提条件内で個別に投入する)

## 4. トレーサビリティ(要件・画面・APIとの対応)

| 機能領域 | 要件定義書 | 画面定義書 | API設計書 | テストケース |
| --- | --- | --- | --- | --- |
| 認証・認可 | 3章 | SC-01, SC-02 | 4.1節 | 5.1節 |
| 日報作成・編集・訪問記録・Problem/Plan | 4.1〜4.3節 | SC-04 | 4.4節(POST/PUT/DELETE) | 5.2節 |
| 承認・差戻しワークフロー | 4.5節 | SC-04, SC-05 | 4.4節(submit/approve/reject) | 5.3節 |
| コメント機能 | 4.4節 | SC-05 | 4.5節 | 5.4節 |
| 顧客マスタ管理 | 4.6節 | SC-07, SC-08 | 4.3節 | 5.5節 |
| 営業マスタ管理 | 4.7節 | SC-09, SC-10 | 4.2節 | 5.6節 |
| 日報一覧・検索 | 4.8節 | SC-03, SC-06 | 4.4節(GET一覧) | 5.7節 |
| 組織変更(部署異動)時のデータ整合性 | 4.10節 | SC-05, SC-06 | 4.4節(managerIdSnapshot) | 5.8節 |
| 未提出リマインド通知 | 4.9節 | SC-02 | 4.6節(バッチ処理) | 5.9節 |
| 休職・長期休暇管理 | 4.11節 | SC-11, SC-12 | 4.7節 | 5.10節 |

## 5. 機能テストケース

### 5.1 認証・認可

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-AUTH-01 | 正常系 | 有効なアカウントが存在する | 正しいメールアドレス・パスワードで `POST /auth/login` | `200 OK`。`accessToken`が返却され、SC-02ホーム画面へ遷移できる |
| TC-AUTH-02 | 異常系 | 同上 | 誤ったパスワードで `POST /auth/login` | `401 UNAUTHORIZED`。SC-01にエラーメッセージが表示される |
| TC-AUTH-03 | 異常系 | - | 未登録のメールアドレスで `POST /auth/login` | `401 UNAUTHORIZED` |
| TC-AUTH-04 | 異常系 | - | `Authorization`ヘッダー無しで `GET /auth/me` を呼び出す | `401 UNAUTHORIZED` |
| TC-AUTH-05 | 正常系 | ログイン済み | `POST /auth/logout` 後、同じトークンで `GET /auth/me` を呼び出す | ログアウト自体は `204 No Content`。以降のアクセスは `401 UNAUTHORIZED` |

### 5.2 日報作成・編集・訪問記録・Problem/Plan

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-REPORT-01 | 正常系 | ログイン済みSALES、当日分の日報未作成 | 訪問記録1件・Problem・Planを入力し `POST /daily-reports` | `201 Created`。`status: "draft"` で日報が作成される |
| TC-REPORT-02 | 正常系 | 同上 | 訪問記録3件(異なる顧客)を入力し作成 | `201 Created`。3件すべてが `sortOrder` 順に保存される |
| TC-REPORT-03 | 異常系 | 同上 | `visitRecords` を空配列にして `POST /daily-reports` | `400 VALIDATION_ERROR`。「訪問記録は1件以上必要」旨のメッセージ |
| TC-REPORT-04 | 異常系 | 当日分の日報(任意ステータス)が既に存在する | 同一 `reportDate` で再度 `POST /daily-reports` | `409 CONFLICT` |
| TC-REPORT-05 | 正常系 | 下書き状態の日報が存在する | 訪問記録を1件追加・1件削除して `PUT /daily-reports/{id}` | `200 OK`。変更後の内容が反映される |
| TC-REPORT-06 | 異常系 | 提出済み(submitted)の日報が存在する | その日報IDに対し `PUT /daily-reports/{id}` | `409 CONFLICT` |
| TC-REPORT-07 | 異常系 | 他ユーザーの下書き日報が存在する | 自分以外の日報IDに対し `PUT /daily-reports/{id}` | `403 FORBIDDEN` |
| TC-REPORT-08 | 正常系 | 下書き状態の日報が存在する | `DELETE /daily-reports/{id}` | `204 No Content`。SC-03の一覧から消える |
| TC-REPORT-09 | 異常系 | 提出済み・承認済みの日報が存在する | それぞれのIDに対し `DELETE /daily-reports/{id}` | いずれも `409 CONFLICT` |
| TC-REPORT-10 | 正常系 | ログイン済みSALES | 訪問記録に `visitedAt`・`durationMinutes`・`resultStatus`(5区分のいずれか)を指定して作成 | `201 Created`。指定した値がそのまま保存・返却される |
| TC-REPORT-11 | 異常系 | 同上 | `resultStatus` に許容値以外の文字列(例: `"検討中"`)を指定して作成 | `400 VALIDATION_ERROR` |
| TC-REPORT-12 | 異常系 | 同上 | 訪問記録の `resultStatus` を未指定で作成 | `400 VALIDATION_ERROR` |
| TC-REPORT-13 | 正常系 | 差戻し(rejected)状態の日報が存在する | 内容を修正して `PUT /daily-reports/{id}` | `200 OK`。`status` は `rejected` のまま、内容が更新される |

### 5.3 承認・差戻しワークフロー

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-SUBMIT-01 | 正常系 | 下書き状態の日報が存在する | `POST /daily-reports/{id}/submit` | `200 OK`。`status: "submitted"`、`submittedAt`が設定される |
| TC-SUBMIT-02 | 異常系 | 既に提出済みの日報が存在する | 同じIDに対し再度 `submit` を実行 | `409 CONFLICT` |
| TC-SUBMIT-03 | 正常系 | 差戻し(rejected)状態の日報が存在する | 修正後 `POST /daily-reports/{id}/submit` | `200 OK`。`status: "submitted"` に戻り、`submittedAt` が更新される |
| TC-APPROVE-01 | 正常系 | 提出済みの部下日報が存在し、実行者がその上長 | `POST /daily-reports/{id}/approve` | `200 OK`。`status: "approved"`、`approvedAt`が設定される |
| TC-APPROVE-02 | 異常系 | 提出済みの日報が存在する | 日報作成者本人(上長でない)が `approve` を実行 | `403 FORBIDDEN` |
| TC-APPROVE-03 | 異常系 | 下書き状態の日報が存在する | 上長が `approve` を実行 | `409 CONFLICT` |
| TC-APPROVE-04 | 異常系 | 提出済みの日報が存在するが、実行者はその担当者の上長ではない(別チームの上長) | `approve` を実行 | `403 FORBIDDEN` |
| TC-APPROVE-05 | 正常系 | 承認済みの日報が存在する | 承認者・作成者の両方で `GET /daily-reports/{id}` を実行 | `200 OK`。`status: "approved"` が参照でき、編集操作(PUT)は不可であることを確認 |
| TC-REJECT-01 | 正常系 | 提出済みの部下日報が存在し、実行者がその上長 | 100文字以内の `comment` を指定して `POST /daily-reports/{id}/reject` | `200 OK`。`status: "rejected"`、`rejectedAt`が設定される |
| TC-REJECT-02 | 正常系 | 同上 | `comment` を指定せず(省略)`reject` を実行 | `200 OK`。`status: "rejected"` になる。理由コメントは自動投稿されない |
| TC-REJECT-02B | 異常系 | 同上 | `comment` に101文字以上の文字列を指定して `reject` を実行 | `400 VALIDATION_ERROR` |
| TC-REJECT-03 | 異常系 | 下書き状態の日報が存在する | 上長が `reject` を実行 | `409 CONFLICT` |
| TC-REJECT-04 | 異常系 | 提出済みの日報が存在する | 日報作成者本人(上長でない)が `reject` を実行 | `403 FORBIDDEN` |
| TC-REJECT-05 | 正常系 | TC-REJECT-01の直後 | `GET /daily-reports/{id}/comments` を実行 | `200 OK`。`comment` で指定した内容が `isRejectionComment: true` として先頭に含まれる |
| TC-REJECT-05B | 正常系 | TC-REJECT-02(comment省略)の直後 | `GET /daily-reports/{id}/comments` を実行 | `200 OK`。差戻しに起因するコメントは1件も追加されていない |
| TC-REJECT-06 | 正常系 | 差戻し済みの日報が存在する | 本人がSC-04で内容を修正し再提出(TC-REPORT-13→TC-SUBMIT-03の流れ) | 最終的に `status: "submitted"` となり、修正内容が反映されている |

### 5.4 コメント機能

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-COMMENT-01 | 正常系 | 自分の日報が存在する | `commentText` を指定して `POST /daily-reports/{id}/comments` | `201 Created` |
| TC-COMMENT-02 | 正常系 | 部下の日報が存在する | 上長が同エンドポイントでコメント投稿 | `201 Created` |
| TC-COMMENT-03 | 正常系 | 同一日報に本人・上長がそれぞれコメント済み | `GET /daily-reports/{id}/comments` | `200 OK`。投稿日時の昇順(スレッド順)で全件返却される |
| TC-COMMENT-04 | 異常系 | 自分の日報が存在する | `commentText` を空文字にして投稿 | `400 VALIDATION_ERROR` |
| TC-COMMENT-05 | 異常系 | 自分にも部下にも関係のない日報が存在する | 第三者の営業担当者がコメント投稿 | `403 FORBIDDEN` |

### 5.5 顧客マスタ管理

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-CUST-01 | 正常系 | ADMINでログイン | 必須項目を入力し `POST /customers` | `201 Created` |
| TC-CUST-02 | 異常系 | 同上 | `name` を未入力で `POST /customers` | `400 VALIDATION_ERROR` |
| TC-CUST-03 | 正常系 | 顧客が存在する | 住所・電話番号を変更し `PUT /customers/{id}` | `200 OK`。変更内容が反映される |
| TC-CUST-04 | 正常系 | 有効な顧客が存在する | `DELETE /customers/{id}` | `204 No Content`。`isActive=false`となり、デフォルト検索(`GET /customers`)で表示されない |
| TC-CUST-05 | 異常系 | SALESでログイン | `POST /customers` を実行 | `403 FORBIDDEN` |
| TC-CUST-06 | 正常系 | SALESでログイン | `GET /customers` を実行 | `200 OK`(閲覧のみ許可) |

### 5.6 営業マスタ管理

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-SALES-01 | 正常系 | ADMINでログイン、上長となる営業担当者が存在する | `managerId` を指定して `POST /sales-persons` | `201 Created` |
| TC-SALES-02 | 異常系 | 既存の `employeeCode` が存在する | 同じ `employeeCode` で `POST /sales-persons` | `409 CONFLICT` |
| TC-SALES-03 | 異常系 | 既存の `email` が存在する | 同じ `email` で `POST /sales-persons` | `409 CONFLICT` |
| TC-SALES-04 | 異常系 | 対象の営業担当者が存在する | `managerId` に自分自身のIDを指定して `PUT /sales-persons/{id}` | `400 VALIDATION_ERROR` |
| TC-SALES-05 | 正常系 | 部下を持たない営業担当者が存在する | `DELETE /sales-persons/{id}` | `204 No Content` |
| TC-SALES-06 | 異常系 | SALESでログイン | `POST /sales-persons` を実行 | `403 FORBIDDEN` |

### 5.7 日報一覧・検索

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-LIST-01 | 正常系 | 自分の日報が複数ステータスで存在する | `status=submitted` を指定して `GET /daily-reports` | `200 OK`。該当ステータスの日報のみ返る |
| TC-LIST-02 | 正常系 | 部下の日報が存在する | 上長が `salesPersonId={部下のID}` を指定して `GET /daily-reports` | `200 OK`。指定した部下の日報が返る |
| TC-LIST-03 | 異常系 | 自分の部下ではない営業担当者が存在する | SALESが他者の `salesPersonId` を指定して `GET /daily-reports` | `403 FORBIDDEN` |
| TC-LIST-04 | 正常系 | 日報が25件存在する | `page=2&pageSize=20` を指定して `GET /daily-reports` | `200 OK`。5件返却され、`meta.totalCount=25` |
| TC-LIST-05 | 正常系 | 条件に合致するデータが存在しない期間を指定 | `dateFrom`/`dateTo` を指定して `GET /daily-reports` | `200 OK`。`items: []`、`meta.totalCount: 0` |

### 5.8 組織変更(部署異動)時のアクセス制御

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-ORG-01 | 正常系 | 営業担当者Aが上長B配下で日報を作成・承認済み。その後Aの上長がCに変更された | `PUT /sales-persons/{Aのid}` で `managerId` をCに更新した後、既存の承認済み日報を `GET /daily-reports/{id}` で取得 | `200 OK`。`departmentSnapshot`/`managerIdSnapshot` は異動前(Bのまま)で変化しない |
| TC-ORG-02 | 正常系 | TC-ORG-01の状態 | 旧上長Bが当該日報に対し `GET /daily-reports/{id}` を実行 | `200 OK`(異動後も引き続き閲覧可能) |
| TC-ORG-03 | 異常系 | TC-ORG-01の状態 | 新上長CがAの異動前日報に対し `GET /daily-reports/{id}` を実行 | `403 FORBIDDEN`(異動前の日報は対象外) |
| TC-ORG-04 | 正常系 | TC-ORG-01の状態でAが異動後に新規日報を作成 | 新上長Cがその新規日報に対し `GET /daily-reports/{id}` および `approve` を実行 | `200 OK`。新上長Cが閲覧・承認できる |

### 5.9 未提出リマインド通知

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-NOTIFY-01 | 正常系 | 平日、実行時刻時点で当日分の日報が未作成の営業担当者が存在する | リマインドバッチを実行する | 該当営業担当者にリマインドメールが送信され、`NOTIFICATION_LOG` に `status: "sent"` で1件記録される |
| TC-NOTIFY-02 | 正常系 | 当日分の日報が `submitted` または `approved` の営業担当者が存在する | リマインドバッチを実行する | 当該営業担当者には送信されない(`NOTIFICATION_LOG` に記録されない) |
| TC-NOTIFY-03 | 正常系 | 当日分の日報が `draft` または `rejected` の営業担当者が存在する | リマインドバッチを実行する | 対象としてメールが送信される |
| TC-NOTIFY-04 | 正常系 | 土曜日または日曜日 | リマインドバッチの実行タイミングを迎える | バッチは実行されない(通知が送信されない) |
| TC-NOTIFY-05 | 正常系 | 同一営業担当者・同一対象日に対し、バッチが誤って2回実行された | 2回目のバッチ実行 | `NOTIFICATION_LOG` に重複して記録されず、2通目のメールも送信されない(冪等性の確認) |
| TC-NOTIFY-06 | 正常系 | 当日を含む `ABSENCE` 期間が登録されている営業担当者(かつ当日分の日報が未提出) | リマインドバッチを実行する | 当該営業担当者には送信されない(`NOTIFICATION_LOG` に記録されない) |
| TC-NOTIFY-07 | 正常系 | 当日を含まない(過去または未来の) `ABSENCE` 期間が登録されている営業担当者(かつ当日分の日報が未提出) | リマインドバッチを実行する | 通常どおり対象としてメールが送信される |

### 5.10 休職・長期休暇管理

| ID | 種別 | 前提条件 | 手順 | 期待結果 |
| --- | --- | --- | --- | --- |
| TC-ABSENCE-01 | 正常系 | ADMINでログイン、対象営業担当者が存在する | `salesPersonId`・`startDate`・`endDate` を指定して `POST /absences` | `201 Created` |
| TC-ABSENCE-02 | 異常系 | 同上 | `endDate` を `startDate` より前の日付にして `POST /absences` | `400 VALIDATION_ERROR` |
| TC-ABSENCE-03 | 異常系 | 同上 | 存在しない `salesPersonId` を指定して `POST /absences` | `404 NOT_FOUND` |
| TC-ABSENCE-04 | 正常系 | 休職・休暇期間が登録済み | `endDate` を変更して `PUT /absences/{id}` | `200 OK`。変更内容が反映される |
| TC-ABSENCE-05 | 正常系 | 休職・休暇期間が登録済み | `DELETE /absences/{id}` | `204 No Content`。SC-11の一覧から消える |
| TC-ABSENCE-06 | 正常系 | 特定日を含む休職・休暇期間が登録済み | `activeOn` にその日付を指定して `GET /absences` | `200 OK`。該当期間のみ返る |
| TC-ABSENCE-07 | 異常系 | SALESでログイン | `GET /absences` を実行 | `403 FORBIDDEN` |
| TC-ABSENCE-08 | 正常系 | MANAGERでログイン、自分の部下が存在する | 自分の部下の `salesPersonId` を指定して `POST /absences` | `201 Created` |
| TC-ABSENCE-09 | 異常系 | MANAGERでログイン、自分の部下ではない営業担当者が存在する | その営業担当者の `salesPersonId` を指定して `POST /absences` | `403 FORBIDDEN` |
| TC-ABSENCE-10 | 異常系 | 他の上長の部下について登録された休職・休暇レコードが存在する | MANAGERがそのレコードに対し `PUT /absences/{id}` または `DELETE /absences/{id}` を実行 | いずれも `403 FORBIDDEN` |
| TC-ABSENCE-11 | 正常系 | 自分の部下について登録された休職・休暇レコードが存在する | MANAGERが `salesPersonId` を省略して `GET /absences` を実行 | `200 OK`。自分の部下分のみが返る(他の上長の部下は含まれない) |
| TC-ABSENCE-12 | 正常系 | 営業担当者Aが上長B配下のときに休職・休暇レコードを登録済み。その後Aの上長がCに変更された | 新上長Cがそのレコードに対し `PUT /absences/{id}` を実行 | `200 OK`(異動後は新上長が操作できる) |
| TC-ABSENCE-13 | 異常系 | TC-ABSENCE-12の状態 | 旧上長Bがそのレコードに対し `PUT /absences/{id}` または `DELETE /absences/{id}` を実行 | いずれも `403 FORBIDDEN`(異動後は旧上長の権限が失われる) |

## 6. シナリオ(E2E)テスト

画面遷移(`docs/screen_definitions.md` 2章)に沿った一連の操作を通しで確認する。

| ID | シナリオ | 手順概要 | 期待結果 |
| --- | --- | --- | --- |
| TC-E2E-01 | 日報作成〜提出〜承認〜コメントの一連の流れ | ①SALESでログイン→SC-04で日報作成(訪問記録2件、Problem/Plan入力)→下書き保存 ②SC-03から再度開き提出 ③上長でログインしSC-06から該当日報をSC-05で開く ④コメント投稿 ⑤承認 ⑥SALESで再ログインしコメント・承認済みステータスを確認 | 各ステップでUI表示・APIレスポンスとも設計書通りに遷移し、最終的に日報が `approved` かつコメントが双方に表示される |
| TC-E2E-02 | 顧客・営業マスタ登録後の日報作成 | ①ADMINでログインしSC-08で新規顧客登録 ②SC-10で新規営業担当者登録(上長指定) ③新規登録した営業担当者でログインしSC-04で日報作成、新規顧客を訪問記録に選択 | 新規登録したマスタデータが日報作成画面の選択肢に反映され、正常に日報が作成できる |
| TC-E2E-03 | 権限外操作の抑止 | SALESユーザーでSC-07/SC-09(顧客・営業マスタ)へ直接URLアクセスを試みる、および他部署の部下日報をURL直打ちで開こうとする | 画面上はメニュー非表示、直接アクセス時もAPIが `403 FORBIDDEN` を返しエラー表示となる |
| TC-E2E-04 | 差戻し〜再提出〜承認の一連の流れ | ①SALESでログインしSC-04で日報作成・提出 ②上長でログインしSC-05を開き、理由コメントを入力して「差戻し」 ③SALESで再ログインし、SC-02のアラート・SC-03のステータス(差戻し)を確認 ④SC-04で内容を修正し再提出 ⑤上長がSC-05で差戻し理由と修正内容を確認し「承認」 | 各ステップでステータスが `submitted→rejected→submitted→approved` と正しく遷移し、コメントスレッドに差戻し理由が残っている |

## 7. 非機能テスト観点(簡易)

| 観点 | 確認内容 |
| --- | --- |
| 性能 | `GET /daily-reports`・`GET /sales-persons`・`GET /customers` の一覧系APIについて、代表データ量(数百〜数千件)での応答時間を確認する。 |
| セキュリティ | 認可漏れ(自分の部下以外の日報が閲覧できないか)、入力値のサニタイズ(コメント・訪問内容へのXSSペイロード投入)、SQLインジェクション耐性を確認する。 |
| 可用性 | ログアウト・トークン失効後の再ログイン導線、サーバーエラー時( `500 INTERNAL_ERROR` )のエラーメッセージ表示を確認する。 |
| データ整合性 | 論理削除した顧客・営業担当者が、過去の承認済み日報の表示(訪問記録・担当者名)に影響しないことを確認する。 |

## 8. 今後の検討事項

- 自動テスト(単体・結合)のカバレッジ目標、CI組み込み方針
- 負荷テストの具体的な目標値(同時接続数、レスポンスタイムSLA)
- モバイル端末・各種ブラウザでの表示崩れ確認範囲
- リマインドバッチのテスト実行方法(時刻を進める/バッチを手動トリガーする等のテスト環境整備)
- 休職・休暇期間が重複登録された場合の挙動確定後のテストケース追加
