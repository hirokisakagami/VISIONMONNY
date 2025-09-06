/*
  # Add user_display_name column to bypass RLS issues

  1. New Column
    - `user_display_name` (text) - ユーザーの表示名を保存
    - デフォルト値なし、null許可

  2. Security
    - 既存のRLSポリシーを維持
    - 新しいカラムも同じポリシーでカバー

  3. Purpose
    - display_nameカラムでRLS問題が発生するため
    - 新しいカラムで回避を試行
*/

-- Add new column for user display name
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS user_display_name text;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_display_name 
ON profiles(user_display_name);