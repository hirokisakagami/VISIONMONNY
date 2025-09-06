-- 招待コードテーブルを作成
CREATE TABLE IF NOT EXISTS invite_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code VARCHAR(8) NOT NULL UNIQUE,
  is_used BOOLEAN DEFAULT FALSE,
  used_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  used_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days')
);

-- インデックスを作成
CREATE INDEX IF NOT EXISTS idx_invite_codes_user_id ON invite_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_invite_codes_code ON invite_codes(code);
CREATE INDEX IF NOT EXISTS idx_invite_codes_is_used ON invite_codes(is_used);

-- RLSポリシーを設定
ALTER TABLE invite_codes ENABLE ROW LEVEL SECURITY;

-- 自分の招待コードを読み取り可能
CREATE POLICY "Users can read their own invite codes" ON invite_codes
  FOR SELECT USING (auth.uid() = user_id);

-- 自分の招待コードを作成可能
CREATE POLICY "Users can create their own invite codes" ON invite_codes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 招待コードを使用可能（誰でも）
CREATE POLICY "Anyone can use invite codes" ON invite_codes
  FOR UPDATE USING (true);

-- コメントを追加
COMMENT ON TABLE invite_codes IS 'パートナー招待用のコード管理テーブル';
COMMENT ON COLUMN invite_codes.code IS '8文字の招待コード';
COMMENT ON COLUMN invite_codes.is_used IS '使用済みフラグ';
COMMENT ON COLUMN invite_codes.used_by_user_id IS '使用したユーザーのID';
COMMENT ON COLUMN invite_codes.expires_at IS '有効期限（7日後）';
