-- カップルタイマーテーブルの作成
CREATE TABLE IF NOT EXISTS couple_timers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  last_updated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  total_seconds BIGINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- インデックスの作成
CREATE INDEX IF NOT EXISTS idx_couple_timers_couple_id ON couple_timers(couple_id);
CREATE INDEX IF NOT EXISTS idx_couple_timers_is_active ON couple_timers(is_active);

-- ユニーク制約（1つのカップルにつき1つのアクティブなタイマーのみ）
CREATE UNIQUE INDEX IF NOT EXISTS idx_couple_timers_unique_active ON couple_timers(couple_id) WHERE is_active = true;

-- RLSポリシーの設定
ALTER TABLE couple_timers ENABLE ROW LEVEL SECURITY;

-- カップルメンバーのみが読み取り可能
CREATE POLICY "Users can view their couple timer" ON couple_timers
  FOR SELECT USING (
    couple_id IN (
      SELECT couple_id FROM couples 
      WHERE (user1_id = auth.uid() OR user2_id = auth.uid())
    )
  );

-- カップルメンバーのみが挿入可能
CREATE POLICY "Users can insert their couple timer" ON couple_timers
  FOR INSERT WITH CHECK (
    couple_id IN (
      SELECT couple_id FROM couples 
      WHERE (user1_id = auth.uid() OR user2_id = auth.uid())
    )
  );

-- カップルメンバーのみが更新可能
CREATE POLICY "Users can update their couple timer" ON couple_timers
  FOR UPDATE USING (
    couple_id IN (
      SELECT couple_id FROM couples 
      WHERE (user1_id = auth.uid() OR user2_id = auth.uid())
    )
  );

-- カップルメンバーのみが削除可能
CREATE POLICY "Users can delete their couple timer" ON couple_timers
  FOR DELETE USING (
    couple_id IN (
      SELECT couple_id FROM couples 
      WHERE (user1_id = auth.uid() OR user2_id = auth.uid())
    )
  );

-- 更新時のトリガー
CREATE OR REPLACE FUNCTION update_couple_timers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_couple_timers_updated_at
  BEFORE UPDATE ON couple_timers
  FOR EACH ROW
  EXECUTE FUNCTION update_couple_timers_updated_at();







