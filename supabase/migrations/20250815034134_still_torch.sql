/*
  # Fix RLS infinite recursion error

  1. Problem
    - Infinite recursion detected in policy for relation "profiles"
    - RLS policies are creating circular dependencies

  2. Solution
    - Drop all existing policies on profiles table
    - Create simple, non-recursive policies
    - Use auth.uid() directly without complex subqueries

  3. Security
    - Users can only access their own profile data
    - Simple and safe policy structure
*/

-- Drop all existing policies on profiles table to prevent recursion
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view partner profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;

-- Ensure RLS is enabled
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create simple, non-recursive policies
CREATE POLICY "profiles_select_own" 
  ON profiles 
  FOR SELECT 
  TO authenticated 
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" 
  ON profiles 
  FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" 
  ON profiles 
  FOR UPDATE 
  TO authenticated 
  USING (auth.uid() = id) 
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_delete_own" 
  ON profiles 
  FOR DELETE 
  TO authenticated 
  USING (auth.uid() = id);