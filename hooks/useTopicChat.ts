import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { useMatching } from './useMatching';
import type { Database } from '@/lib/supabase';

type TopicChat = Database['public']['Tables']['topic_chats']['Row'];
type TopicChatMessage = Database['public']['Tables']['topic_chat_messages']['Row'] & {
  profiles?: {
    id: string;
    display_name: string | null;
    user_display_name: string | null;
    avatar_url: string | null;
  };
};
type TopicChatInsert = Database['public']['Tables']['topic_chats']['Insert'];
type TopicChatMessageInsert = Database['public']['Tables']['topic_chat_messages']['Insert'];

export function useTopicChat(topicId: string) {
  const { user } = useAuth();
  const { couple } = useMatching();
  const [topicChat, setTopicChat] = useState<TopicChat | null>(null);
  const [messages, setMessages] = useState<TopicChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileCache, setProfileCache] = useState<{ [key: string]: any }>({});

  // プロフィールキャッシュから取得またはDB取得
  const getProfile = async (userId: string) => {
    if (profileCache[userId]) {
      return profileCache[userId];
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, display_name, user_display_name, avatar_url')
        .eq('id', userId)
        .single();

      if (!error && profile) {
        setProfileCache(prev => ({ ...prev, [userId]: profile }));
        return profile;
      }
    } catch (err) {
      console.error('プロフィール取得エラー:', err);
    }
    return null;
  };

  // トピックチャットを取得または作成
  const getOrCreateTopicChat = async () => {
    if (!couple?.id || !topicId) return;

    try {
      setLoading(true);
      setError(null);

      // 既存のトピックチャットを検索
      const { data: existingChat, error: searchError } = await supabase
        .from('topic_chats')
        .select('*')
        .eq('topic_id', topicId)
        .eq('couple_id', couple.id)
        .single();

      if (searchError && searchError.code !== 'PGRST116') {
        console.error('トピックチャット検索エラー:', searchError);
        setError(searchError.message);
        return;
      }

      if (existingChat) {
        setTopicChat(existingChat);
        await fetchMessages(existingChat.id);
      } else {
        // 新しいトピックチャットを作成
        const { data: newChat, error: createError } = await supabase
          .from('topic_chats')
          .insert([{
            topic_id: topicId,
            couple_id: couple.id,
          }])
          .select()
          .single();

        if (createError) {
          console.error('トピックチャット作成エラー:', createError);
          setError(createError.message);
          return;
        }

        setTopicChat(newChat);
        setMessages([]);
      }
    } catch (err: any) {
      console.error('トピックチャット処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // メッセージを取得
  const fetchMessages = async (chatId: string) => {
    try {
      const { data, error } = await supabase
        .from('topic_chat_messages')
        .select(`
          *,
          profiles!topic_chat_messages_sender_id_fkey (
            id,
            display_name,
            user_display_name,
            avatar_url
          )
        `)
        .eq('topic_chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('メッセージ取得エラー:', error);
        setError(error.message);
        return;
      }

      // メッセージのプロフィール情報をキャッシュに保存
      if (data) {
        const profileMap: { [key: string]: any } = {};
        data.forEach(message => {
          if (message.profiles) {
            profileMap[message.profiles.id] = message.profiles;
          }
        });
        setProfileCache(prev => ({ ...prev, ...profileMap }));
      }
      
      setMessages(data || []);
    } catch (err: any) {
      console.error('メッセージ取得処理エラー:', err);
      setError(err.message);
    }
  };

  // メッセージを送信
  const sendMessage = async (content: string) => {
    if (!topicChat?.id || !user?.id || !content.trim()) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('topic_chat_messages')
        .insert([{
          topic_chat_id: topicChat.id,
          sender_id: user.id,
          content: content.trim(),
        }])
        .select(`
          *,
          profiles!topic_chat_messages_sender_id_fkey (
            id,
            display_name,
            user_display_name,
            avatar_url
          )
        `)
        .single();

      if (error) {
        console.error('メッセージ送信エラー:', error);
        setError(error.message);
        return;
      }

      // 送信したメッセージを即座にローカルに追加（プロフィール情報含む）
      setMessages(prev => [...prev, data]);
      return data;
    } catch (err: any) {
      console.error('メッセージ送信処理エラー:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // メッセージを既読にする
  const markAsRead = async (messageId: string) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('topic_chat_messages')
        .update({ is_read: true })
        .eq('id', messageId)
        .neq('sender_id', user.id);

      if (error) {
        console.error('既読更新エラー:', error);
      }
    } catch (err: any) {
      console.error('既読更新処理エラー:', err);
    }
  };

  // リアルタイム更新を設定
  useEffect(() => {
    if (!topicChat?.id) return;

    console.log('🔔 トピックチャット購読開始:', topicChat.id);

    const channel = supabase
      .channel(`topic_chat_${topicChat.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'topic_chat_messages',
          filter: `topic_chat_id=eq.${topicChat.id}`,
        },
        async (payload) => {
          const newMessage = payload.new as TopicChatMessage;
          console.log('📨 新しいトピックメッセージ受信:', newMessage.id);
          
          // 自分のメッセージは既にローカル更新されているのでスキップ
          if (newMessage.sender_id === user?.id) {
            console.log('⚠️ 自分のメッセージをスキップ:', newMessage.id);
            return;
          }
          
          // 重複チェック
          setMessages(prev => {
            const exists = prev.some(msg => msg.id === newMessage.id);
            if (exists) {
              console.log('⚠️ 重複メッセージをスキップ:', newMessage.id);
              return prev;
            }
            
            // 相手のメッセージのプロフィール情報をキャッシュから取得
            const addMessageWithProfile = async () => {
              const profile = await getProfile(newMessage.sender_id);
              const messageWithProfile = {
                ...newMessage,
                profiles: profile
              };
              
              setMessages(prevMessages => [...prevMessages, messageWithProfile]);
            };
            
            addMessageWithProfile();
            return prev;
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'topic_chat_messages',
          filter: `topic_chat_id=eq.${topicChat.id}`,
        },
        (payload) => {
          const updatedMessage = payload.new as TopicChatMessage;
          console.log('📝 トピックメッセージ更新受信:', updatedMessage.id);
          setMessages(prev => 
            prev.map(msg => 
              msg.id === updatedMessage.id ? updatedMessage : msg
            )
          );
        }
      )
      .subscribe();

    return () => {
      console.log('🔕 トピックチャット購読停止:', topicChat.id);
      supabase.removeChannel(channel);
    };
  }, [topicChat?.id]);

  // 初期化
  useEffect(() => {
    if (topicId && couple?.id) {
      getOrCreateTopicChat();
    }
  }, [topicId, couple?.id]);

  return {
    topicChat,
    messages,
    loading,
    error,
    sendMessage,
    markAsRead,
    getOrCreateTopicChat,
  };
}
