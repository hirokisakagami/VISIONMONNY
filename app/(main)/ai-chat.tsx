import React, { useState, useEffect, useRef } from 'react';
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
} from 'react-native';
import { MessageCircle, Send, ArrowLeft } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
  FadeInLeft,
  FadeInRight,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export default function AiChatScreen() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // 初回のAIメッセージ
  useEffect(() => {
    const initialMessage: Message = {
      id: '1',
      text: 'こんにちは！今日はどんなことについて話し合いたいですか？お二人の関係や将来について、何でもお聞かせください。',
      isUser: false,
      timestamp: new Date(),
    };
    setMessages([initialMessage]);
  }, []);

  // メッセージが追加されたら下にスクロール
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const generateAiResponse = async (userMessage: string): Promise<string> => {
    // シンプルなフォールバック応答
    const responses = [
      'とても興味深いお話ですね。もう少し詳しく教えていただけますか？',
      'なるほど、そのお気持ちよく分かります。パートナーの方はどう思われているのでしょうか？',
      '素晴らしい考えですね。それを実現するために、どんなステップが必要だと思いますか？',
      'お二人の関係にとって、それはとても大切なことですね。具体的にはどのように進めていきたいですか？',
      'ありがとうございます。その価値観を大切にしながら、一緒に考えていきましょう。',
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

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

    try {
      const aiResponse = await generateAiResponse(currentInput);
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI応答生成エラー:', error);
      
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

  const analyzeConversation = async (allMessages: Message[]) => {
    try {
      console.log('🤖 会話分析開始');
      
      // ユーザーメッセージのみを抽出
      const userMessages = allMessages
        .filter(msg => msg.isUser)
        .map(msg => msg.text)
        .join('\n\n');
      
      if (!OPENROUTER_API_KEY) {
        // フォールバック: シンプルなトピック生成
        const fallbackTopic = {
          topic: '今日の話し合い',
          summary: 'パートナーとの大切な話し合いを行いました。お互いの気持ちや考えを共有し、理解を深めることができました。'
        };
        
        await AsyncStorage.setItem('aiChatTopic', JSON.stringify(fallbackTopic));
        console.log('✅ フォールバックトピック保存完了');
        return;
      }
      
      const client = new OpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: OPENROUTER_API_KEY,
        dangerouslyAllowBrowser: true,
        defaultHeaders: {
          'HTTP-Referer': 'https://example.com',
          'X-Title': 'toway (AiChatScreen)',
        },
      });

      const result = await client.chat.completions.create({
        model: 'deepseek/deepseek-chat',
        messages: [
          {
            role: 'system',
            content: `あなたはカップル向けアプリのAIアシスタントです。ユーザーとの会話内容を分析し、話し合ったトピックを要約してください。

重要な指示:
1. ユーザーが実際に話した内容のみを使用してください
2. 推測や想像で内容を補完しないでください
3. 事実のみに基づいてトピックを作成してください

以下の形式でJSONを返してください:
{
  "topic": "話し合ったトピック（20文字以内）",
  "summary": "具体的な内容の要約（50文字以内）"
}`
          }
        ]
      });

      const responseText = result.choices[0]?.message?.content;
      if (responseText) {
        try {
          const analysisResult = JSON.parse(responseText);
          await AsyncStorage.setItem('aiChatTopic', JSON.stringify(analysisResult));
          console.log('✅ AI分析結果保存完了:', analysisResult);
        } catch (parseError) {
          console.error('JSON解析エラー:', parseError);
          // フォールバック
          const fallbackTopic = {
            topic: '今日の話し合い',
            summary: 'パートナーとの大切な話し合いを行いました。'
          };
          await AsyncStorage.setItem('aiChatTopic', JSON.stringify(fallbackTopic));
        }
      }
    } catch (error) {
      console.error('AI分析エラー:', error);
      // フォールバック
      const fallbackTopic = {
        topic: '今日の話し合い',
        summary: 'パートナーとの大切な話し合いを行いました。'
      };
      await AsyncStorage.setItem('aiChatTopic', JSON.stringify(fallbackTopic));
    }
  };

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

  const handleBackPress = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    
    // 3回以上やり取りがあった場合、メッセージを保存
    const userMessageCount = messages.filter(msg => msg.isUser).length;
    if (userMessageCount >= 3) {
      try {
        await AsyncStorage.setItem('aiChatMessages', JSON.stringify(messages));
        console.log('✅ AIチャットメッセージ保存完了');
      } catch (error) {
        console.error('❌ AIチャットメッセージ保存エラー:', error);
      }
    }
    
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        {/* Header */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleBackPress}
          >
            <ArrowLeft color="#deb887" size={24} />
          </TouchableOpacity>
          
          <View style={styles.headerContent}>
            <View style={styles.headerIcon}>
              <MessageCircle color="#deb887" size={24} />
            </View>
            <Text style={styles.headerTitle}>AIとはなしあう</Text>
            <Text style={styles.headerSubtitle}>何でも気軽に相談してください</Text>
          </View>
        </Animated.View>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafb',
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e5e9',
    backgroundColor: 'white',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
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
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  headerSubtitle: {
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
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e1e5e9',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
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
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonActive: {
    backgroundColor: '#deb887',
  },
  sendButtonInactive: {
    backgroundColor: '#ccc',
  },
});