import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { useMatching } from './useMatching';
import type { Database } from '@/lib/supabase';

type Message = Database['public']['Tables']['messages']['Row'];

export function useChat() {
  const { user } = useAuth();
  const { couple } = useMatching();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // メッセージを取得
  useEffect(() => {
    if (couple?.id) {
      fetchMessages();
      const unsubscribe = subscribeToMessages();
      
      // クリーンアップ関数を返す
      return () => {
        if (unsubscribe) {
          unsubscribe();
        }
      };
    }
  }, [couple?.id]);

  const fetchMessages = async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('couple_id', couple.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('メッセージ取得エラー:', error);
        setError(error.message);
        return;
      }

      setMessages(data || []);
    } catch (err: any) {
      console.error('メッセージ取得処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = () => {
    if (!couple?.id) return;

    console.log('🔔 メッセージ購読開始:', couple.id);

    const subscription = supabase
      .channel(`messages:couple_id=eq.${couple.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `couple_id=eq.${couple.id}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          console.log('📨 新しいメッセージ受信:', newMessage.id);
          setMessages(prev => {
            // 重複チェック
            const exists = prev.some(msg => msg.id === newMessage.id);
            if (exists) {
              console.log('⚠️ 重複メッセージをスキップ:', newMessage.id);
              return prev;
            }
            return [...prev, newMessage];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `couple_id=eq.${couple.id}`,
        },
        (payload) => {
          const updatedMessage = payload.new as Message;
          console.log('📝 メッセージ更新受信:', updatedMessage.id);
          setMessages(prev => 
            prev.map(msg => 
              msg.id === updatedMessage.id ? updatedMessage : msg
            )
          );
        }
      )
      .subscribe();

    return () => {
      console.log('🔕 メッセージ購読停止:', couple.id);
      subscription.unsubscribe();
    };
  };

  const sendMessage = async (content: string) => {
    if (!user?.id || !couple?.id || !content.trim()) {
      return { data: null, error: new Error('必要な情報が不足しています') };
    }

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([{
          couple_id: couple.id,
          sender_id: user.id,
          content: content.trim(),
        }])
        .select()
        .single();

      if (error) {
        console.error('メッセージ送信エラー:', error);
        setError(error.message);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (err: any) {
      console.error('メッセージ送信処理エラー:', err);
      setError(err.message);
      return { data: null, error: err };
    }
  };

  const markAsRead = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('id', messageId)
        .neq('sender_id', user?.id); // 自分のメッセージは既読にしない

      if (error) {
        console.error('既読マークエラー:', error);
      }
    } catch (err) {
      console.error('既読マーク処理エラー:', err);
    }
  };

  const getUnreadCount = () => {
    return messages.filter(msg => 
      msg.sender_id !== user?.id && !msg.is_read
    ).length;
  };

  return {
    messages,
    loading,
    error,
    sendMessage,
    markAsRead,
    getUnreadCount,
    refetch: fetchMessages,
  };
}