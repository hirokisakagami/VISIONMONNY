/*
  # Fix profiles table RLS policies

  1. Security Updates
    - Drop existing restrictive policies
    - Add proper INSERT policy for authenticated users
    - Add proper SELECT policy for users to read their own data
    - Add proper UPDATE policy for users to update their own data
    - Add proper DELETE policy for users to delete their own data

  2. Policy Details
    - INSERT: Allow authenticated users to create their own profile (auth.uid() = id)
    - SELECT: Allow authenticated users to read their own profile (auth.uid() = id)
    - UPDATE: Allow authenticated users to update their own profile (auth.uid() = id)
    - DELETE: Allow authenticated users to delete their own profile (auth.uid() = id)
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can select their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON profiles;

-- Enable RLS on profiles table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create INSERT policy for authenticated users
CREATE POLICY "Users can insert their own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create SELECT policy for authenticated users
CREATE POLICY "Users can select their own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Create UPDATE policy for authenticated users
CREATE POLICY "Users can update their own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create DELETE policy for authenticated users
CREATE POLICY "Users can delete their own profile"
  ON profiles
  FOR DELETE
  TO authenticated
  USING (auth.uid() = id);