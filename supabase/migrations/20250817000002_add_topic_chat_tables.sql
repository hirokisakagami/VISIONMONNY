-- トピックチャット関連テーブルの作成

-- トピックチャットテーブル
CREATE TABLE IF NOT EXISTS topic_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES discussion_topics(id) ON DELETE CASCADE,
  couple_id uuid NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(topic_id, couple_id)
);

-- トピックチャットメッセージテーブル
CREATE TABLE IF NOT EXISTS topic_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_chat_id uuid NOT NULL REFERENCES topic_chats(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_topic_chats_topic_id ON topic_chats(topic_id);
CREATE INDEX IF NOT EXISTS idx_topic_chats_couple_id ON topic_chats(couple_id);
CREATE INDEX IF NOT EXISTS idx_topic_chat_messages_topic_chat_id ON topic_chat_messages(topic_chat_id);
CREATE INDEX IF NOT EXISTS idx_topic_chat_messages_sender_id ON topic_chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_topic_chat_messages_created_at ON topic_chat_messages(created_at DESC);

-- RLS有効化
ALTER TABLE topic_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_chat_messages ENABLE ROW LEVEL SECURITY;

-- トピックチャットのポリシー
CREATE POLICY "Couple members can view topic chats"
  ON topic_chats
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = topic_chats.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can create topic chats"
  ON topic_chats
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = topic_chats.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

-- トピックチャットメッセージのポリシー
CREATE POLICY "Couple members can view topic chat messages"
  ON topic_chat_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM topic_chats tc
      JOIN couples c ON c.id = tc.couple_id
      WHERE tc.id = topic_chat_messages.topic_chat_id 
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can send topic chat messages"
  ON topic_chat_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM topic_chats tc
      JOIN couples c ON c.id = tc.couple_id
      WHERE tc.id = topic_chat_messages.topic_chat_id 
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can update topic chat message read status"
  ON topic_chat_messages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM topic_chats tc
      JOIN couples c ON c.id = tc.couple_id
      WHERE tc.id = topic_chat_messages.topic_chat_id 
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    )
  );

-- コメントを追加
COMMENT ON TABLE topic_chats IS 'ディスカッショントピックごとのチャット管理';
COMMENT ON TABLE topic_chat_messages IS 'トピックチャットのメッセージ';
COMMENT ON COLUMN topic_chats.topic_id IS 'ディスカッショントピックのID';
COMMENT ON COLUMN topic_chats.couple_id IS 'カップルのID';
COMMENT ON COLUMN topic_chat_messages.topic_chat_id IS 'トピックチャットのID';
COMMENT ON COLUMN topic_chat_messages.sender_id IS '送信者のID';





