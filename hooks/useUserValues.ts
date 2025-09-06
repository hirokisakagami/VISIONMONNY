import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { Database } from '@/lib/supabase';

type UserValue = Database['public']['Tables']['user_values']['Row'];
type UserValueInsert = Database['public']['Tables']['user_values']['Insert'];

export function useUserValues() {
  const { user } = useAuth();
  const [values, setValues] = useState<UserValue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchValues();
    } else {
      setValues([]);
      setLoading(false);
    }
  }, [user]);

  const fetchValues = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Supabase接続テスト
      const { data: testData, error: testError } = await supabase
        .from('user_values')
        .select('count')
        .limit(1);
      
      if (testError) {
        console.error('❌ Supabase接続テストエラー:', testError);
        return;
      }
      
      const { data, error } = await supabase
        .from('user_values')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('❌ 価値観取得エラー:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        return;
      }

      setValues(data || []);
    } catch (error) {
      console.error('❌ 価値観取得処理エラー:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveValues = async (selectedValues: string[]) => {
    if (!user) return { error: new Error('ユーザーが認証されていません') };

    try {
      // 既存の価値観を削除
      const { error: deleteError } = await supabase
        .from('user_values')
        .delete()
        .eq('user_id', user.id);

      if (deleteError) {
        console.error('❌ 既存価値観削除エラー:', deleteError);
        return { error: deleteError };
      }

      // 新しい価値観を挿入
      const valuesToInsert: UserValueInsert[] = selectedValues.map(valueKey => ({
        user_id: user.id,
        value_key: valueKey,
        value_label: getValueLabel(valueKey)
      }));
      
      // 一つずつ挿入してエラーを特定
      const insertedData: UserValue[] = [];
      
      for (const valueData of valuesToInsert) {
        const { data: singleData, error: singleError } = await supabase
          .from('user_values')
          .insert([valueData])
          .select()
          .single();
        
        if (singleError) {
          console.error('❌ 個別挿入エラー:', {
            valueData,
            error: {
              message: singleError.message,
              details: singleError.details,
              hint: singleError.hint,
              code: singleError.code
            }
          });
          return { error: singleError };
        }
        
        insertedData.push(singleData);
      }
      
      const { data, error } = await supabase
        .from('user_values')
        .select('*')
        .eq('user_id', user.id);

      if (error) {
        console.error('❌ 価値観再取得エラー:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        return { error };
      }

      setValues(data || []);
      return { data, error: null };
    } catch (error) {
      console.error('❌ 価値観保存処理エラー:', error);
      return { error };
    }
  };

  const getSelectedValueKeys = () => {
    return values.map(v => v.value_key);
  };

  const getSelectedValueLabels = () => {
    return values.map(v => v.value_label);
  };

  return {
    values,
    loading,
    saveValues,
    refetch: fetchValues,
    getSelectedValueKeys,
    getSelectedValueLabels,
  };
}

// 価値観のラベルを取得する関数
function getValueLabel(valueKey: string): string {
  const valueLabels: { [key: string]: string } = {
    family: '家族',
    career: 'キャリア',
    health: '健康',
    money: 'お金',
    hobby: '趣味',
    travel: '旅行',
    learning: '学習',
    friendship: '友情'
  };
  
  return valueLabels[valueKey] || valueKey;
}