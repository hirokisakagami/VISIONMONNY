import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { useMatching } from './useMatching';
import type { Database } from '@/lib/supabase';

type TopicChat = Database['public']['Tables']['topic_chats']['Row'];
type TopicChatMessage = Database['public']['Tables']['topic_chat_messages']['Row'];
type DiscussionTopic = Database['public']['Tables']['discussion_topics']['Row'];

export interface TopicChatListItem {
  topic_chat: TopicChat;
  topic: DiscussionTopic & {
    profiles?: {
      id: string;
      display_name: string | null;
      user_display_name: string | null;
    };
  };
  last_message?: TopicChatMessage & {
    profiles?: {
      id: string;
      display_name: string | null;
      user_display_name: string | null;
    };
  };
  unread_count: number;
  message_count: number;
}

export function useTopicChatList() {
  const { user } = useAuth();
  const { couple } = useMatching();
  const [chatList, setChatList] = useState<TopicChatListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchTopicChatList = async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      setError(null);

      // トピックチャット一覧を取得（最新の20件のみ）
      const { data, error } = await supabase
        .from('topic_chats')
        .select(`
          *,
          topic:discussion_topics!topic_chats_topic_id_fkey (
            *,
            profiles!discussion_topics_created_by_fkey (
              id,
              display_name,
              user_display_name
            )
          )
        `)
        .eq('couple_id', couple.id)
        .order('updated_at', { ascending: false })
        .limit(20);

      // さらに多くのデータがあるかチェック
      const { count } = await supabase
        .from('topic_chats')
        .select('*', { count: 'exact', head: true })
        .eq('couple_id', couple.id);

      setHasMore((count || 0) > 20);

      if (error) {
        console.error('トピックチャット一覧取得エラー:', error);
        setError(error.message);
        return;
      }

      // 各トピックチャットのメッセージ情報を取得
      const chatListWithMessages = await Promise.all(
        data?.map(async (chat) => {
          // 最新メッセージを取得（sender条件なし）
          const { data: lastMessageData } = await supabase
            .from('topic_chat_messages')
            .select(`
              *,
              profiles!topic_chat_messages_sender_id_fkey (
                id,
                display_name,
                user_display_name
              )
            `)
            .eq('topic_chat_id', chat.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          // 未読数を取得（sender != 自分 の条件）
          const { count: unreadCount } = await supabase
            .from('topic_chat_messages')
            .select('*', { count: 'exact', head: true })
            .eq('topic_chat_id', chat.id)
            .neq('sender_id', user?.id)
            .eq('is_read', false);

          // 総メッセージ数を取得
          const { count: messageCount } = await supabase
            .from('topic_chat_messages')
            .select('*', { count: 'exact', head: true })
            .eq('topic_chat_id', chat.id);

          return {
            topic_chat: chat,
            topic: chat.topic as any,
            last_message: lastMessageData || undefined,
            unread_count: unreadCount || 0,
            message_count: messageCount || 0,
          };
        }) || []
      );

      // ソート（未読数順、最新メッセージ順）
      const sortedChatList = chatListWithMessages.sort((a, b) => {
        const aLastMessageTime = new Date(a.last_message?.created_at || 0).getTime();
        const bLastMessageTime = new Date(b.last_message?.created_at || 0).getTime();
        
        if (a.unread_count !== b.unread_count) {
          return b.unread_count - a.unread_count;
        }
        return bLastMessageTime - aLastMessageTime;
      });

       setChatList(sortedChatList);
    } catch (err: any) {
      console.error('トピックチャット一覧取得処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // リアルタイム更新を設定
  useEffect(() => {
    if (!couple?.id) return;

    const channel = supabase
      .channel(`topic_chat_list_${couple.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'topic_chat_messages',
          filter: chatList.length > 0 ? `topic_chat_id=in.(${chatList.map(chat => chat.topic_chat.id).join(',')})` : undefined,
        },
        (payload) => {
          // 新しいメッセージが追加されたら該当チャットのみ更新
          updateChatWithNewMessage(payload.new as any);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'topic_chat_messages',
          filter: chatList.length > 0 ? `topic_chat_id=in.(${chatList.map(chat => chat.topic_chat.id).join(',')})` : undefined,
        },
        (payload) => {
          // メッセージが更新されたら該当チャットのみ更新
          updateChatWithNewMessage(payload.new as any);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'topic_chats',
          filter: `couple_id=eq.${couple.id}`,
        },
        (payload) => {
          // 新しいトピックチャットが作成されたら追加
          addNewTopicChat(payload.new as any);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [couple?.id, chatList]);

  // 初期化
  useEffect(() => {
    if (couple?.id) {
      fetchTopicChatList();
    }
  }, [couple?.id]);

  // 新しいメッセージでチャットを更新
  const updateChatWithNewMessage = async (newMessage: any) => {
    if (!user?.id) return;

    try {
      // 該当するチャットの最新情報を取得
      const { data, error } = await supabase
        .from('topic_chats')
        .select(`
          *,
          topic:discussion_topics!topic_chats_topic_id_fkey (
            *,
            profiles!discussion_topics_created_by_fkey (
              id,
              display_name,
              user_display_name
            )
          )
        `)
        .eq('id', newMessage.topic_chat_id)
        .single();

      if (error || !data) return;

      // 最新メッセージを取得（sender条件なし）
      const { data: lastMessageData } = await supabase
        .from('topic_chat_messages')
        .select(`
          *,
          profiles!topic_chat_messages_sender_id_fkey (
            id,
            display_name,
            user_display_name
          )
        `)
        .eq('topic_chat_id', newMessage.topic_chat_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 未読数を取得（sender != 自分 の条件）
      const { count: unreadCount } = await supabase
        .from('topic_chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('topic_chat_id', newMessage.topic_chat_id)
        .neq('sender_id', user?.id)
        .eq('is_read', false);

      // 総メッセージ数を取得
      const { count: messageCount } = await supabase
        .from('topic_chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('topic_chat_id', newMessage.topic_chat_id);

      const updatedChat: TopicChatListItem = {
        topic_chat: data,
        topic: data.topic as any,
        last_message: lastMessageData || undefined,
        unread_count: unreadCount || 0,
        message_count: messageCount || 0,
      };

      setChatList(prev => {
        const existingIndex = prev.findIndex(chat => chat.topic_chat.id === newMessage.topic_chat_id);
        if (existingIndex >= 0) {
          // 既存のチャットを更新
          const newList = [...prev];
          newList[existingIndex] = updatedChat;
          // 未読数順、最新メッセージ順でソート
          return newList.sort((a, b) => {
            const aLastMessageTime = new Date(a.last_message?.created_at || 0).getTime();
            const bLastMessageTime = new Date(b.last_message?.created_at || 0).getTime();
            
            if (a.unread_count !== b.unread_count) {
              return b.unread_count - a.unread_count;
            }
            return bLastMessageTime - aLastMessageTime;
          });
        }
        return prev;
      });
    } catch (err) {
      console.error('チャット更新エラー:', err);
    }
  };

  // 新しいトピックチャットを追加
  const addNewTopicChat = async (newTopicChat: any) => {
    if (!user?.id) return;

    try {
      // 新しいチャットの詳細情報を取得
      const { data, error } = await supabase
        .from('topic_chats')
        .select(`
          *,
          topic:discussion_topics!topic_chats_topic_id_fkey (
            *,
            profiles!discussion_topics_created_by_fkey (
              id,
              display_name,
              user_display_name
            )
          )
        `)
        .eq('id', newTopicChat.id)
        .single();

      if (error || !data) return;

      // 最新メッセージを取得（sender条件なし）
      const { data: lastMessageData } = await supabase
        .from('topic_chat_messages')
        .select(`
          *,
          profiles!topic_chat_messages_sender_id_fkey (
            id,
            display_name,
            user_display_name
          )
        `)
        .eq('topic_chat_id', newTopicChat.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 未読数を取得（sender != 自分 の条件）
      const { count: unreadCount } = await supabase
        .from('topic_chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('topic_chat_id', newTopicChat.id)
        .neq('sender_id', user?.id)
        .eq('is_read', false);

      // 総メッセージ数を取得
      const { count: messageCount } = await supabase
        .from('topic_chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('topic_chat_id', newTopicChat.id);

      const newChat: TopicChatListItem = {
        topic_chat: data,
        topic: data.topic as any,
        last_message: lastMessageData || undefined,
        unread_count: unreadCount || 0,
        message_count: messageCount || 0,
      };

      setChatList(prev => {
        // 重複チェック
        const exists = prev.some(chat => chat.topic_chat.id === newChat.topic_chat.id);
        if (exists) return prev;

        // 新しいチャットを先頭に追加
        const newList = [newChat, ...prev];
        // 未読数順、最新メッセージ順でソート
        return newList.sort((a, b) => {
          const aLastMessageTime = new Date(a.last_message?.created_at || 0).getTime();
          const bLastMessageTime = new Date(b.last_message?.created_at || 0).getTime();
          
          if (a.unread_count !== b.unread_count) {
            return b.unread_count - a.unread_count;
          }
          return bLastMessageTime - aLastMessageTime;
        });
      });
    } catch (err) {
      console.error('新しいチャット追加エラー:', err);
    }
  };

  const loadMoreChats = async () => {
    if (!couple?.id || loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);

      const { data, error } = await supabase
        .from('topic_chats')
        .select(`
          *,
          topic:discussion_topics!topic_chats_topic_id_fkey (
            *,
            profiles!discussion_topics_created_by_fkey (
              id,
              display_name,
              user_display_name
            )
          )
        `)
        .eq('couple_id', couple.id)
        .order('updated_at', { ascending: false })
        .range(chatList.length, chatList.length + 19);

      if (error) {
        console.error('追加トークルーム取得エラー:', error);
        return;
      }

      if (data && data.length > 0) {
        // 各トピックチャットのメッセージ情報を取得
        const newChatList = await Promise.all(
          data.map(async (chat) => {
            // 最新メッセージを取得（sender条件なし）
            const { data: lastMessageData } = await supabase
              .from('topic_chat_messages')
              .select(`
                *,
                profiles!topic_chat_messages_sender_id_fkey (
                  id,
                  display_name,
                  user_display_name
                )
              `)
              .eq('topic_chat_id', chat.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .single();

            // 未読数を取得（sender != 自分 の条件）
            const { count: unreadCount } = await supabase
              .from('topic_chat_messages')
              .select('*', { count: 'exact', head: true })
              .eq('topic_chat_id', chat.id)
              .neq('sender_id', user?.id)
              .eq('is_read', false);

            // 総メッセージ数を取得
            const { count: messageCount } = await supabase
              .from('topic_chat_messages')
              .select('*', { count: 'exact', head: true })
              .eq('topic_chat_id', chat.id);

            return {
              topic_chat: chat,
              topic: chat.topic as any,
              last_message: lastMessageData || undefined,
              unread_count: unreadCount || 0,
              message_count: messageCount || 0,
            };
          })
        );

        // ソート（未読数順、最新メッセージ順）
        const sortedNewChatList = newChatList.sort((a, b) => {
          const aLastMessageTime = new Date(a.last_message?.created_at || 0).getTime();
          const bLastMessageTime = new Date(b.last_message?.created_at || 0).getTime();
          
          if (a.unread_count !== b.unread_count) {
            return b.unread_count - a.unread_count;
          }
          return bLastMessageTime - aLastMessageTime;
        });

        setChatList(prev => {
          const existingIds = new Set(prev.map(chat => chat.topic_chat.id));
          const uniqueNewChats = sortedNewChatList.filter(chat => !existingIds.has(chat.topic_chat.id));
          return [...prev, ...uniqueNewChats];
        });
        setHasMore(data.length === 20);
      } else {
        setHasMore(false);
      }
    } catch (err: any) {
      console.error('追加トークルーム取得処理エラー:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    chatList,
    loading,
    error,
    hasMore,
    loadingMore,
    fetchTopicChatList,
    loadMoreChats,
  };
}
