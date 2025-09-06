/*
  # ユーザー価値観テーブルの作成

  1. New Tables
    - `user_values`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `value_key` (text, 価値観のキー)
      - `value_label` (text, 価値観の表示名)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `user_values` table
    - Add policy for authenticated users to manage their own values

  3. Changes
    - profilesテーブルからselected_valuesカラムを削除
    - 価値観を別テーブルで管理
*/

-- ユーザー価値観テーブルの作成
CREATE TABLE IF NOT EXISTS user_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  value_key text NOT NULL,
  value_label text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, value_key)
);

-- RLSを有効化
ALTER TABLE user_values ENABLE ROW LEVEL SECURITY;

-- ポリシーの作成
CREATE POLICY "Users can manage their own values"
  ON user_values
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- profilesテーブルからselected_valuesカラムを削除
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'selected_values'
  ) THEN
    ALTER TABLE profiles DROP COLUMN selected_values;
  END IF;
END $$;

-- インデックスの作成
CREATE INDEX IF NOT EXISTS idx_user_values_user_id ON user_values(user_id);
CREATE INDEX IF NOT EXISTS idx_user_values_value_key ON user_values(value_key);