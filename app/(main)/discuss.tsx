import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Platform,
  Alert,
  Modal,
  KeyboardAvoidingView,
} from 'react-native';
import { MessageCircle, Send, Users, Heart, Sparkles, Plus, Calendar, Clock, Trash2, CheckCircle, Edit3 } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/hooks/useAuth';
import { useDiscussionTopics } from '@/hooks/useDiscussionTopics';
import { useMatching } from '@/hooks/useMatching';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OpenAI from 'openai';

const { width: screenWidth } = Dimensions.get('window');

type DiscussionTopic = {
  id: string;
  title: string;
  description: string;
  category: string;
  created_by: string;
  couple_id: string;
  is_completed: boolean;
  last_discussed: string | null;
  created_at: string | null;
  updated_at: string | null;
  profiles?: {
    id: string;
    display_name: string | null;
    nickname: string | null;
  };
};

export default function DiscussScreen() {
  const { user } = useAuth();
  const { topics, loading, createTopic, deleteTopic, toggleTopicCompletion, updateTopic } = useDiscussionTopics();
  const { isMatched } = useMatching();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customTopic, setCustomTopic] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [lastChatMessages, setLastChatMessages] = useState<any[]>([]);
  const [editingTopic, setEditingTopic] = useState<DiscussionTopic | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('values');
  const [showEditModal, setShowEditModal] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // アニメーション用
  const heartBeat = useSharedValue(1);
  const sparkleRotation = useSharedValue(0);

  // AIチャットのメッセージを保存（分析用）
  useEffect(() => {
    const loadAiChatMessages = async () => {
      try {
        const chatData = await AsyncStorage.getItem('aiChatMessages');
        if (chatData) {
          const messages = JSON.parse(chatData);
          setLastChatMessages(messages);
          console.log('✅ AIチャットメッセージ読み込み完了:', messages.length);
        }
      } catch (error) {
        console.error('❌ AIチャットメッセージ読み込みエラー:', error);
      }
    };
    
    loadAiChatMessages();
  }, []);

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

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'relationship': return <Heart color="#ff6b6b" size={20} />;
      case 'future': return <Sparkles color="#4ecdc4" size={20} />;
      case 'values': return <Users color="#feca57" size={20} />;
      case 'daily': return <Calendar color="#96ceb4" size={20} />;
      default: return <MessageCircle color="#666" size={20} />;
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case 'relationship': return '関係性';
      case 'future': return '将来';
      case 'values': return '価値観';
      case 'daily': return '日常';
      default: return 'すべて';
    }
  };

  const filteredTopics = selectedCategory === 'all' 
    ? topics 
    : topics.filter(topic => topic.category === selectedCategory);

  const handleTopicPress = (topic: DiscussionTopic) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    router.push(`/(main)/topic-chat?topicId=${topic.id}`);
  };

  const handleAddCustomTopic = () => {
    setIsCreatingNew(true);
    setEditTitle('');
    setEditDescription('');
    setEditCategory('values');
    setShowEditModal(true);
  };

  const handleDeleteTopic = (topic: DiscussionTopic) => {
    Alert.alert(
      'トピック削除',
      `「${topic.title}」を削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTopic(topic.id);
              Alert.alert('削除完了', 'トピックを削除しました');
            } catch (error) {
              console.error('トピック削除エラー:', error);
              Alert.alert('エラー', 'トピックの削除に失敗しました');
            }
          },
        },
      ]
    );
  };

  const handleToggleCompletion = async (topic: DiscussionTopic) => {
    try {
      await toggleTopicCompletion(topic.id);
    } catch (error) {
      console.error('トピック更新エラー:', error);
      Alert.alert('エラー', 'トピックの更新に失敗しました');
    }
  };

  const handleEditTopic = (topic: DiscussionTopic) => {
    setEditingTopic(topic);
    setIsCreatingNew(false);
    setEditTitle(topic.title);
    setEditDescription(topic.description);
    setEditCategory(topic.category);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim() || !editDescription.trim()) {
      Alert.alert('エラー', 'タイトルと説明を入力してください');
      return;
    }

    try {
      if (isCreatingNew) {
        // 新規作成
        await createTopic({
          title: editTitle.trim(),
          description: editDescription.trim(),
          category: editCategory,
        });

        setShowEditModal(false);
        setIsCreatingNew(false);
        setEditTitle('');
        setEditDescription('');
        setEditCategory('values');

        Alert.alert(
          '✨ トピック追加完了！',
          `「${editTitle.trim()}」をトピックに追加しました。\n\nパートナーと一緒に話し合ってみてください！`
        );
      } else {
        // 編集
        if (!editingTopic) return;
        
        await updateTopic(editingTopic.id, {
          title: editTitle.trim(),
          description: editDescription.trim(),
          category: editCategory,
        });

        setShowEditModal(false);
        setEditingTopic(null);
        setEditTitle('');
        setEditDescription('');
        setEditCategory('values');

        Alert.alert('更新完了', 'トピックを更新しました');
      }
    } catch (error) {
      console.error('トピック処理エラー:', error);
      Alert.alert('エラー', isCreatingNew ? 'トピックの作成に失敗しました' : 'トピックの更新に失敗しました');
    }
  };

  const handleCancelEdit = () => {
    setShowEditModal(false);
    setEditingTopic(null);
    setIsCreatingNew(false);
    setEditTitle('');
    setEditDescription('');
    setEditCategory('values');
  };

  const handleAiAnalysis = async () => {
    if (lastChatMessages.length === 0) {
      Alert.alert('エラー', 'AIチャットの履歴がありません。まずAIと話し合ってください。');
      return;
    }

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // 分析開始の通知
    Alert.alert('AI分析開始', '会話内容を分析してトピックを生成しています...');

    try {
      console.log('🤖 AI分析開始');
      
      // ユーザーメッセージのみを抽出
      const userMessages = lastChatMessages
        .filter(msg => msg.isUser)
        .map(msg => msg.text)
        .join('\n\n');
      
      const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
      
      if (!OPENROUTER_API_KEY) {
        // フォールバック: シンプルなトピック生成
        const fallbackTopics = [
          {
            topic: '将来の夢について',
            summary: 'お互いの将来の夢や目標について話し合いました'
          },
          {
            topic: '価値観の共有',
            summary: '大切にしている価値観について深く話し合いました'
          },
          {
            topic: '関係性について',
            summary: 'お互いの関係性や想いについて話し合いました'
          }
        ];
        
        // ランダムに1つ選択
        const randomTopic = fallbackTopics[Math.floor(Math.random() * fallbackTopics.length)];
        addTopicFromAnalysis(randomTopic);
        return;
      }
      
      const client = new OpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: OPENROUTER_API_KEY,
        dangerouslyAllowBrowser: true,
        defaultHeaders: {
          'HTTP-Referer': 'https://example.com',
          'X-Title': 'toway (DiscussScreen)',
        },
      });

      const result = await client.chat.completions.create({
        model: 'deepseek/deepseek-chat-v3-0324:free',
        messages: [
          {
            role: 'system',
            content: `あなたはカップル向けアプリのAIアシスタントです。ユーザーとAIの会話内容を分析し、カップルが話し合うべきトピックを生成してください。

重要な指示:
1. ユーザーが話した内容から、パートナーと話し合うべきトピックを抽出
2. カップルの関係性向上に役立つトピックを生成
3. 具体的で実用的な話し合いのテーマを作成
4. 20文字以内のタイトルと50文字以内の説明

以下の形式でJSONを返してください:
{
  "topic": "パートナーと話し合うべきトピック（20文字以内）",
  "summary": "このトピックについて話し合う理由や内容（50文字以内）"
}`
          },
          {
            role: 'user',
            content: `以下のユーザーとAIの会話内容から、カップルが話し合うべきトピックを生成してください:\n\n${userMessages}`
          }
        ],
        temperature: 0.3,
        max_tokens: 300,
      });

      const responseText = result.choices[0]?.message?.content;
      if (responseText) {
        try {
          // JSONの前後にある可能性のあるマークダウンを除去
          const cleanedResponse = responseText.replace(/```json\s*|\s*```/g, '').trim();
          const analysisResult = JSON.parse(cleanedResponse);
          addTopicFromAnalysis(analysisResult);
          console.log('✅ AI分析結果:', analysisResult);
        } catch (parseError) {
          console.error('JSON解析エラー:', parseError);
          // フォールバック
          const fallbackTopic = {
            topic: '価値観について',
            summary: 'お互いの価値観について深く話し合ってみましょう'
          };
          addTopicFromAnalysis(fallbackTopic);
        }
      }
    } catch (error) {
      console.error('AI分析エラー:', error);
      // エラー時もフォールバックトピックを生成
      const fallbackTopic = {
        topic: '将来について',
        summary: 'お互いの将来の夢や計画について話し合ってみましょう'
      };
      addTopicFromAnalysis(fallbackTopic);
    }
  };

  const addTopicFromAnalysis = async (analysisResult: { topic: string; summary: string }) => {
    try {
      await createTopic({
        title: analysisResult.topic,
        description: analysisResult.summary,
        category: 'values', // AI生成トピックは価値観カテゴリに
      });
      
      // チャットメッセージをクリア
      setLastChatMessages([]);
      AsyncStorage.removeItem('aiChatMessages');
      
      Alert.alert(
        '✨ トピック生成完了！', 
        `「${analysisResult.topic}」をおすすめトピックに追加しました。\n\nパートナーと一緒に話し合ってみてください！`,
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error) {
      console.error('トピック作成エラー:', error);
      Alert.alert('エラー', 'トピックの作成に失敗しました');
    }
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  const renderTopic = (topic: DiscussionTopic, index: number) => {
    const delay = 600 + index * 100;

    return (
      <Animated.View 
        key={topic.id}
        entering={FadeInUp.delay(delay)}
        style={styles.topicContainer}
      >
        <View style={[
          styles.topicCard,
          topic.is_completed && styles.topicCardCompleted
        ]}>
          <View style={styles.topicHeader}>
            <View style={styles.topicIconContainer}>
              {getCategoryIcon(topic.category)}
            </View>
            <View style={styles.topicInfo}>
              <Text style={styles.topicTitle}>{topic.title}</Text>
              <Text style={styles.topicCategory}>
                {getCategoryName(topic.category)}
              </Text>
            </View>
            <View style={styles.topicActions}>
              {topic.is_completed && (
                <TouchableOpacity
                  style={styles.completedBadge}
                  onPress={() => handleToggleCompletion(topic)}
                >
                  <CheckCircle color="white" size={16} />
                  <Text style={styles.completedText}>完了</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEditTopic(topic)}
              >
                <Edit3 color="#deb887" size={16} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteTopic(topic)}
              >
                <Trash2 color="#ff6b6b" size={16} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.topicDescription}>{topic.description}</Text>

          {/* 作成者タグ */}
          {topic.profiles && (
            <View style={styles.creatorTag}>
              <Heart color="#ff6b6b" size={12} />
                              <Text style={styles.creatorText}>
                  {topic.profiles.display_name || 'パートナー'}が追加
                </Text>
            </View>
          )}

          {topic.last_discussed && (
            <View style={styles.lastDiscussedContainer}>
              <Clock color="#999" size={14} />
              <Text style={styles.lastDiscussedText}>
                最後の話し合い: {new Date(topic.last_discussed).toLocaleDateString('ja-JP')}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.topicPressArea}
            onPress={() => handleTopicPress(topic)}
          >
            <Text style={styles.topicPressText}>はなしあう →</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  return (
    <LinearGradient
      colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
      style={styles.container}
    >
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.headerContainer}>
            <View style={styles.headerCard}>
              <Animated.View style={[styles.headerIcon, heartAnimatedStyle]}>
                <MessageCircle color="#deb887" size={32} />
              </Animated.View>
              <Text style={styles.headerTitle}>はなしあう</Text>
              <Text style={styles.headerSubtitle}>
                大切な話題について2人で深く話し合いましょう
              </Text>
            </View>
          </Animated.View>

          {/* AI Chat Promotion */}
          <Animated.View entering={FadeInUp.delay(450)} style={styles.aiChatPromotion}>
            <TouchableOpacity
              style={styles.aiChatButton}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                }
                router.push('/(auth)/life-goals');
              }}
            >
              <LinearGradient
                colors={['#deb887', '#c9a876', '#b89865']}
                style={styles.gradientAIButton}
              >
                <View style={[styles.leftAccent, styles.leftAccentAI]} />
                <View style={styles.aiChatIconContainer}>
                  <Animated.View style={sparkleAnimatedStyle}>
                    <Sparkles color="white" size={28} />
                  </Animated.View>
                </View>
                <View style={styles.aiChatContent}>
                  <View style={styles.titleRow}>
                    <Text style={styles.aiChatTitle} numberOfLines={1}>✨ AIとはなしあう</Text>
                    <View style={[styles.labelChip, styles.labelChipAI]}>
                      <Text style={styles.labelChipText}>AI</Text>
                    </View>
                  </View>
                  <Text style={styles.aiChatDescription}>
                    AIと対話する中でトピックを設定できます
                  </Text>
                </View>
                <View style={styles.aiChatArrow}>
                  <Text style={styles.aiChatArrowText}>→</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Partner Chat Button */}
          {isMatched && (
            <Animated.View entering={FadeInUp.delay(350)} style={styles.aiChatPromotion}>
              <TouchableOpacity
                style={styles.partnerChatButton}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }
                  router.push('/(main)/chat');
                }}
              >
                <View style={[styles.leftAccent, styles.leftAccentPartner]} />
                <View style={[styles.aiChatIconContainer, styles.partnerIconContainer, heartAnimatedStyle]}>
                  <Animated.View style={sparkleAnimatedStyle}>
                    <Users color="white" size={28} />
                  </Animated.View>
                </View>
                <View style={styles.aiChatContent}>
                  <View style={styles.titleRow}>
                    <Text style={styles.aiChatTitle} numberOfLines={1}>💬 パートナーとはなしあう</Text>
                    <View style={[styles.labelChip, styles.labelChipPartner]}>
                      <Text style={styles.labelChipText}>パートナー</Text>
                    </View>
                  </View>
                  <Text style={styles.aiChatDescription}>
                    パートナーとの話し合い履歴を確認できます
                  </Text>
                </View>
                <View style={styles.aiChatArrow}>
                  <Text style={styles.aiChatArrowText}>→</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Category Filter */}
          <Animated.View entering={FadeInUp.delay(450)} style={styles.categoryContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScrollContent}
            >
              {['all', 'relationship', 'future', 'values', 'daily'].map((category, index) => (
                <Animated.View 
                  key={category}
                  entering={FadeInLeft.delay(500 + index * 50)}
                >
                  <TouchableOpacity
                    style={[
                      styles.categoryButton,
                      selectedCategory === category && styles.categoryButtonActive
                    ]}
                    onPress={() => {
                      setSelectedCategory(category);
                      if (Platform.OS !== 'web') {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }
                    }}
                  >
                    {category !== 'all' && getCategoryIcon(category)}
                    <Text style={[
                      styles.categoryButtonText,
                      selectedCategory === category && styles.categoryButtonTextActive
                    ]}>
                      {getCategoryName(category)}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </ScrollView>
          </Animated.View>

          {/* Custom Topic Input */}
          <Animated.View entering={FadeInUp.delay(550)} style={styles.customTopicContainer}>
            <TouchableOpacity
              style={styles.addTopicButton}
              onPress={handleAddCustomTopic}
            >
              <Plus color="#deb887" size={20} />
              <Text style={styles.addTopicText}>カスタムトピックを追加</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Topics List */}
          <View style={styles.topicsContainer}>
            <Animated.View entering={FadeInUp.delay(650)} style={styles.topicsHeader}>
              <Animated.View style={sparkleAnimatedStyle}>
                <Sparkles color="#deb887" size={20} />
              </Animated.View>
              <Text style={styles.topicsTitle}>
                おすすめトピック ({filteredTopics.length})
              </Text>
              {lastChatMessages.length > 0 && (
                <TouchableOpacity
                  style={styles.aiAnalysisButton}
                  onPress={handleAiAnalysis}
                >
                  <LinearGradient
                    colors={['#deb887', '#c9a876', '#b89865']}
                    style={styles.gradientAnalysisButton}
                  >
                    <Sparkles color="white" size={16} />
                    <Text style={styles.aiAnalysisButtonText}>AI分析</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </Animated.View>

            {filteredTopics.map(renderTopic)}
          </View>

          {/* Stats */}
          <Animated.View entering={FadeInUp.delay(800 + filteredTopics.length * 100)} style={styles.statsContainer}>
            <View style={styles.statsCard}>
              <Text style={styles.statsTitle}>話し合いの記録</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                                  <Text style={styles.statNumber}>
                  {topics.filter(t => t.is_completed).length}
                </Text>
                  <Text style={styles.statLabel}>完了したトピック</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {topics.length}
                  </Text>
                  <Text style={styles.statLabel}>総トピック数</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* 編集モーダル */}
      <Modal
        visible={showEditModal}
        animationType="fade"
        transparent={true}
        onRequestClose={handleCancelEdit}
        statusBarTranslucent={true}
      >
        <KeyboardAvoidingView 
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{isCreatingNew ? 'トピックを追加' : 'トピックを編集'}</Text>
                <TouchableOpacity 
                  style={styles.modalCloseButton}
                  onPress={handleCancelEdit}
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView 
                style={styles.modalScrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScrollContent}
              >
                <View style={styles.modalBody}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>タイトル</Text>
                    <TextInput
                      style={styles.textInput}
                      value={editTitle}
                      onChangeText={setEditTitle}
                      placeholder="トピックのタイトルを入力"
                      maxLength={100}
                      autoFocus={true}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>説明</Text>
                    <TextInput
                      style={[styles.textInput, styles.textArea]}
                      value={editDescription}
                      onChangeText={setEditDescription}
                      placeholder="トピックの説明を入力"
                      multiline
                      numberOfLines={4}
                      maxLength={500}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>カテゴリー</Text>
                    <View style={styles.categorySelector}>
                      {[
                        { key: 'relationship', label: '関係性', icon: <Heart color="#ff6b6b" size={16} /> },
                        { key: 'future', label: '将来', icon: <Sparkles color="#4ecdc4" size={16} /> },
                        { key: 'values', label: '価値観', icon: <Users color="#feca57" size={16} /> },
                        { key: 'daily', label: '日常', icon: <Calendar color="#96ceb4" size={16} /> },
                      ].map((cat) => (
                        <TouchableOpacity
                          key={cat.key}
                          style={[
                            styles.categoryOption,
                            editCategory === cat.key && styles.categoryOptionActive
                          ]}
                          onPress={() => setEditCategory(cat.key)}
                        >
                          {cat.icon}
                          <Text style={[
                            styles.categoryOptionText,
                            editCategory === cat.key && styles.categoryOptionTextActive
                          ]}>
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={handleCancelEdit}
                >
                  <Text style={styles.modalCancelButtonText}>キャンセル</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalSaveButton,
                    (!editTitle.trim() || !editDescription.trim()) && styles.modalSaveButtonDisabled
                  ]}
                  onPress={handleSaveEdit}
                  disabled={!editTitle.trim() || !editDescription.trim()}
                >
                  <Text style={styles.modalSaveButtonText}>保存</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
    </LinearGradient>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 16,
  },
  headerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(222, 184, 135, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.3)',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 22,
    letterSpacing: 0.3,
  },
  categoryContainer: {
    marginBottom: 24,
  },
  categoryScrollContent: {
    paddingHorizontal: 4,
    gap: 12,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(113, 128, 150, 0.2)',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryButtonActive: {
    backgroundColor: '#deb887',
    borderColor: '#deb887',
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  categoryButtonTextActive: {
    color: 'white',
  },
  customTopicContainer: {
    marginBottom: 24,
  },
  addTopicButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.6)',
    borderStyle: 'dashed',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  addTopicText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#deb887',
  },
  customInputContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  customInput: {
    fontSize: 16,
    color: '#333',
    marginBottom: 16,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  customInputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#f8fafb',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#deb887',
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  topicsContainer: {
    marginBottom: 32,
  },
  topicsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  topicsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  topicContainer: {
    marginBottom: 16,
  },
  topicCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  topicCardCompleted: {
    backgroundColor: '#f8fff8',
    borderColor: '#4CAF50',
  },
  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  topicIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  topicInfo: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  topicCategory: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  completedBadge: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  completedText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  topicDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  lastDiscussedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lastDiscussedText: {
    fontSize: 12,
    color: '#999',
  },
  statsContainer: {
    marginBottom: 40,
  },
  statsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#deb887',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  aiChatPromotion: {
    marginBottom: 16,
  },
  aiChatButton: {
    borderRadius: 20,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
    overflow: 'hidden',
  },
  gradientAIButton: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
  },
  partnerChatButton: {
    backgroundColor: 'rgba(212, 165, 116, 0.9)',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  leftAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    backgroundColor: 'rgba(255,255,255,0.35)'
  },
  leftAccentAI: {
    backgroundColor: 'rgba(255,255,255,0.45)'
  },
  leftAccentPartner: {
    backgroundColor: 'rgba(255,255,255,0.30)'
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  labelChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  labelChipAI: {
    backgroundColor: 'rgba(255,255,255,0.22)'
  },
  labelChipPartner: {
    backgroundColor: 'rgba(255,255,255,0.18)'
  },
  labelChipText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700'
  },
  aiChatIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  partnerIconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)'
  },
  aiChatContent: {
    flex: 1,
  },
  aiChatTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginBottom: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.3,
  },
  aiChatDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 16,
    fontWeight: '500',
  },
  aiChatArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiChatArrowText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '700',
  },
  aiAnalysisButton: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    overflow: 'hidden',
  },
  gradientAnalysisButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 16,
  },
  aiAnalysisButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  topicActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff8f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffe8d1',
    marginRight: 8,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff5f5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffebeb',
  },
  creatorTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff0f0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  creatorText: {
    fontSize: 12,
    color: '#ff6b6b',
    fontWeight: '600',
  },
  topicPressArea: {
    backgroundColor: '#f8fafb',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  topicPressText: {
    fontSize: 14,
    color: '#deb887',
    fontWeight: '600',
  },
  // モーダルスタイル
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
    paddingTop: 80,
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    minHeight: '58%',
    maxHeight: '88%',
    marginHorizontal: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  modalContent: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f7',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 18,
    color: '#666',
    fontWeight: '300',
  },
  modalScrollView: {
    flex: 1,
  },
  modalScrollContent: {
    paddingBottom: 20,
  },
  modalBody: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#f5f5f7',
    backgroundColor: '#ffffff',
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f8fafb',
    minHeight: 48,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: 16,
  },
  categorySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    backgroundColor: '#f8fafb',
    minWidth: 100,
  },
  categoryOptionActive: {
    backgroundColor: '#deb887',
    borderColor: '#deb887',
  },
  categoryOptionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  categoryOptionTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    backgroundColor: '#f8fafb',
    marginRight: 8,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  modalSaveButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#deb887',
    alignItems: 'center',
  },
  modalSaveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  modalSaveButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
});
