/*
  # マッチング・チャットシステムの実装

  1. 新しいテーブル
    - `matching_codes` - マッチングコード管理
      - `id` (uuid, primary key)
      - `code` (text, unique) - 6桁英数字コード
      - `creator_id` (uuid) - コード作成者
      - `used_by` (uuid, nullable) - コード使用者
      - `is_used` (boolean) - 使用済みフラグ
      - `expires_at` (timestamp) - 有効期限
      - `created_at` (timestamp)
    
    - `couples` - カップル関係管理
      - `id` (uuid, primary key)
      - `user1_id` (uuid) - ユーザー1
      - `user2_id` (uuid) - ユーザー2
      - `matched_at` (timestamp) - マッチング日時
      - `created_at` (timestamp)
    
    - `messages` - チャットメッセージ
      - `id` (uuid, primary key)
      - `couple_id` (uuid) - カップルID
      - `sender_id` (uuid) - 送信者
      - `content` (text) - メッセージ内容
      - `is_read` (boolean) - 既読フラグ
      - `created_at` (timestamp)

  2. セキュリティ
    - 各テーブルでRLSを有効化
    - 適切なポリシーを設定
*/

-- マッチングコードテーブル
CREATE TABLE IF NOT EXISTS matching_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  creator_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  used_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  is_used boolean DEFAULT false,
  expires_at timestamptz DEFAULT (now() + interval '24 hours'),
  created_at timestamptz DEFAULT now()
);

-- カップルテーブル
CREATE TABLE IF NOT EXISTS couples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user1_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user2_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  matched_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user1_id, user2_id),
  CHECK (user1_id != user2_id)
);

-- メッセージテーブル
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_matching_codes_code ON matching_codes(code);
CREATE INDEX IF NOT EXISTS idx_matching_codes_creator ON matching_codes(creator_id);
CREATE INDEX IF NOT EXISTS idx_couples_user1 ON couples(user1_id);
CREATE INDEX IF NOT EXISTS idx_couples_user2 ON couples(user2_id);
CREATE INDEX IF NOT EXISTS idx_messages_couple ON messages(couple_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- RLS有効化
ALTER TABLE matching_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- マッチングコードのポリシー
CREATE POLICY "Users can create their own codes"
  ON matching_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can view their own codes"
  ON matching_codes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id OR auth.uid() = used_by);

CREATE POLICY "Users can update codes they use"
  ON matching_codes
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = used_by OR auth.uid() = creator_id);

-- カップルのポリシー
CREATE POLICY "Users can view their couple relationships"
  ON couples
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create couple relationships"
  ON couples
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

-- メッセージのポリシー
CREATE POLICY "Couple members can view messages"
  ON messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = messages.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can send messages"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = messages.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can update message read status"
  ON messages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = messages.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

-- プロフィールテーブルにpartner_idを更新する関数
CREATE OR REPLACE FUNCTION update_partner_ids()
RETURNS TRIGGER AS $$
BEGIN
  -- user1のpartner_idを更新
  UPDATE profiles 
  SET partner_id = NEW.user2_id 
  WHERE id = NEW.user1_id;
  
  -- user2のpartner_idを更新
  UPDATE profiles 
  SET partner_id = NEW.user1_id 
  WHERE id = NEW.user2_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- カップル作成時にpartner_idを自動更新するトリガー
CREATE OR REPLACE TRIGGER update_partner_ids_trigger
  AFTER INSERT ON couples
  FOR EACH ROW
  EXECUTE FUNCTION update_partner_ids();