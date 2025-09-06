import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { useMatching } from './useMatching';
import type { Database } from '@/lib/supabase';

type DiscussionTopic = Database['public']['Tables']['discussion_topics']['Row'];
type DiscussionTopicInsert = Database['public']['Tables']['discussion_topics']['Insert'];
type DiscussionTopicUpdate = Database['public']['Tables']['discussion_topics']['Update'];

export function useDiscussionTopics() {
  const { user } = useAuth();
  const { couple } = useMatching();
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // カップルが変更されたらトピックを再取得
  useEffect(() => {
    if (couple?.id) {
      fetchTopics();
    }
  }, [couple]);

  const fetchTopics = async () => {
    if (!couple?.id) return;

    try {
      setLoading(true);
      setError(null);

             const { data, error } = await supabase
         .from('discussion_topics')
         .select(`
           *,
           profiles!discussion_topics_created_by_fkey (
             id,
             display_name,
             user_display_name
           )
         `)
         .eq('couple_id', couple.id)
         .order('created_at', { ascending: false });

      if (error) {
        console.error('トピック取得エラー:', error);
        setError(error.message);
        return;
      }

      setTopics(data || []);
    } catch (err: any) {
      console.error('トピック取得処理エラー:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createTopic = async (topicData: Omit<DiscussionTopicInsert, 'created_by' | 'couple_id'>) => {
    if (!user?.id || !couple?.id) {
      throw new Error('ユーザーまたはカップル情報が不足しています');
    }

    try {
      setLoading(true);
      setError(null);

             const { data, error } = await supabase
         .from('discussion_topics')
         .insert([{
           ...topicData,
           created_by: user.id,
           couple_id: couple.id,
         }])
         .select(`
           *,
           profiles!discussion_topics_created_by_fkey (
             id,
             display_name,
             user_display_name
           )
         `)
         .single();

      if (error) {
        console.error('トピック作成エラー:', error);
        throw error;
      }

      setTopics(prev => [data, ...prev]);
      return data;
    } catch (err: any) {
      console.error('トピック作成処理エラー:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateTopic = async (id: string, updates: DiscussionTopicUpdate) => {
    try {
      setLoading(true);
      setError(null);

             const { data, error } = await supabase
         .from('discussion_topics')
         .update(updates)
         .eq('id', id)
         .select(`
           *,
           profiles!discussion_topics_created_by_fkey (
             id,
             display_name,
             user_display_name
           )
         `)
         .single();

      if (error) {
        console.error('トピック更新エラー:', error);
        throw error;
      }

      setTopics(prev => prev.map(topic => topic.id === id ? data : topic));
      return data;
    } catch (err: any) {
      console.error('トピック更新処理エラー:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteTopic = async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      const { error } = await supabase
        .from('discussion_topics')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('トピック削除エラー:', error);
        throw error;
      }

      setTopics(prev => prev.filter(topic => topic.id !== id));
    } catch (err: any) {
      console.error('トピック削除処理エラー:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const toggleTopicCompletion = async (id: string) => {
    const topic = topics.find(t => t.id === id);
    if (!topic) return;

    const updates: DiscussionTopicUpdate = {
      is_completed: !topic.is_completed,
      last_discussed: topic.is_completed ? null : new Date().toISOString(),
    };

    await updateTopic(id, updates);
  };

  return {
    topics,
    loading,
    error,
    createTopic,
    updateTopic,
    deleteTopic,
    toggleTopicCompletion,
    fetchTopics,
  };
}
