/*
  # Add username field to profiles table

  1. Changes
    - Add `username` column to `profiles` table
    - Add `display_name` column to `profiles` table for full name
    - Both fields are optional and can be updated by users

  2. Security
    - No additional RLS policies needed as existing policies cover these fields
*/

-- Add username and display_name columns to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'username'
  ) THEN
    ALTER TABLE profiles ADD COLUMN username text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'display_name'
  ) THEN
    ALTER TABLE profiles ADD COLUMN display_name text;
  END IF;
END $$;