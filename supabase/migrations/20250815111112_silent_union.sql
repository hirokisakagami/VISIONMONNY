/*
  # プロフィールテーブルの認証タイミング問題を修正

  1. 認証状態の確認
    - auth.uid()の取得確認
    - セッション状態の検証
  
  2. RLSポリシーの改善
    - 新規ユーザー作成時の特別処理
    - 認証状態が不安定な場合の対応
*/

-- 既存のポリシーを全て削除
DROP POLICY IF EXISTS "profiles_all_operations" ON profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON profiles;

-- RLSを一時的に無効化
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- RLSを再有効化
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 新しいポリシー: 認証済みユーザーが自分のプロフィールを操作可能
-- INSERTポリシー: 新規作成時
CREATE POLICY "Enable insert for authenticated users" ON profiles
  FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = id);

-- SELECTポリシー: 読み取り時
CREATE POLICY "Enable select for users based on user_id" ON profiles
  FOR SELECT 
  TO authenticated 
  USING (auth.uid() = id);

-- UPDATEポリシー: 更新時
CREATE POLICY "Enable update for users based on user_id" ON profiles
  FOR UPDATE 
  TO authenticated 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- DELETEポリシー: 削除時
CREATE POLICY "Enable delete for users based on user_id" ON profiles
  FOR DELETE 
  TO authenticated 
  USING (auth.uid() = id);

-- 認証状態確認用の関数を作成
CREATE OR REPLACE FUNCTION check_auth_state()
RETURNS TABLE (
  current_user_id uuid,
  session_exists boolean,
  jwt_claims json
) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    auth.uid() as current_user_id,
    (auth.uid() IS NOT NULL) as session_exists,
    auth.jwt() as jwt_claims;
$$;