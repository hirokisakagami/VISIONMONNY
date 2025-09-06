-- マッチングコードのポリシーを修正
-- 未使用のコードを検索できるようにする

-- 既存のポリシーを削除
DROP POLICY IF EXISTS "Users can view their own codes" ON matching_codes;

-- 新しいポリシーを作成
CREATE POLICY "Users can view their own codes"
  ON matching_codes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id OR auth.uid() = used_by);

CREATE POLICY "Users can search for unused codes"
  ON matching_codes
  FOR SELECT
  TO authenticated
  USING (is_used = false);
