import 'react-native-url-polyfill/auto';
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { MessageCircle, Send, Sparkles, ChartBar as BarChart3, Star } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  FadeInUp, 
  FadeInDown, 
  FadeInLeft, 
  FadeInRight,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withSpring,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import * as Haptics from 'expo-haptics';
import OpenAI from 'openai';

const { width: screenWidth } = Dimensions.get('window');

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;

export default function LifeGoalsScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [canProceed, setCanProceed] = useState(false);
  const [isProceedSectionCollapsed, setIsProceedSectionCollapsed] = useState(false);
  const [userMessageCount, setUserMessageCount] = useState(0);
  const [isGaugeFull, setIsGaugeFull] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const { updateProfile, profile } = useProfile();
  const { user } = useAuth();
  const scrollViewRef = useRef<ScrollView>(null);

  // ゲージアニメーション用
  const gaugeProgress = useSharedValue(0);
  const gaugeScale = useSharedValue(1);
  const starOpacity = useSharedValue(0);

  // モーダルアニメーション用
  const modalScale = useSharedValue(0.8);
  const modalOpacity = useSharedValue(0);

  // ポップアップアニメーション用
  const popupScale = useSharedValue(0);
  const popupOpacity = useSharedValue(0);
  const sparkleRotation = useSharedValue(0);

  // 分析準備完了アニメーション用
  const analysisReadyScale = useSharedValue(1);
  const analysisReadyGlow = useSharedValue(0);

  useEffect(() => {
    if (showWelcomeModal) {
      modalScale.value = withSpring(1, { damping: 15, stiffness: 150 });
      modalOpacity.value = withTiming(1, { duration: 300 });
    }
  }, [showWelcomeModal]);

  // 初回のAIメッセージ
  useEffect(() => {
    const initialMessage: Message = {
      id: '1',
      text: 'こんにちは！あなたの人生の理想や夢について教えてください。どんな未来を描いていますか？',
      isUser: false,
      timestamp: new Date(),
    };
    setMessages([initialMessage]);
  }, []);

  // ポップアップアニメーション
  useEffect(() => {
    if (showWelcomePopup) {
      popupOpacity.value = withTiming(1, { duration: 300 });
      popupScale.value = withSequence(
        withTiming(1.1, { duration: 200, easing: Easing.out(Easing.back(1.7)) }),
        withTiming(1, { duration: 100 })
      );
      sparkleRotation.value = withRepeat(
        withTiming(360, { duration: 2000 }),
        -1,
        false
      );

      // 分析準備完了時のアニメーション
      analysisReadyScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 1000 }),
          withTiming(1, { duration: 1000 })
        ),
        -1,
        true
      );

      analysisReadyGlow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500 }),
          withTiming(0.3, { duration: 1500 })
        ),
        -1,
        true
      );
    }
  }, [showWelcomePopup]);

  // メッセージが追加されたら下にスクロール
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // ゲージアニメーション
  const animateGauge = (progress: number) => {
    gaugeProgress.value = withTiming(progress / 10, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });

    if (progress === 10) {
      gaugeScale.value = withSequence(
        withTiming(1.1, { duration: 200 }),
        withTiming(1, { duration: 200 })
      );
      
      starOpacity.value = withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0.8, { duration: 200 })
      );
      
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
      
      setIsGaugeFull(true);
    }
  };

  const handleCloseModal = () => {
    modalScale.value = withTiming(0.8, { duration: 200 });
    modalOpacity.value = withTiming(0, { duration: 200 });
    setTimeout(() => {
      setShowWelcomeModal(false);
    }, 200);
    
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const generateAiResponse = async (userMessage: string, count: number): Promise<string> => {
    console.log('=== AI Response Generation Debug ===');
    console.log('User message:', userMessage);
    console.log('Message count:', count);
    console.log('API Key exists:', !!OPENROUTER_API_KEY);
    console.log('API Key length:', OPENROUTER_API_KEY?.length || 0);
    
    try {
      // API キーが設定されていない場合はフォールバック
      if (!OPENROUTER_API_KEY) {
        console.log("❌ API key not found, using fallback responses");
        const responses = [
          // 1回目の応答
          [
            'とても素敵な理想ですね！もう少し具体的に教えてください。例えば、どのような環境で暮らしたいですか？',
            'なるほど！その理想を実現するために、特に大切にしたい価値観はありますか？',
            '興味深いですね！パートナーと一緒に達成したい具体的な目標はありますか？',
          ],
          // 2回目の応答
          [
            'ありがとうございます！とても具体的で素晴らしいですね。最後に、その理想の生活を送るために、今から始めたいことはありますか？',
            'よく分かりました！その目標に向かって、どのくらいの期間で実現したいと考えていますか？',
            '素晴らしい考えですね！その価値観を大切にしながら、どんな挑戦をしてみたいですか？',
          ],
          // 3回目以降の応答
          [
            'とても詳しく教えていただき、ありがとうございます！あなたの理想がよく理解できました。',
            '素晴らしい対話でした！あなたの価値観と目標が明確になりましたね。',
            'ありがとうございます！十分な情報が集まりました。素敵な未来が描けそうですね！',
          ]
        ];

        const responseGroup = count === 1 ? responses[0] : count === 2 ? responses[1] : responses[2];
        const randomResponse = responseGroup[Math.floor(Math.random() * responseGroup.length)];
        return randomResponse;
      }

      console.log('✅ API key found, attempting OpenRouter call...');
      
      const client = new OpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: OPENROUTER_API_KEY,
        dangerouslyAllowBrowser: true,
        // OpenRouter 推奨ヘッダ（任意）
        defaultHeaders: {
          'HTTP-Referer': 'https://example.com', // ← あなたのサイト/スキームURIに変更推奨
          'X-Title': 'toway (LifeGoalsScreen)',
        },
      });

      // 会話履歴を構築（直近6件）
      const conversationHistory = messages
        .slice(-6)
        .map(msg => ({
          role: msg.isUser ? ('user' as const) : ('assistant' as const),
          content: msg.text,
        }));

      // 新しいユーザーメッセージを追加
      conversationHistory.push({
        role: 'user',
        content: userMessage
      });

      console.log('📤 Sending request to OpenRouter with:', {
        model: 'deepseek/deepseek-chat-v3-0324:free',
        messagesCount: conversationHistory.length
      });

      const result = await client.chat.completions.create({
        model: 'deepseek/deepseek-chat-v3-0324:free', // 存在が安定している無料枠モデル
        messages: [
          {
            role: 'system',
            content: `あなたは「toway」というカップル向けアプリのAIアシスタントです。ユーザーの人生の理想や夢について温かく聞き取り、共感的に対話してください。

特徴：
- 温かく親しみやすい口調
- 具体的な質問で深掘り
- 共感と励ましを含む
- カップルの未来に焦点
- 日本語で自然な会話

目標：ユーザーの価値観、理想、目標を深く理解すること`,
          },
          ...conversationHistory,
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      const aiResponse = result.choices?.[0]?.message?.content?.trim();
      console.log('📥 Received AI response:', aiResponse);
      
      if (!aiResponse) {
        console.log('❌ AI response is empty');
        throw new Error('AI response is empty');
      }

      console.log('✅ AI response successful');
      return aiResponse;

    } catch (error: any) {
      console.error('❌ AI応答生成エラー:', error);
      console.error('Error details:', {
        message: error?.message,
        name: error?.name,
        stack: error?.stack
      });
      
      // エラー時のフォールバック応答
      const fallbackResponses = [
        'すみません、少し考える時間をください。もう一度お聞かせいただけますか？',
        'とても興味深いお話ですね。もう少し詳しく教えていただけますか？',
        'ありがとうございます。その点についてもう少し具体的に教えてください。',
      ];
      
      return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    console.log('handleSendMessage called with:', inputText.trim());

    // ハプティックフィードバック
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputText.trim();
    setInputText('');
    setIsAiTyping(true);
    
    const newCount = userMessageCount + 1;
    setUserMessageCount(newCount);
    
    // ゲージを更新
    animateGauge(Math.min(newCount, 10));

    try {
      console.log('Calling generateAiResponse...');
      const aiResponse = await generateAiResponse(currentInput, newCount);
      console.log('Got AI response:', aiResponse);
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
      
      // 2回以上やり取りしたら分析ボタンを表示
      if (newCount >= 2) {
        setCanProceed(true);
      }
    } catch (error) {
      console.error('Error in handleSendMessage:', error);
      
      // エラー時のフォールバック
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'すみません、少し調子が悪いようです。もう一度お試しください。',
        isUser: false,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsAiTyping(false);
    }
  };

  const handleProceedToAnalysis = () => {
    console.log('🎯 分析画面への遷移開始', {
      userExists: !!user,
      userId: user?.id,
      messageCount: messages.filter(m => m.isUser).length
    });

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    const userMessages = messages.filter(m => m.isUser).map(m => m.text).join('\n\n');
    
    if (user?.id) {
      console.log('💾 人生目標を保存中...', { messageLength: userMessages.length });
      updateProfile(user.id, { life_goals: userMessages });
    } else {
      console.warn('⚠️ ユーザーIDなし - 人生目標保存スキップ');
    }
    
    console.log('🚀 待機画面に遷移');
    router.push('/(auth)/waiting');
  };

  const toggleProceedSection = () => {
    setIsProceedSectionCollapsed(!isProceedSectionCollapsed);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // ゲージのアニメーションスタイル
  const gaugeAnimatedStyle = useAnimatedStyle(() => {
    const width = interpolate(
      gaugeProgress.value,
      [0, 1],
      [0, screenWidth - 80]
    );
    
    return {
      width,
      transform: [{ scale: gaugeScale.value }],
    };
  });

  const starAnimatedStyle = useAnimatedStyle(() => ({
    opacity: starOpacity.value,
  }));

  // モーダルのアニメーションスタイル
  const modalAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: modalScale.value }],
    opacity: modalOpacity.value,
  }));

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.isUser;
    const delay = index * 100;

    return (
      <Animated.View
        key={message.id}
        entering={isUser ? FadeInRight.delay(delay) : FadeInLeft.delay(delay)}
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.aiMessageContainer
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <MessageCircle color="#deb887" size={20} />
          </View>
        )}
        
        <View style={[
          styles.messageBubble,
          isUser ? styles.userMessageBubble : styles.aiMessageBubble
        ]}>
          <Text style={[
            styles.messageText,
            isUser ? styles.userMessageText : styles.aiMessageText
          ]}>
            {message.text}
          </Text>
          <Text style={styles.messageTime}>
            {message.timestamp.toLocaleTimeString('ja-JP', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </Text>
        </View>

        {isUser && (
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>あ</Text>
          </View>
        )}
      </Animated.View>
    );
  };

  const handleClosePopup = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    popupOpacity.value = withTiming(0, { duration: 200 });
    popupScale.value = withTiming(0.8, { duration: 200 });
    
    setTimeout(() => {
      setShowWelcomePopup(false);
    }, 200);
  };

  // ポップアップのアニメーションスタイル
  const popupAnimatedStyle = useAnimatedStyle(() => ({
    opacity: popupOpacity.value,
    transform: [{ scale: popupScale.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  const analysisReadyAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: analysisReadyScale.value }],
    shadowOpacity: interpolate(analysisReadyGlow.value, [0, 1], [0.2, 0.6]),
  }));

  return (
    <>
    <LinearGradient
      colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
      style={styles.container}
    >
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        {/* Header */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.headerCard}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>← 戻る</Text>
          </TouchableOpacity>
          
          <View style={styles.headerContent}>
            {!canProceed ? (
              <>
                <View style={styles.headerIcon}>
                  <MessageCircle color="#deb887" size={24} />
                </View>
                <Text style={styles.headerTitle}>AIとはなしあう</Text>
                <Text style={styles.headerSubtitle}>あなたの理想について教えてください</Text>
              </>
            ) : (
              <Animated.View entering={FadeInUp.delay(200)} style={styles.analysisReadyContainer}>
                <TouchableOpacity
                  style={styles.analysisReadyButton}
                  onPress={handleProceedToAnalysis}
                >
                  <Animated.View style={[styles.analysisReadyIcon, sparkleAnimatedStyle]}>
                    <Sparkles color="#deb887" size={32} />
                  </Animated.View>
                  <Text style={styles.analysisReadyTitle}>分析ができるようになりました！</Text>
                  <Text style={styles.analysisReadySubtitle}>タップして人生設計を作成</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
            
            {/* ゲージを常時表示 */}
            <View style={styles.headerGaugeContainer}>
              <View style={styles.headerGaugeTrack}>
                <Animated.View style={[styles.headerGaugeProgress, gaugeAnimatedStyle]} />
                {isGaugeFull && (
                  <Animated.View style={[styles.headerGaugeStar, starAnimatedStyle]}>
                    <Star color="#ffd700" size={10} fill="#ffd700" />
                  </Animated.View>
                )}
              </View>
              <Text style={styles.headerGaugeText}>
                会話ゲージ {userMessageCount}/10
              </Text>
              <Text style={styles.headerGaugeDescription}>
                会話を沢山重ねると分析の結果がよくなります
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* フロート分析ボタン */}

        {/* Welcome Modal */}
        <Modal
          visible={showWelcomeModal}
          transparent={true}
          animationType="none"
          onRequestClose={handleCloseModal}
        >
          <View style={styles.modalOverlay}>
            <Animated.View style={[styles.modalContainer, modalAnimatedStyle]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalIconContainer}>
                  <Sparkles color="#deb887" size={32} />
                </View>
                <Text style={styles.modalTitle}>✨ ワクワクする未来を一緒に！</Text>
              </View>
              
              <View style={styles.modalContent}>
                <Text style={styles.modalDescription}>
                  <Text style={styles.modalHighlight}>2回会話をすると</Text>、AIが分析を始められて、{'\n'}
                  あなたの<Text style={styles.modalHighlight}>人生設計をAIが行います</Text>！
                </Text>
                
                <View style={styles.modalFeatures}>
                  <View style={styles.modalFeature}>
                    <Text style={styles.modalFeatureIcon}>🎯</Text>
                    <Text style={styles.modalFeatureText}>具体的な目標設定</Text>
                  </View>
                </View>
              </View>
              
              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleCloseModal}
              >
                <LinearGradient
                  colors={['#deb887', '#c9a876', '#b89865']}
                  style={styles.gradientModalButton}
                >
                  <Text style={styles.modalButtonText}>始める！</Text>
                  <Sparkles color="white" size={20} />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Modal>

        {/* Messages */}
        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.map(renderMessage)}
          
          {isAiTyping && (
            <Animated.View entering={FadeInLeft} style={styles.typingContainer}>
              <View style={styles.aiAvatar}>
                <MessageCircle color="#deb887" size={20} />
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color="#deb887" />
                <Text style={styles.typingText}>AIが考えています...</Text>
              </View>
            </Animated.View>
          )}
        </ScrollView>

        {/* Input Area */}
        <Animated.View entering={FadeInDown.delay(400)} style={styles.inputContainer}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="メッセージを入力..."
              placeholderTextColor="#999"
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                inputText.trim() ? styles.sendButtonActive : styles.sendButtonInactive
              ]}
              onPress={handleSendMessage}
              disabled={!inputText.trim() || isAiTyping}
            >
              <Send color="white" size={20} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
      
      {/* Welcome Popup */}
      {showWelcomePopup && (
        <View style={styles.popupOverlay}>
          <Animated.View style={[styles.popupContainer, popupAnimatedStyle]}>
            <View style={styles.popupHeader}>
              <Animated.View style={[styles.popupIcon, sparkleAnimatedStyle]}>
                <Sparkles color="#deb887" size={32} />
              </Animated.View>
              <Text style={styles.popupTitle}>✨ AIとの対話が始まります！</Text>
            </View>
            
            <View style={styles.popupContent}>
              <Text style={styles.popupMainText}>
                <Text style={styles.highlightNumber}>2回</Text>会話をすると、{'\n'}
                AIが分析を始められて、{'\n'}
                あなたの<Text style={styles.highlightText}>人生設計</Text>を{'\n'}
                AIが行います！
              </Text>
              
              <View style={styles.popupFeatures}>
                <View className="featureItem" style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🎯</Text>
                  <Text style={styles.featureText}>具体的な目標設定</Text>
                </View>
                <View className="featureItem" style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>✨</Text>
                  <Text style={styles.featureText}>詳細な計画作成</Text>
                </View>
                <View className="featureItem" style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🚀</Text>
                  <Text style={styles.featureText}>実現可能な手段</Text>
                </View>
              </View>
            </View>
            
            <TouchableOpacity style={styles.popupButton} onPress={handleClosePopup}>
              <LinearGradient
                colors={['#deb887', '#c9a876', '#b89865']}
                style={styles.gradientPopupButton}
              >
                <Text style={styles.popupButtonText}>わくわく！始めましょう</Text>
                <MessageCircle color="white" size={20} />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
    </LinearGradient>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  headerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  backText: {
    fontSize: 16,
    color: '#deb887',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  headerGaugeContainer: {
    marginTop: 12,
    alignItems: 'center',
    width: '100%',
  },
  headerGaugeTrack: {
    height: 4,
    backgroundColor: '#e1e5e9',
    borderRadius: 2,
    width: '80%',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 6,
  },
  headerGaugeProgress: {
    height: '100%',
    backgroundColor: '#deb887',
    borderRadius: 2,
  },
  headerGaugeStar: {
    position: 'absolute',
    right: -2,
    top: -3,
  },
  headerGaugeText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
  },
  headerGaugeDescription: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
    marginTop: 2,
    fontStyle: 'italic',
  },
  floatButton: {
    position: 'absolute',
    top: 120,
    right: 16,
    zIndex: 1000,
  },
  floatAnalysisButton: {
    backgroundColor: '#deb887',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: 'white',
  },
  floatButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },
  analysisReadyContainer: {
    alignItems: 'center',
    width: '100%',
  },
  analysisReadyButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 15,
    borderWidth: 1,
    borderColor: 'rgba(222, 184, 135, 0.3)',
    width: '90%',
  },
  analysisReadyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  analysisReadyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#deb887',
    textAlign: 'center',
    marginBottom: 2,
  },
  analysisReadySubtitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 32,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  aiMessageContainer: {
    justifyContent: 'flex-start',
  },
  aiAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#deb887',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  userAvatarText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  messageBubble: {
    maxWidth: '75%',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userMessageBubble: {
    backgroundColor: '#deb887',
    borderBottomRightRadius: 4,
  },
  aiMessageBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 4,
  },
  userMessageText: {
    color: 'white',
  },
  aiMessageText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.45)',
    textAlign: 'right',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  typingBubble: {
    backgroundColor: 'white',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  typingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  inputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(113, 128, 150, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    color: '#2d3748',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonActive: {
    backgroundColor: '#deb887',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  sendButtonInactive: {
    backgroundColor: '#ccc',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 350,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
  },
  modalContent: {
    marginBottom: 32,
  },
  modalDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  modalHighlight: {
    color: '#deb887',
    fontWeight: '700',
  },
  modalFeatures: {
    gap: 12,
  },
  modalFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafb',
    borderRadius: 12,
    padding: 16,
  },
  modalFeatureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  modalFeatureText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  modalButton: {
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
    overflow: 'hidden',
  },
  gradientModalButton: {
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  popupOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  popupContainer: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 32,
    margin: 24,
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.3)',
  },
  popupHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  popupIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  popupTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
  },
  popupContent: {
    alignItems: 'center',
    marginBottom: 32,
  },
  popupMainText: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 24,
  },
  highlightNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#deb887',
  },
  highlightText: {
    fontWeight: '700',
    color: '#deb887',
  },
  popupFeatures: {
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  featureEmoji: {
    fontSize: 20,
    marginRight: 12,
    width: 28,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  popupButton: {
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
    overflow: 'hidden',
  },
  gradientPopupButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
  },
  popupButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
