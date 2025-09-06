import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { Database } from '@/lib/supabase';

type MatchingCode = Database['public']['Tables']['matching_codes']['Row'];
type Couple = Database['public']['Tables']['couples']['Row'];

export function useMatching() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentCode, setCurrentCode] = useState<MatchingCode | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);

  useEffect(() => {
    if (user?.id) {
      checkCoupleStatus();
      getCurrentCode();
    }
  }, [user]);

  const generateCode = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const createMatchingCode = async () => {
    if (!user?.id) return { data: null, error: new Error('ユーザーが認証されていません') };

    try {
      setLoading(true);
      setError(null);

      // 既存の未使用コードを削除
      await supabase
        .from('matching_codes')
        .delete()
        .eq('creator_id', user.id)
        .eq('is_used', false);

      const code = generateCode();
      
      const { data, error } = await supabase
        .from('matching_codes')
        .insert([{
          code,
          creator_id: user.id,
        }])
        .select()
        .single();

      if (error) {
        console.error('コード作成エラー:', error);
        setError(error.message);
        return { data: null, error };
      }

      setCurrentCode(data);
      return { data, error: null };
    } catch (err: any) {
      console.error('コード作成処理エラー:', err);
      setError(err.message);
      return { data: null, error: err };
    } finally {
      setLoading(false);
    }
  };

  const useMatchingCode = async (code: string) => {
    if (!user?.id) return { data: null, error: new Error('ユーザーが認証されていません') };

    try {
      setLoading(true);
      setError(null);

      // まず、コードが存在するかチェック（条件なし）
      const { data: allCodes, error: searchError } = await supabase
        .from('matching_codes')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_used', false);

      if (searchError) {
        console.error('コード検索エラー:', searchError);
        const errorMsg = 'コード検索中にエラーが発生しました';
        setError(errorMsg);
        return { data: null, error: new Error(errorMsg) };
      }

      if (!allCodes || allCodes.length === 0) {
        const errorMsg = 'コードが見つかりません';
        setError(errorMsg);
        return { data: null, error: new Error(errorMsg) };
      }

      const codeData = allCodes[0];

      // 使用済みかチェック
      if (codeData.is_used) {
        const errorMsg = 'このコードは既に使用されています';
        setError(errorMsg);
        return { data: null, error: new Error(errorMsg) };
      }

      // 期限切れかチェック
      if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
        const errorMsg = 'このコードは期限切れです';
        setError(errorMsg);
        return { data: null, error: new Error(errorMsg) };
      }

      if (codeData.creator_id === user.id) {
        const errorMsg = '自分のコードは使用できません';
        setError(errorMsg);
        return { data: null, error: new Error(errorMsg) };
      }

      // コードを使用済みにマーク
      const { error: updateError } = await supabase
        .from('matching_codes')
        .update({
          used_by: user.id,
          is_used: true,
        })
        .eq('id', codeData.id);

      if (updateError) {
        console.error('コード更新エラー:', updateError);
        setError(updateError.message);
        return { data: null, error: updateError };
      }

      // カップル関係を作成
      const { data: coupleData, error: coupleError } = await supabase
        .from('couples')
        .insert([{
          user1_id: codeData.creator_id,
          user2_id: user.id,
        }])
        .select()
        .single();

      if (coupleError) {
        console.error('カップル作成エラー:', coupleError);
        setError(coupleError.message);
        return { data: null, error: coupleError };
      }

      setCouple(coupleData);
      return { data: coupleData, error: null };
    } catch (err: any) {
      console.error('コード使用処理エラー:', err);
      setError(err.message);
      return { data: null, error: err };
    } finally {
      setLoading(false);
    }
  };

  const checkCoupleStatus = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('couples')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('カップル状態確認エラー:', error);
        return;
      }

      setCouple(data || null);
    } catch (err) {
      console.error('カップル状態確認処理エラー:', err);
    }
  };

  const getCurrentCode = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('matching_codes')
        .select('*')
        .eq('creator_id', user.id)
        .eq('is_used', false)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('現在のコード取得エラー:', error);
        return;
      }

      setCurrentCode(data || null);
    } catch (err) {
      console.error('現在のコード取得処理エラー:', err);
    }
  };

  // デバッグ用：全マッチングコードを取得
  const debugGetAllCodes = async () => {
    try {
      const { data, error } = await supabase
        .from('matching_codes')
        .select('*')
        .order('created_at', { ascending: false });

      console.log('🔍 全マッチングコード:', { data, error });
      return { data, error };
    } catch (err) {
      console.error('全コード取得エラー:', err);
      return { data: null, error: err };
    }
  };

  return {
    loading,
    error,
    currentCode,
    couple,
    createMatchingCode,
    useMatchingCode,
    checkCoupleStatus,
    getCurrentCode,
    debugGetAllCodes,
    isMatched: !!couple,
  };
}