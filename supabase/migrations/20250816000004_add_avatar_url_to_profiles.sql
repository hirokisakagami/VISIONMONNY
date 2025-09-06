-- プロフィールテーブルにavatar_urlカラムを追加
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- コメントを追加
COMMENT ON COLUMN profiles.avatar_url IS 'プロフィール画像のURL';







