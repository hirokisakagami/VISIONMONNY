import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { Send, ArrowLeft, Heart } from 'lucide-react-native';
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
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useTopicChat } from '@/hooks/useTopicChat';
import { useDiscussionTopics } from '@/hooks/useDiscussionTopics';
import { useProfile } from '@/hooks/useProfile';

export default function TopicChatScreen() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const { user } = useAuth();
  const { topics } = useDiscussionTopics();
  const { profile } = useProfile();
  const { messages, loading, sendMessage, markAsRead } = useTopicChat(topicId || '');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // アニメーション用
  const heartBeat = useSharedValue(1);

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
  }, []);

  // トピック情報を取得
  const topic = topics.find(t => t.id === topicId);

  // メッセージ送信
  const handleSendMessage = async () => {
    if (!messageText.trim() || isSending) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const messageToSend = messageText.trim();
    setMessageText('');
    setIsSending(true);
    
    try {
      await sendMessage(messageToSend);
    } catch (error) {
      console.error('メッセージ送信エラー:', error);
      Alert.alert('エラー', 'メッセージの送信に失敗しました');
      // エラーが発生した場合は、メッセージを復元
      setMessageText(messageToSend);
    } finally {
      setIsSending(false);
    }
  };

  // メッセージを既読にする
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.sender_id !== user?.id && !lastMessage.is_read) {
        markAsRead(lastMessage.id);
      }
    }
  }, [messages, user?.id]);

  // スクロールを最下部に移動
  useEffect(() => {
    if (scrollViewRef.current && messages.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return '今日';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return '昨日';
    } else {
      return date.toLocaleDateString('ja-JP');
    }
  };

  const renderMessage = (message: any, index: number) => {
    const isMyMessage = message.sender_id === user?.id;
    // 最新のメッセージ（最後の3件）は遅延なし、それ以外は短縮された遅延
    const isRecentMessage = index >= messages.length - 3;
    const delay = isRecentMessage ? 0 : Math.min(index * 15, 150);
    const showDateSeparator = index === 0 || 
      formatDate(message.created_at) !== formatDate(messages[index - 1]?.created_at);

    return (
      <View key={`${message.id}-${message.created_at}`}>
        {showDateSeparator && (
          <Animated.View entering={FadeInUp.delay(delay).duration(200)} style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>
              {formatDate(message.created_at)}
            </Text>
          </Animated.View>
        )}
        
        <Animated.View
          entering={isMyMessage 
            ? FadeInRight.delay(delay).duration(300) 
            : FadeInLeft.delay(delay).duration(300)
          }
          style={[
            styles.messageContainer,
            isMyMessage ? styles.myMessageContainer : styles.partnerMessageContainer
          ]}
        >
          {!isMyMessage && (
            <View style={styles.partnerAvatar}>
              {message.profiles?.avatar_url ? (
                <Image 
                  source={{ uri: message.profiles.avatar_url }} 
                  style={styles.partnerAvatarImage}
                />
              ) : (
                <Heart color="#ff6b6b" size={16} fill="#ff6b6b" />
              )}
            </View>
          )}
          
          <View style={styles.messageGroup}>
            <View style={[
              styles.messageBubble,
              isMyMessage ? styles.myMessageBubble : styles.partnerMessageBubble
            ]}>
              <Text style={[
                styles.messageText,
                isMyMessage ? styles.myMessageText : styles.partnerMessageText
              ]}>
                {message.content}
              </Text>
              {isMyMessage && (
                <View style={styles.messageFooter}>
                  <View style={styles.timeReadContainer}>
                    <Text style={[styles.messageTime, styles.myMessageTime]}>
                      {formatTime(message.created_at)}
                    </Text>
                    <Text style={styles.readStatus}>
                      {message.is_read ? '既読' : '未読'}
                    </Text>
                  </View>
                </View>
              )}
              {!isMyMessage && (
                <View style={styles.messageFooter}>
                  <View style={styles.timeReadContainer}>
                    <Text style={[styles.messageTime, styles.partnerMessageTime]}>
                      {formatTime(message.created_at)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
            
            {!isMyMessage && (
              <View style={styles.partnerReadStatus}>
                <Text style={styles.partnerReadText}>
                  {message.is_read ? '既読' : ''}
                </Text>
              </View>
            )}
          </View>

          {isMyMessage && (
            <View style={styles.myAvatar}>
              {message.profiles?.avatar_url ? (
                <Image 
                  source={{ uri: message.profiles.avatar_url }} 
                  style={styles.myAvatarImage}
                />
              ) : (
                <Text style={styles.myAvatarText}>
                  {message.profiles?.display_name?.charAt(0) || 'あ'}
                </Text>
              )}
            </View>
          )}
        </Animated.View>
      </View>
    );
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  if (!topic) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>トピックが見つかりません</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft color="#deb887" size={24} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{topic.title}</Text>
          <Text style={styles.headerSubtitle}>
            {topic.description}
          </Text>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Animated.View style={[styles.emptyIcon, heartAnimatedStyle]}>
                <Heart color="#deb887" size={48} />
              </Animated.View>
              <Text style={styles.emptyTitle}>話し合いを始めましょう</Text>
              <Text style={styles.emptySubtitle}>
                {topic.title}について、パートナーと深く話し合ってみてください
              </Text>
            </View>
          ) : (
            messages.map(renderMessage)
          )}
        </ScrollView>

        {/* Message Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={messageText}
            onChangeText={setMessageText}
            placeholder="メッセージを入力..."
            placeholderTextColor="#999"
            multiline
            maxLength={1000}
            editable={!isSending}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!messageText.trim() || isSending) && styles.sendButtonDisabled
            ]}
            onPress={handleSendMessage}
            disabled={!messageText.trim() || isSending}
          >
            <Send 
              color={messageText.trim() && !isSending ? "white" : "#ccc"} 
              size={20} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e5e9',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    marginBottom: 16,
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
    lineHeight: 24,
    paddingHorizontal: 32,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 12,
  },
  dateSeparatorText: {
    fontSize: 14,
    color: '#999',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 4,
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  partnerMessageContainer: {
    justifyContent: 'flex-start',
  },
  partnerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ffebeb',
    overflow: 'hidden',
  },
  partnerAvatarImage: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  myAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#deb887',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    overflow: 'hidden',
  },
  myAvatarImage: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  myAvatarText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  messageBubble: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  myMessageBubble: {
    backgroundColor: '#deb887',
    borderBottomRightRadius: 4,
  },
  partnerMessageBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  messageGroup: {
    maxWidth: '75%',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  myMessageText: {
    color: 'white',
  },
  partnerMessageText: {
    color: '#333',
  },
  messageFooter: {
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    marginTop: 2,
  },
  timeReadContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  messageTime: {
    fontSize: 12,
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  partnerMessageTime: {
    color: '#999',
  },
  readStatus: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  partnerReadStatus: {
    alignItems: 'flex-start',
    paddingTop: 1,
    minHeight: 14,
  },
  partnerReadText: {
    fontSize: 10,
    color: '#999',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 90, // タブバーの高さ分のスペースを確保
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e1e5e9',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    backgroundColor: '#f8fafb',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#deb887',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
});
