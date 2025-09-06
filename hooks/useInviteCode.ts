import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

export interface InviteCode {
  id: string;
  creator_id: string;
  code: string;
  is_used: boolean;
  used_by?: string;
  created_at: string;
  expires_at: string;
}

export function useInviteCode() {
  const [inviteCode, setInviteCode] = useState<InviteCode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // 6文字のランダムコードを生成
  const generateRandomCode = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    console.log('🔧 生成された招待コード:', result, '長さ:', result.length);
    return result;
  };

  // 招待コードを作成
  const createInviteCode = async (): Promise<string | null> => {
    if (!user?.id) {
      console.error('❌ createInviteCode: userIdが未定義');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      // 既存の未使用コードがあるかチェック
      const { data: existingCode } = await supabase
        .from('matching_codes')
        .select('*')
        .eq('creator_id', user.id)
        .eq('is_used', false)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (existingCode) {
        console.log('✅ 既存の招待コードを使用:', existingCode.code);
        setInviteCode(existingCode);
        return existingCode.code;
      }

      // 新しいコードを生成（重複しないまで）
      let code: string;
      let isUnique = false;
      let attempts = 0;

      while (!isUnique && attempts < 10) {
        code = generateRandomCode();
        
        const { data: existing } = await supabase
          .from('matching_codes')
          .select('code')
          .eq('code', code)
          .single();

        if (!existing) {
          isUnique = true;
        } else {
          attempts++;
        }
      }

      if (!isUnique) {
        throw new Error('招待コードの生成に失敗しました');
      }

             // 新しい招待コードを保存
       const { data, error } = await supabase
         .from('matching_codes')
         .insert({
           creator_id: user.id,
           code: code!,
           expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24時間後
         })
         .select()
         .single();

      if (error) {
        console.error('❌ 招待コード作成エラー:', error);
        setError(error.message);
        return null;
      }

      console.log('✅ 招待コード作成完了:', data.code);
      setInviteCode(data);
      return data.code;
    } catch (err: any) {
      console.error('❌ 招待コード作成処理エラー:', err);
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // 招待コードを使用
  const useInviteCode = async (code: string): Promise<boolean> => {
    if (!user?.id) {
      console.error('❌ useInviteCode: userIdが未定義');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

             // 招待コードを検索
       const { data, error } = await supabase
         .from('matching_codes')
         .select('*')
         .eq('code', code.toUpperCase())
         .single();

      if (error || !data) {
        setError('招待コードが見つかりません');
        return false;
      }

      if (data.is_used) {
        setError('この招待コードは既に使用されています');
        return false;
      }

             if (data.creator_id === user.id) {
         setError('自分の招待コードは使用できません');
         return false;
       }

      if (new Date(data.expires_at) < new Date()) {
        setError('この招待コードは期限切れです');
        return false;
      }

             // 招待コードを使用済みに更新
       const { error: updateError } = await supabase
         .from('matching_codes')
         .update({
           is_used: true,
           used_by: user.id
         })
         .eq('id', data.id);

      if (updateError) {
        console.error('❌ 招待コード使用エラー:', updateError);
        setError(updateError.message);
        return false;
      }

      console.log('✅ 招待コード使用完了:', code);
      return true;
    } catch (err: any) {
      console.error('❌ 招待コード使用処理エラー:', err);
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // 自分の招待コードを取得
  const fetchMyInviteCode = async () => {
    if (!user?.id) {
      return;
    }

    try {
             const { data, error } = await supabase
         .from('matching_codes')
         .select('*')
         .eq('creator_id', user.id)
         .eq('is_used', false)
         .gt('expires_at', new Date().toISOString())
         .order('created_at', { ascending: false })
         .limit(1)
         .single();

      if (error && error.code !== 'PGRST116') {
        console.error('❌ 招待コード取得エラー:', error);
        return;
      }

      if (data) {
        setInviteCode(data);
      }
    } catch (err: any) {
      console.error('❌ 招待コード取得処理エラー:', err);
    }
  };

  // ユーザーが変更されたら招待コードを取得
  useEffect(() => {
    if (user?.id) {
      fetchMyInviteCode();
    } else {
      setInviteCode(null);
    }
  }, [user]);

  return {
    inviteCode,
    loading,
    error,
    createInviteCode,
    useInviteCode,
    fetchMyInviteCode,
  };
}
