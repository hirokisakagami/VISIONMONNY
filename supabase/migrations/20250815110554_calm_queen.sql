/*
  # Fix profiles table RLS policies

  1. Security Updates
    - Drop existing restrictive policies
    - Create proper policies for authenticated users
    - Allow users to manage their own profiles

  2. Policy Details
    - INSERT: Users can create their own profile
    - SELECT: Users can read their own profile  
    - UPDATE: Users can update their own profile
    - DELETE: Users can delete their own profile
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can select their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON profiles;

-- Create new policies with proper permissions
CREATE POLICY "Enable insert for authenticated users own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable select for authenticated users own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Enable update for authenticated users own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable delete for authenticated users own profile"
  ON profiles
  FOR DELETE
  TO authenticated
  USING (auth.uid() = id);