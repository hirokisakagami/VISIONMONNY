/*
  # Add nickname column to profiles table

  1. Changes
    - Add `nickname` column to `profiles` table
    - Set default value to empty string
    - Add index for better performance

  2. Security
    - No changes to RLS policies needed
    - Existing policies will cover the new column
*/

-- Add nickname column to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'nickname'
  ) THEN
    ALTER TABLE profiles ADD COLUMN nickname text DEFAULT '';
  END IF;
END $$;

-- Add index for nickname searches
CREATE INDEX IF NOT EXISTS idx_profiles_nickname ON profiles(nickname);