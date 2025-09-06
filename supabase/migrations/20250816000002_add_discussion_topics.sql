-- ディスカッショントピックテーブル
CREATE TABLE IF NOT EXISTS discussion_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'values',
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  couple_id uuid NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  is_completed boolean DEFAULT false,
  last_discussed timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_discussion_topics_couple ON discussion_topics(couple_id);
CREATE INDEX IF NOT EXISTS idx_discussion_topics_created_by ON discussion_topics(created_by);
CREATE INDEX IF NOT EXISTS idx_discussion_topics_category ON discussion_topics(category);

-- RLS有効化
ALTER TABLE discussion_topics ENABLE ROW LEVEL SECURITY;

-- ポリシー作成
CREATE POLICY "Couple members can view topics"
  ON discussion_topics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = discussion_topics.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can create topics"
  ON discussion_topics
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = discussion_topics.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can update topics"
  ON discussion_topics
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = discussion_topics.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );

CREATE POLICY "Couple members can delete topics"
  ON discussion_topics
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM couples 
      WHERE couples.id = discussion_topics.couple_id 
      AND (couples.user1_id = auth.uid() OR couples.user2_id = auth.uid())
    )
  );
