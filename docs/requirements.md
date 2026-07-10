# 営業日報システム 要件定義書

## 1. システム概要

営業担当者が日々の顧客訪問内容を報告し、上長がそれに対してコメント・承認を行う社内向け営業日報システム。

## 2. 用語定義

| 用語 | 説明 |
| --- | --- |
| 日報 | 営業担当者が1日単位で作成する報告書。複数の訪問記録、Problem、Planを含む。 |
| 訪問記録 | 日報に紐づく、顧客ごとの訪問内容(1日報につき複数行登録可能)。訪問日時・所要時間・成果ステータスを含む。 |
| Problem | 今の課題・相談事項(日報につき1つ)。 |
| Plan | 明日やること(日報につき1つ)。 |
| 上長 | 営業マスタ上で自分を上長として登録している部下を持つ営業担当者。 |
| 差戻し | 上長が提出済みの日報を却下し、営業担当者に再編集を求める操作。理由コメントは任意(100文字以内)。日報ステータスが rejected になる。 |
| 成果ステータス | 訪問記録ごとに設定する商談の進捗区分(商談中/受注/失注/再訪問予定/情報提供のみの固定5区分)。 |
| リマインド通知 | 当日分の日報が未提出の営業担当者へ、システムが定時にメールで送るリマインド。休職・長期休暇中の担当者は対象外。 |
| 休職・長期休暇 | 営業担当者が一定期間業務を離れることを管理するマスタ情報。リマインド通知の対象除外判定に用いる。 |

## 3. 利用者・ロール

- **営業担当者**: 日報の作成・編集・提出。自分の日報の閲覧。
- **上長**: 部下の日報閲覧、コメント投稿、承認/差戻し、自分の部下の休職・長期休暇登録(4.11参照)。上長自身も営業マスタ上のレコードであり、営業担当者としての日報も持ちうる。

## 4. 機能要件

### 4.1 日報作成・編集
- 営業担当者は日付ごとに1件の日報を作成する(同一担当者・同一日付は1件のみ)。
- ステータス: 下書き(draft) → 提出済み(submitted) → 承認済み(approved)、または 提出済み(submitted) → 差戻し(rejected)。
- draft・rejected の間は編集可能。差戻しされた日報は下書きと同様にその場で再編集し、再提出することで submitted に戻る(明示的な再オープン操作は不要)。approved は編集不可。

### 4.2 訪問記録機能
- 1日報につき、顧客と訪問内容の組を複数行追加可能。
- 各行は顧客マスタから顧客を選択し、訪問内容(自由記述)、訪問日時、所要時間(分)、成果ステータス(商談中/受注/失注/再訪問予定/情報提供のみ、の5区分)を入力する。

### 4.3 Problem/Plan機能
- 日報ごとに「今の課題や相談(Problem)」「明日やること(Plan)」をそれぞれ1つ記述する。

### 4.4 コメント機能
- 日報に対し、上長(または本人)が複数回コメントを投稿できる(スレッド形式)。
- コメント投稿者・投稿日時を記録する。

### 4.5 承認ワークフロー
- 営業担当者が日報を「提出」すると status が submitted になる。
- 上長が内容を確認し「承認」すると status が approved になる。承認済み日報は編集不可。
- 上長は提出済み日報を「差戻し」できる。差戻し理由コメントは任意入力(未入力可、100文字以内)とし、入力の有無にかかわらず status が rejected になる。理由コメントを入力した場合はコメントスレッドに自動投稿される。
- 差戻しされた日報は営業担当者が再編集し、再提出することで submitted に戻る(4.1参照)。

### 4.9 リマインド通知機能
- 毎日固定時刻(例: 18:00、平日のみ)に、当日分の日報が未提出(draft・rejectedを含む、未作成も含む)の営業担当者へメールでリマインド通知を送る。
- 対象日を含む休職・長期休暇期間が登録されている営業担当者は、リマインド通知の対象から除外する(4.11参照)。
- 送信結果(対象者・対象日付・送信日時・成否)を履歴として記録する。
- 通知チャネルはメールのみとする(システム内通知・チャット連携等の追加は行わない)。

### 4.10 組織変更(部署異動)時のデータ整合性
- 日報は作成時点の部署・上長関係をスナップショットとして保持する。
- 営業マスタの部署・上長を後から変更しても、過去に作成された日報上の表示および閲覧・承認権限の判定は、作成時点のスナップショットに基づく。
- そのため、異動前の上長は異動後も自分が上長だった当時の日報を引き続き閲覧できる。異動後の新しい上長は、異動日以降に作成された日報のみが閲覧・承認の対象となる。

### 4.6 顧客マスタ管理
- 顧客の登録・編集・一覧参照(名称、業種、住所、電話番号、担当者名など一般項目)。

### 4.7 営業マスタ管理
- 営業担当者の登録・編集・一覧参照(氏名、社員番号、部署、役職、メールアドレス、上長ID)。

### 4.8 日報一覧・検索・閲覧
- 営業担当者は自分の日報一覧を日付・ステータスで検索。
- 上長は部下の日報一覧を検索・閲覧。

### 4.11 休職・長期休暇管理
- 管理者は全営業担当者、上長は自分の部下(現在の上長関係にある担当者)について、休職・長期休暇期間(開始日・終了日・理由(任意))を登録・編集・削除できる。
- 登録された期間は、対象期間中のリマインド通知の除外判定にのみ用いる。日報の作成・閲覧・承認可否、および提出率などの集計・レポートには一切影響しない(督促の要否だけを左右する)。
- 休職・長期休暇レコードの管理権限は、日報のスナップショット(4.10参照)とは異なり常に**現在**の上長関係に従う。部署異動があった場合、異動前に登録済みのレコードも含め、管理権限は自動的に新しい上長に移り、異動前の上長は操作できなくなる。

## 5. 非機能要件(簡易)

- 日報・コメントには作成日時・更新日時を持たせ、監査可能とする。
- 顧客・営業担当者は論理削除(is_active等)を想定し、過去日報の参照整合性を保つ。

## 6. ER図

```mermaid
erDiagram
    SALES_PERSON ||--o{ SALES_PERSON : "上長(現在)"
    SALES_PERSON ||--o{ DAILY_REPORT : "作成する"
    SALES_PERSON ||--o{ DAILY_REPORT : "上長スナップショット(作成時点)"
    SALES_PERSON ||--o{ COMMENT : "投稿する"
    SALES_PERSON ||--o{ NOTIFICATION_LOG : "通知を受け取る"
    SALES_PERSON ||--o{ ABSENCE : "休職・休暇期間を持つ"
    DAILY_REPORT ||--o{ VISIT_RECORD : "含む"
    DAILY_REPORT ||--o{ COMMENT : "紐づく"
    CUSTOMER ||--o{ VISIT_RECORD : "訪問される"

    SALES_PERSON {
        int id PK
        string employee_code
        string name
        string department
        string position
        string email
        int manager_id FK "自己参照(現在の上長)"
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    CUSTOMER {
        int id PK
        string name
        string industry
        string address
        string phone
        string contact_person
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    DAILY_REPORT {
        int id PK
        int sales_person_id FK
        date report_date
        text problem
        text plan
        string status "draft/submitted/approved/rejected"
        string department_snapshot "作成時点の部署"
        int manager_id_snapshot FK "作成時点の上長(履歴用)"
        datetime submitted_at
        datetime approved_at
        datetime rejected_at
        datetime created_at
        datetime updated_at
    }

    VISIT_RECORD {
        int id PK
        int daily_report_id FK
        int customer_id FK
        text visit_content
        datetime visited_at "訪問日時"
        int duration_minutes "所要時間(分)"
        string result_status "成果ステータス"
        int sort_order
        datetime created_at
        datetime updated_at
    }

    COMMENT {
        int id PK
        int daily_report_id FK
        int commenter_id FK
        text comment_text "差戻し理由の場合100文字以内"
        boolean is_rejection_comment "差戻し理由コメントか"
        datetime created_at
    }

    NOTIFICATION_LOG {
        int id PK
        int sales_person_id FK
        date target_date "対象日報日付"
        datetime notified_at
        string channel "email"
        string status "sent/failed"
    }

    ABSENCE {
        int id PK
        int sales_person_id FK
        date start_date
        date end_date
        string reason "休職・休暇理由(任意)"
        datetime created_at
        datetime updated_at
    }
```

## 7. 画面設計

@docs/screen_definitions.md

## 8. API仕様書

@docs/api_design.md

## 9. テスト仕様書

@docs/test_specification.md

## 10.使用技術
**言語** TypeScript
**フレームワーク** Next.js(App ROuter)
**UIコンポーネント** shadcn/ui + Tailwind CSS
**APIスキーマ定義**  OpenAPI(Zodによる検証)
**DBスキーマ定義** Prisma.js
**test** Vitest
**デプロイ** Google Cloud RunS

## 11. 今後の検討事項(要すり合わせ)

現時点で残っている検討事項はなし。
