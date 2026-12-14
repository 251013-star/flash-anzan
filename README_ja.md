# Flash Anzan（フラッシュ暗算）

[English](README.md)

数字が1つずつ画面に光って表示され、その合計を答える1ページのフラッシュ暗算ゲームです。結果はデータベースに保存され、プレイヤーごとに履歴が分かれます。

**公開URL：** https://flash-anzan-zeta.vercel.app/

**目指す評価：** A

## 遊び方

1. 数字の個数（2〜15）、桁数（1〜3）、表示速度（200〜2000ms）を選びます。
2. **Start** を押すと、数字が1つずつ表示されます。
3. 合計を入力して **Answer** を押します。
4. 正解か不正解かが表示されます。直近10回の結果がゲームの下に表示されます。

## 使った技術・サービス

| 目的 | 技術・サービス |
|---|---|
| フレームワーク | Next.js（App Router）＋ React ＋ TypeScript |
| データベース | Supabase（PostgreSQL） |
| ログイン | Supabase Auth（匿名ログイン） |
| 公開（ホスティング） | Vercel |
| テスト | Jest ＋ React Testing Library |
| 自動化（CI） | GitHub Actions（lint・test・build） |

## 機能

- 個数・桁数・表示速度を調整できる難易度設定（自分で考えた機能）
- 自作の Web API：`GET /api/problem?count=5&digits=2` が `{ "numbers": [...] }` を返します。
- クラウドのデータベースに保存されるスコア履歴。再読み込みしても同じブラウザーの匿名セッションに紐づく履歴が残ります。
- 各プレイヤーには自分の履歴だけが表示されます。

## 設計の工夫

- **ロジックと画面の分離。** `lib/anzan.ts` に純粋関数（`generateNumbers`、`sum`、`isCorrect`、`clamp`）をまとめ、単体テストしやすくしました。
- **自作の API ルート。** `app/api/problem/route.ts` がサーバー側で問題を作り、入力値を安全な範囲に制限します。URL を書き換えて巨大な問題を要求することはできません。
- **メール・パスワードの代わりに匿名ログイン。** 個人情報を入力せずに、プレイヤーごとの履歴を持てます。
- **行レベルセキュリティ（RLS）。** `scores` テーブルで RLS を有効にし、`auth.uid() = user_id` の行だけを読み書きできるポリシーを設定します。`user_id` の初期値は `auth.uid()` なので、クライアントから他人の ID を指定できません。
- **最小限の権限。** `authenticated` ロールには `select` と `insert` だけを許可し、更新と削除は許可しません。
- **秘密情報の扱い。**
  - Supabase の publishable（anon）キーは公開されても問題ない設計です。データを守るのはキーの秘匿ではなく RLS です。
  - service_role や secret キーは使用せず、コミットもしません。
  - `.env.local` は Git の管理対象外です。Vercel と GitHub Actions のビルドには `NEXT_PUBLIC_` の公開用変数を設定します。

## データベースとユーザーごとのデータの仕組み

### 流れ

```mermaid
sequenceDiagram
    participant B as ブラウザー
    participant S as Supabase Auth
    participant D as データベース（scores テーブル + RLS）
    B->>S: 1. サイトを開く：匿名ログイン（メール・パスワード不要）
    S-->>B: 固有のユーザーID（auth.uid()）を持つセッション
    B->>D: 2. ゲーム終了：count, digits, speed_ms, correct を保存
    Note over D: user_id は auth.uid() から自動で入る
    B->>D: 3. Your recent games：最新10件を取得
    Note over D: RLS により user_id = auth.uid() の行だけ返る
    D-->>B: このプレイヤーの行だけ
```

### 手順

1. **ログイン。** ページを開くと、`app/page.tsx` がセッションを確認します。なければ `supabase.auth.signInAnonymously()` を呼びます。ブラウザーのセッションごとに固有のユーザーIDが作られ、氏名やメールアドレスは必要ありません。
2. **保存。** ゲームが終わるたびに、`scores` テーブルへ1行（`count`、`digits`、`speed_ms`、`correct`）を追加します。クライアントは `user_id` を送りません。データベースが `auth.uid()` から自動で設定します。
3. **読み込み。** 最新10件を取得します。RLS ポリシー `auth.uid() = user_id` により、データベースは現在のプレイヤーの行だけを返します。
4. **永続化。** データはクラウドのデータベースに保存されるため、同じ匿名セッションを使うブラウザーで再読み込みしても残ります。

### 画面での確認

![Supabase の Table Editor で scores テーブルに別々の user_id の行がある画面](https://github.com/user-attachments/assets/4ce25034-b787-460b-a3ca-c9c1ab151437)

Supabase の Table Editor では、別々のブラウザーセッションで作成した行に異なる `user_id` が設定されます。Table Editor は管理者権限で接続するため、RLS による制限は適用されず、複数プレイヤーの行が表示されます。アプリからは各プレイヤー自身の行だけが見えます。

## データベースの準備

Supabase の SQL Editor で実行します。

```sql
create table scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  count int not null,
  digits int not null,
  speed_ms int not null,
  correct boolean not null,
  created_at timestamptz default now()
);

alter table scores enable row level security;

create policy "read own" on scores for select using (auth.uid() = user_id);
create policy "insert own" on scores for insert with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert on public.scores to authenticated;
```

さらに **Authentication → Sign In / Providers → Anonymous sign-ins** を有効にします。

## ローカルでの実行

```bash
npm ci
```

`.env.local` を作成します（コミットしません）。

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your publishable key>
```

```bash
npm run dev
npm run lint
npm test
npm run build
```

## テスト

合計8件です。

- `__tests__/anzan.test.ts`：ロジックのテスト（個数の生成、桁数の範囲、合計、正誤判定、clamp）
- `__tests__/page.test.tsx`：画面のテスト（設定画面、初期設定の表示、Start ボタンの流れ）。Supabase と `fetch` はモックしています。

## CI（GitHub Actions）

`.github/workflows/ci.yml` が、push と pull request のたびに `npm ci`、`npm run lint`、`npm test`、`npm run build` を実行します。ビルド時には Supabase の URL と publishable（anon）キーを `NEXT_PUBLIC_` 環境変数として渡します。これらは公開用の値であり、service_role キーは使用しません。

## 評価の根拠

| 条件 | 場所 |
|---|---|
| Next.js（App Router）のアプリ、公開リポジトリ、公開URL | このリポジトリ、上記の Vercel のURL |
| Jest / RTL のテスト（8件） | `__tests__/` |
| GitHub Actions（lint・test・build） | `.github/workflows/ci.yml`、Actions タブ |
| Web API | `app/api/problem/route.ts` |
| データベースとユーザーごとのデータ | `lib/supabase.ts`、`app/page.tsx`、RLS 付きの Supabase `scores` テーブル |
| リポジトリに secret キーがない | `.env.local` は管理対象外。service_role / secret キーは使用しません |

## 素材と AI の利用

- 外部の画像・アイコン・フォント・音声は使っていません。デザインはシンプルな HTML と CSS です。
- AI の利用：コードとこの README は、AI アシスタント（Anthropic の Claude）の助けを借りて作成し、動作確認は自分で行いました。
