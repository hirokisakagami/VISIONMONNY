import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Share,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Heart, Copy, Send, Users, Sparkles, CircleCheck as CheckCircle, Clock } from 'lucide-react-native';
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
import * as Clipboard from 'expo-clipboard';
import { useMatching } from '@/hooks/useMatching';
import { useAuth } from '@/hooks/useAuth';

export default function MatchingScreen() {
  const { user } = useAuth();
  const { 
    loading, 
    error, 
    currentCode, 
    couple, 
    createMatchingCode, 
    useMatchingCode, 
    getCurrentCode,
    debugGetAllCodes,
    isMatched 
  } = useMatching();
  
  const [inputCode, setInputCode] = useState('');
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [isCreatingCode, setIsCreatingCode] = useState(false);

  // アニメーション用
  const heartBeat = useSharedValue(1);
  const sparkleRotation = useSharedValue(0);
  const codeGlow = useSharedValue(0);

  useEffect(() => {
    getCurrentCode();
  }, []);

  useEffect(() => {
    // ハートビート
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 1000 }),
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

    // コードグロー
    codeGlow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0.3, { duration: 2000 })
      ),
      -1,
      true
    );
  }, []);

  const handleCreateCode = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setIsCreatingCode(true);
    const { data, error } = await createMatchingCode();
    setIsCreatingCode(false);

    if (error) {
      Alert.alert('エラー', 'コードの作成に失敗しました');
    } else if (data) {
      Alert.alert('✨ コード作成完了！', `コード: ${data.code}\n\nパートナーにこのコードを共有してください`);
    }
  };

  const handleUseCode = async () => {
    if (!inputCode.trim()) {
      Alert.alert('入力エラー', 'コードを入力してください');
      return;
    }

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    const { data, error } = await useMatchingCode(inputCode);

    if (error) {
      Alert.alert('マッチングエラー', error.message);
    } else if (data) {
      Alert.alert(
        '🎉 マッチング成功！',
        'パートナーとの接続が完了しました！\n\nチャットを始めましょう！',
        [
          {
            text: 'チャットを開く',
            onPress: () => router.push('/(main)/chat'),
          }
        ]
      );
    }
  };

  const handleCopyCode = async () => {
    if (!currentCode?.code) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    await Clipboard.setStringAsync(currentCode.code);
    Alert.alert('コピー完了', 'コードをクリップボードにコピーしました');
  };

  const handleShareCode = async () => {
    if (!currentCode?.code) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      await Share.share({
        message: `toway マッチングコード: ${currentCode.code}\n\nこのコードを入力して一緒に未来を作りましょう！`,
        title: 'toway マッチングコード',
      });
    } catch (error) {
      console.error('共有エラー:', error);
    }
  };

  const handleDebugCodes = async () => {
    console.log('🔍 デバッグ: 全マッチングコードを取得中...');
    const result = await debugGetAllCodes();
    Alert.alert(
      'デバッグ情報',
      `全コード数: ${result.data?.length || 0}\nエラー: ${result.error ? 'あり' : 'なし'}`
    );
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  const codeAnimatedStyle = useAnimatedStyle(() => ({
    shadowOpacity: codeGlow.value * 0.5,
  }));

  // マッチング済みの場合
  if (isMatched) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
          style={styles.background}
        >
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <Animated.View entering={FadeInUp.delay(200)} style={styles.matchedContainer}>
              <View style={styles.matchedCard}>
                <Animated.View style={[styles.matchedIcon, heartAnimatedStyle]}>
                  <Heart color="#ff6b6b" size={48} fill="#ff6b6b" />
                </Animated.View>
                
                <Text style={styles.matchedTitle}>🎉 マッチング完了！</Text>
                <Text style={styles.matchedSubtitle}>
                  パートナーとの接続が完了しています
                </Text>
                
                <TouchableOpacity
                  style={styles.chatButton}
                  onPress={() => router.push('/(main)/chat')}
                >
                  <Text style={styles.chatButtonText}>チャットを開く</Text>
                  <Send color="white" size={20} />
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
        style={styles.background}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.headerContainer}>
            <View style={styles.headerCard}>
              <Animated.View style={[styles.headerIcon, sparkleAnimatedStyle]}>
                <Users color="#deb887" size={32} />
              </Animated.View>
              <Text style={styles.headerTitle}>合流</Text>
              <Text style={styles.headerSubtitle}>
                パートナーと合流して、一緒に未来を築きましょう
              </Text>
            </View>
          </Animated.View>

          {/* Current Code Section */}
          {currentCode && (
            <Animated.View entering={FadeInUp.delay(400)} style={styles.currentCodeContainer}>
              <Animated.View style={[styles.currentCodeCard, codeAnimatedStyle]}>
                <View style={styles.currentCodeHeader}>
                  <Sparkles color="#deb887" size={24} />
                  <Text style={styles.currentCodeTitle}>あなたのコード</Text>
                  <View style={styles.statusBadge}>
                    <Clock color="#feca57" size={16} />
                    <Text style={styles.statusText}>有効</Text>
                  </View>
                </View>
                
                <View style={styles.codeDisplay}>
                  <Text style={styles.codeText}>{currentCode.code}</Text>
                </View>
                
                <Text style={styles.codeDescription}>
                  このコードをパートナーに共有してください
                </Text>
                
                <View style={styles.codeActions}>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={handleCopyCode}
                  >
                    <Copy color="#deb887" size={20} />
                    <Text style={styles.copyButtonText}>コピー</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.shareButton}
                    onPress={handleShareCode}
                  >
                    <Send color="white" size={20} />
                    <Text style={styles.shareButtonText}>共有</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </Animated.View>
          )}

          {/* Create Code Section */}
          {!currentCode && (
            <Animated.View entering={FadeInUp.delay(400)} style={styles.createCodeContainer}>
              <View style={styles.createCodeCard}>
                <View style={styles.createCodeIcon}>
                  <Sparkles color="#deb887" size={32} />
                </View>
                
                <Text style={styles.createCodeTitle}>コードを作成</Text>
                <Text style={styles.createCodeDescription}>
                  パートナーが入力するためのコードを作成します
                </Text>
                
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={handleCreateCode}
                  disabled={isCreatingCode}
                >
                  <Text style={styles.createButtonText}>
                    {isCreatingCode ? '作成中...' : 'コードを作成'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {/* Divider */}
          <Animated.View entering={FadeInUp.delay(600)} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>または</Text>
            <View style={styles.dividerLine} />
          </Animated.View>

          {/* Use Code Section */}
          <Animated.View entering={FadeInUp.delay(800)} style={styles.useCodeContainer}>
            <View style={styles.useCodeCard}>
              <View style={styles.useCodeHeader}>
                <Heart color="#ff6b6b" size={24} />
                <Text style={styles.useCodeTitle}>コードを入力</Text>
              </View>
              
              <Text style={styles.useCodeDescription}>
                パートナーから受け取ったコードを入力してください
              </Text>
              
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.codeInput}
                  value={inputCode}
                  onChangeText={setInputCode}
                  placeholder="6桁のコードを入力"
                  placeholderTextColor="#999"
                  maxLength={6}
                  autoCapitalize="characters"
                />
              </View>
              
              <TouchableOpacity
                style={[
                  styles.useButton,
                  inputCode.length === 6 ? styles.useButtonActive : styles.useButtonInactive
                ]}
                onPress={handleUseCode}
                disabled={inputCode.length !== 6 || loading}
              >
                <Text style={[
                  styles.useButtonText,
                  inputCode.length === 6 ? styles.useButtonTextActive : styles.useButtonTextInactive
                ]}>
                  {loading ? '処理中...' : 'マッチング'}
                </Text>
                {inputCode.length === 6 && <CheckCircle color="white" size={20} />}
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Info Section */}
          <Animated.View entering={FadeInUp.delay(1000)} style={styles.infoContainer}>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>💡 マッチングについて</Text>
              <View style={styles.infoList}>
                <Text style={styles.infoItem}>• コードの有効期限は24時間です</Text>
                <Text style={styles.infoItem}>• 1つのコードは1回のみ使用可能です</Text>
                <Text style={styles.infoItem}>• マッチング後はチャットが利用できます</Text>
                <Text style={styles.infoItem}>• 安全な接続で個人情報を保護します</Text>
              </View>
            </View>
          </Animated.View>

          {/* Debug Section */}
          <Animated.View entering={FadeInUp.delay(1200)} style={styles.debugContainer}>
            <TouchableOpacity
              style={styles.debugButton}
              onPress={handleDebugCodes}
            >
              <Text style={styles.debugButtonText}>🔍 デバッグ: 全コード確認</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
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
    marginBottom: 32,
  },
  headerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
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
    textAlign: 'center',
    lineHeight: 22,
  },
  currentCodeContainer: {
    marginBottom: 24,
  },
  currentCodeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
    borderWidth: 2,
    borderColor: '#deb887',
  },
  currentCodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  currentCodeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flex: 1,
    marginLeft: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff9e6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#feca57',
    fontWeight: '600',
  },
  codeDisplay: {
    backgroundColor: '#f5deb3',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  codeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#deb887',
    letterSpacing: 4,
    textShadowColor: 'rgba(222, 184, 135, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  codeDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  codeActions: {
    flexDirection: 'row',
    gap: 12,
  },
  copyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafb',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#deb887',
  },
  copyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#deb887',
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#deb887',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  createCodeContainer: {
    marginBottom: 24,
  },
  createCodeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  createCodeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  createCodeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  createCodeDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: '#deb887',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e1e5e9',
  },
  dividerText: {
    fontSize: 14,
    color: '#999',
    marginHorizontal: 16,
    backgroundColor: '#f8fafb',
    paddingHorizontal: 8,
  },
  useCodeContainer: {
    marginBottom: 24,
  },
  useCodeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  useCodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  useCodeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  useCodeDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  codeInput: {
    backgroundColor: '#f8fafb',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 2,
    borderWidth: 2,
    borderColor: '#e1e5e9',
    color: '#333',
  },
  useButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingVertical: 16,
    gap: 8,
  },
  useButtonActive: {
    backgroundColor: '#ff6b6b',
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  useButtonInactive: {
    backgroundColor: '#ccc',
  },
  useButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  useButtonTextActive: {
    color: 'white',
  },
  useButtonTextInactive: {
    color: '#999',
  },
  infoContainer: {
    marginBottom: 40,
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  infoList: {
    gap: 8,
  },
  infoItem: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  matchedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  matchedCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
    borderWidth: 2,
    borderColor: '#ff6b6b',
  },
  matchedIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  matchedTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  matchedSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  chatButton: {
    backgroundColor: '#ff6b6b',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  chatButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  debugContainer: {
    marginBottom: 20,
  },
  debugButton: {
    backgroundColor: '#ff6b6b',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  debugButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});