/*
  # プロフィール自動作成機能の修正

  1. トリガー関数の確認・修正
    - 新規ユーザー登録時に自動でプロフィールを作成
    - エラーハンドリングの改善

  2. トリガーの再作成
    - auth.usersテーブルでのINSERT時に実行
*/

-- 既存のトリガーを削除
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- トリガー関数を再作成
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, created_at, updated_at)
  VALUES (
    NEW.id,
    NOW(),
    NOW()
  );
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- エラーが発生してもユーザー作成は継続
    RAISE LOG 'プロフィール作成エラー: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- トリガーを再作成
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- 関数の権限設定
GRANT EXECUTE ON FUNCTION public.handle_new_user_profile() TO service_role;