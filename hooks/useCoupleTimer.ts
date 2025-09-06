import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useMatching } from '@/hooks/useMatching';

type CoupleTimer = {
  id: string;
  couple_id: string;
  start_date: string;
  last_updated: string;
  total_seconds: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type CoupleTimerInsert = Omit<CoupleTimer, 'id' | 'created_at' | 'updated_at'>;
type CoupleTimerUpdate = Partial<Omit<CoupleTimer, 'id' | 'created_at' | 'updated_at'>>;

export function useCoupleTimer() {
  const { couple } = useMatching();
  const [timer, setTimer] = useState<CoupleTimer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [localSeconds, setLocalSeconds] = useState(0);

  // タイマーを取得または作成
  const getOrCreateTimer = useCallback(async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      setError(null);

      // 既存のアクティブなタイマーを検索
      const { data: existingTimer, error: searchError } = await supabase
        .from('couple_timers')
        .select('*')
        .eq('couple_id', couple.id)
        .eq('is_active', true)
        .single();

      if (searchError && searchError.code !== 'PGRST116') {
        console.error('タイマー検索エラー:', searchError);
        setError(searchError.message);
        return;
      }

      if (existingTimer) {
        setTimer(existingTimer);
        // 最後の更新から現在までの秒数を計算
        const lastUpdated = new Date(existingTimer.last_updated);
        const now = new Date();
        const elapsedSeconds = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000);
        setLocalSeconds(existingTimer.total_seconds + elapsedSeconds);
        setIsRunning(true);
      } else {
        // 新しいタイマーを作成
        const { data: newTimer, error: createError } = await supabase
          .from('couple_timers')
          .insert([{
            couple_id: couple.id,
            start_date: new Date().toISOString(),
            last_updated: new Date().toISOString(),
            total_seconds: 0,
            is_active: true,
          }])
          .select()
          .single();

        if (createError) {
          console.error('タイマー作成エラー:', createError);
          setError(createError.message);
          return;
        }

        setTimer(newTimer);
        setLocalSeconds(0);
        setIsRunning(true);
      }
    } catch (err: any) {
      console.error('タイマー処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [couple?.id]);

  // タイマーを開始
  const startTimer = useCallback(async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      setError(null);

      // 既存のタイマーを非アクティブにする
      if (timer) {
        await supabase
          .from('couple_timers')
          .update({ is_active: false })
          .eq('id', timer.id);
      }

      // 新しいタイマーを作成
      const { data: newTimer, error: createError } = await supabase
        .from('couple_timers')
        .insert([{
          couple_id: couple.id,
          start_date: new Date().toISOString(),
          last_updated: new Date().toISOString(),
          total_seconds: 0,
          is_active: true,
        }])
        .select()
        .single();

      if (createError) {
        console.error('タイマー開始エラー:', createError);
        setError(createError.message);
        return;
      }

      setTimer(newTimer);
      setLocalSeconds(0);
      setIsRunning(true);
    } catch (err: any) {
      console.error('タイマー開始処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [couple?.id, timer]);

  // タイマーを停止
  const stopTimer = useCallback(async () => {
    if (!timer) return;

    try {
      setLoading(true);
      setError(null);

      const { error: updateError } = await supabase
        .from('couple_timers')
        .update({
          is_active: false,
          last_updated: new Date().toISOString(),
          total_seconds: localSeconds,
        })
        .eq('id', timer.id);

      if (updateError) {
        console.error('タイマー停止エラー:', updateError);
        setError(updateError.message);
        return;
      }

      setIsRunning(false);
      setTimer(prev => prev ? { ...prev, is_active: false, total_seconds: localSeconds } : null);
    } catch (err: any) {
      console.error('タイマー停止処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timer, localSeconds]);

  // タイマーを更新（定期的に呼び出される）
  const updateTimer = useCallback(async () => {
    if (!timer || !isRunning) return;

    try {
      const now = new Date();
      const lastUpdated = new Date(timer.last_updated);
      const elapsedSeconds = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000);
      
      if (elapsedSeconds >= 60) { // 1分以上経過した場合のみDBを更新
        const { error: updateError } = await supabase
          .from('couple_timers')
          .update({
            last_updated: now.toISOString(),
            total_seconds: timer.total_seconds + elapsedSeconds,
          })
          .eq('id', timer.id);

        if (updateError) {
          console.error('タイマー更新エラー:', updateError);
          return;
        }

        setTimer(prev => prev ? {
          ...prev,
          last_updated: now.toISOString(),
          total_seconds: prev.total_seconds + elapsedSeconds,
        } : null);
      }
    } catch (err: any) {
      console.error('タイマー更新処理エラー:', err);
    }
  }, [timer, isRunning]);

  // タイマーをリセット
  const resetTimer = useCallback(async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      setError(null);

      // 既存のタイマーを非アクティブにする
      if (timer) {
        await supabase
          .from('couple_timers')
          .update({ is_active: false })
          .eq('id', timer.id);
      }

      // 新しいタイマーを作成
      const { data: newTimer, error: createError } = await supabase
        .from('couple_timers')
        .insert([{
          couple_id: couple.id,
          start_date: new Date().toISOString(),
          last_updated: new Date().toISOString(),
          total_seconds: 0,
          is_active: true,
        }])
        .select()
        .single();

      if (createError) {
        console.error('タイマーリセットエラー:', createError);
        setError(createError.message);
        return;
      }

      setTimer(newTimer);
      setLocalSeconds(0);
      setIsRunning(true);
    } catch (err: any) {
      console.error('タイマーリセット処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [couple?.id, timer]);

  // 初期化
  useEffect(() => {
    getOrCreateTimer();
  }, [getOrCreateTimer]);

  // 定期的な更新
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setLocalSeconds(prev => prev + 1);
    }, 1000);

    const updateInterval = setInterval(() => {
      updateTimer();
    }, 60000); // 1分ごとにDBを更新

    return () => {
      clearInterval(interval);
      clearInterval(updateInterval);
    };
  }, [isRunning, updateTimer]);

  // カウントダウン状態を計算
  const getCountdownState = useCallback(() => {
    const totalSeconds = localSeconds;
    const days = Math.floor(totalSeconds / (24 * 60 * 60));
    const hours = Math.floor((totalSeconds % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds };
  }, [localSeconds]);

  // 365日経過チェック
  const isGiftAvailable = useCallback(() => {
    const totalSeconds = localSeconds;
    const days = Math.floor(totalSeconds / (24 * 60 * 60));
    return days >= 365;
  }, [localSeconds]);

  return {
    timer,
    loading,
    error,
    isRunning,
    countdown: getCountdownState(),
    isGiftAvailable: isGiftAvailable(),
    startTimer,
    stopTimer,
    resetTimer,
    getOrCreateTimer,
  };
}







