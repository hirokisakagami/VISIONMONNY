import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

export interface Profile {
  id: string;
  phone?: string;
  username?: string;
  display_name?: string;
  life_goals?: string;
  partner_id?: string;
  created_at?: string;
  updated_at?: string;
  nickname?: string;
  avatar_url?: string;
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const createProfile = async (userId: string, profileData: Partial<Profile>) => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('profiles')
        .insert([{ id: userId, ...profileData }])
        .select()
        .single();

      if (error) {
        console.error('プロフィール作成エラー:', error);
        setError(error.message);
        return null;
      }

      setProfile(data);
      return data;
    } catch (err: any) {
      console.error('プロフィール作成処理エラー:', err);
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async (userId: string) => {
    try {
      console.log('📊 プロフィール取得開始:', userId);
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('❌ プロフィール取得エラー:', error);
        setError(error.message);
        return null;
      }

      // プロフィールが存在しない場合は自動作成
      if (!data) {
        console.log('🆕 プロフィールが存在しないため自動作成:', userId);
        const newProfile = await createProfile(userId, {
          display_name: 'ユーザー',
          nickname: '',
          life_goals: ''
        });
        return newProfile;
      }

      console.log('✅ プロフィール取得成功:', {
        hasLifeGoals: !!data.life_goals,
        displayName: data.display_name
      });
      setProfile(data);
      return data;
    } catch (err: any) {
      console.error('❌ プロフィール取得処理エラー:', err);
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // ユーザーが変更されたら自動的にプロフィールを取得
  useEffect(() => {
    if (user?.id) {
      console.log('👤 ユーザー変更検知 - プロフィール取得:', user.id);
      fetchProfile(user.id);
    } else {
      console.log('❌ ユーザーなし - プロフィールクリア');
      setProfile(null);
      setLoading(false);
    }
  }, [user]);

  const updateProfile = async (userId: string, updates: Partial<Profile>) => {
    if (!userId) {
      console.error('❌ updateProfile: userIdが未定義');
      return null;
    }

    try {
      console.log('📝 プロフィール更新開始:', { userId, updates });
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        console.error('❌ プロフィール更新エラー:', error);
        setError(error.message);
        return null;
      }

      console.log('✅ プロフィール更新成功');
      setProfile(data);
      return data;
    } catch (err: any) {
      console.error('❌ プロフィール更新処理エラー:', err);
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    profile,
    loading,
    error,
    fetchProfile,
    updateProfile,
    createProfile,
    setProfile,
  };
}