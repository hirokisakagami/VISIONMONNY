import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { MessageCircle, Heart, Clock, ArrowRight, Plus } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/hooks/useAuth';
import { useTopicChatList, TopicChatListItem } from '@/hooks/useTopicChatList';
import { useMatching } from '@/hooks/useMatching';
import { router } from 'expo-router';

export default function ChatScreen() {
  const { user } = useAuth();
  const { isMatched } = useMatching();
  const { chatList, loading, error, hasMore, loadingMore, loadMoreChats } = useTopicChatList();

  // アニメーション用
  const heartBeat = useSharedValue(1);
  const sparkleRotation = useSharedValue(0);

  useEffect(() => {
    // マッチングしていない場合はマッチング画面に戻る
    if (!isMatched) {
      router.replace('/(main)/matching');
      return;
    }
  }, [isMatched]);

  useEffect(() => {
    // ハートビート
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );

    // キラキラ回転
    sparkleRotation.value = withRepeat(
      withTiming(360, { duration: 3000 }),
      -1,
      false
    );
  }, []);

  const handleChatPress = (chatItem: TopicChatListItem) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    router.push(`/(main)/topic-chat?topicId=${chatItem.topic.id}`);
  };

  const handleCreateNewChat = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    router.push('/(main)/discuss');
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return '今';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}時間前`;
    } else if (diffInHours < 48) {
      return '昨日';
    } else {
      return date.toLocaleDateString('ja-JP', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'relationship': return <Heart color="#ff6b6b" size={16} />;
      case 'future': return <MessageCircle color="#4ecdc4" size={16} />;
      case 'values': return <MessageCircle color="#feca57" size={16} />;
      case 'daily': return <MessageCircle color="#96ceb4" size={16} />;
      default: return <MessageCircle color="#666" size={16} />;
    }
  };

  const renderChatItem = (chatItem: TopicChatListItem, index: number) => {
    const delay = index * 100;

    return (
      <Animated.View 
        key={`${chatItem.topic_chat.id}-${chatItem.topic.id}-${index}`}
        entering={FadeInUp.delay(delay)}
      >
        <TouchableOpacity
          style={styles.chatItem}
          onPress={() => handleChatPress(chatItem)}
        >
          <View style={styles.chatAvatar}>
            {getCategoryIcon(chatItem.topic.category)}
          </View>
          
          <View style={styles.chatContent}>
            <View style={styles.chatHeader}>
              <Text style={styles.chatTitle} numberOfLines={1}>
                {chatItem.topic.title}
              </Text>
              {chatItem.last_message && (
                <Text style={styles.chatTime}>
                  {formatTime(chatItem.last_message.created_at)}
                </Text>
              )}
            </View>
            
            <View style={styles.chatPreview}>
              <Text style={styles.chatLastMessage} numberOfLines={2}>
                {chatItem.last_message?.content || 'まだメッセージがありません'}
              </Text>
              
              <View style={styles.chatMeta}>
                {chatItem.unread_count > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadCount}>
                      {chatItem.unread_count > 99 ? '99+' : chatItem.unread_count}
                    </Text>
                  </View>
                )}
                <Text style={styles.messageCount}>
                  {chatItem.message_count}件
                </Text>
              </View>
            </View>
          </View>
          
          <View style={styles.chatArrow}>
            <ArrowRight color="#ccc" size={16} />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  if (!isMatched) {
    return null; // リダイレクト中
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.headerContainer}>
            <View style={styles.headerCard}>
              <Animated.View style={[styles.headerIcon, heartAnimatedStyle]}>
                <MessageCircle color="#deb887" size={32} />
              </Animated.View>
              <Text style={styles.headerTitle}>チャット</Text>
              <Text style={styles.headerSubtitle}>
                パートナーとの話し合い履歴
              </Text>
            </View>
          </Animated.View>

          {/* Create New Chat */}
          <Animated.View entering={FadeInUp.delay(400)} style={styles.createChatContainer}>
            <TouchableOpacity
              style={styles.createChatButton}
              onPress={handleCreateNewChat}
            >
              <View style={styles.createChatIcon}>
                <Animated.View style={sparkleAnimatedStyle}>
                  <Plus color="white" size={24} />
                </Animated.View>
              </View>
              <View style={styles.createChatContent}>
                <Text style={styles.createChatTitle}>新しい話し合いを始める</Text>
                <Text style={styles.createChatDescription}>
                  トピックを選択してパートナーと話し合いましょう
                </Text>
              </View>
              <View style={styles.createChatArrow}>
                <ArrowRight color="#deb887" size={20} />
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* Chat List */}
          <Animated.View entering={FadeInUp.delay(600)} style={styles.chatListContainer}>
            <View style={styles.chatListHeader}>
              <Text style={styles.chatListTitle}>
                話し合い履歴 ({chatList.length})
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>読み込み中...</Text>
              </View>
            ) : chatList.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Animated.View style={[styles.emptyIcon, heartAnimatedStyle]}>
                  <MessageCircle color="#deb887" size={48} />
                </Animated.View>
                <Text style={styles.emptyTitle}>まだ話し合いがありません</Text>
                <Text style={styles.emptySubtitle}>
                  トピックを選択してパートナーと話し合いを始めましょう
                </Text>
              </View>
                         ) : (
               <View style={styles.chatList}>
                 {chatList.map(renderChatItem)}
                 
                 {hasMore && (
                   <TouchableOpacity
                     style={styles.loadMoreButton}
                     onPress={loadMoreChats}
                     disabled={loadingMore}
                   >
                     <Text style={styles.loadMoreText}>
                       {loadingMore ? '読み込み中...' : 'もっと見る'}
                     </Text>
                   </TouchableOpacity>
                 )}
               </View>
             )}
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafb',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 32,
  },
  headerCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(222, 184, 135, 0.2)',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  createChatContainer: {
    marginBottom: 32,
  },
  createChatButton: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(222, 184, 135, 0.3)',
  },
  createChatIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#deb887',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  createChatContent: {
    flex: 1,
  },
  createChatTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  createChatDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  createChatArrow: {
    marginLeft: 12,
  },
  chatListContainer: {
    marginBottom: 40,
  },
  chatListHeader: {
    marginBottom: 16,
  },
  chatListTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 32,
  },
  chatList: {
    gap: 12,
  },
  chatItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  chatAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  chatContent: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  chatTime: {
    fontSize: 12,
    color: '#999',
  },
  chatPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  chatLastMessage: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    marginRight: 8,
    lineHeight: 18,
  },
  chatMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  unreadBadge: {
    backgroundColor: '#ff6b6b',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  messageCount: {
    fontSize: 12,
    color: '#999',
  },
  chatArrow: {
    marginLeft: 12,
  },
  loadMoreButton: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  loadMoreText: {
    fontSize: 16,
    color: '#deb887',
    fontWeight: '600',
  },
});