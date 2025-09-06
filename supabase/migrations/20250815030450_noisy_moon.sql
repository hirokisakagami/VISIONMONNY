/*
  # サインアップエラー修正用SQL

  1. 問題の解決
    - auth.users への AFTER INSERT トリガー/関数を削除
    - サインアップ失敗の原因となる依存関係を除去
  
  2. 最小限のprofilesテーブル作成
    - 必要最小限の構成でprofilesテーブルを作成
    - 既存データは保護、制約は緩めに設定
  
  3. 冪等性の保証
    - IF EXISTS / IF NOT EXISTS を使用
    - 何度実行しても安全
*/

-- 目的: サインアップ失敗の原因となり得る auth.users への AFTER INSERT トリガー/関数を無効化し、
-- 最小限の profiles テーブルが存在することを保証する。
-- 既存のデータテーブルは触らず、冪等性を保つ。

-- 1. サインアップ失敗の原因となり得る関数を削除 (CASCADE で依存するトリガーも削除)
-- 一般的な名称: public.handle_new_user, public.on_auth_user_created など
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.on_auth_user_created() CASCADE;

-- 2. auth.users に直接紐づくトリガーを削除 (関数に依存しない場合)
-- トリガー名が関数名と異なる場合や、CASCADEで削除されない場合に備える
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_new_user ON auth.users;

-- 3. public.profiles テーブルが存在しない場合、最小構成で作成
-- 既存のテーブルは変更しない
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text,
    created_at timestamptz default now()
);