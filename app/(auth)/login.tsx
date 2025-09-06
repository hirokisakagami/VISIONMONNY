import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Alert,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Heart, Mail, Lock, Sparkles, Users, ArrowLeft } from 'lucide-react-native';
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
  interpolate,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/hooks/useAuth';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// 花びらコンポーネント
const FloatingPetal = ({ delay = 0 }: { delay?: number }) => {
  const translateY = useSharedValue(-100);
  const translateX = useSharedValue(0);
  const rotation = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withTiming(screenHeight + 200, { 
        duration: 12000 + Math.random() * 6000,
        easing: Easing.out(Easing.quad)
      }),
      -1,
      false
    );

    translateX.value = withRepeat(
      withSequence(
        withTiming(40, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-40, { duration: 3000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    rotation.value = withRepeat(
      withTiming(360, { duration: 8000 + Math.random() * 4000 }),
      -1,
      false
    );

    opacity.value = withSequence(
      withTiming(0, { duration: delay }),
      withTiming(0.7, { duration: 2000 }),
      withTiming(0.7, { duration: 8000 }),
      withTiming(0, { duration: 2000 })
    );
  }, [delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotation.value}deg` }
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.petal, animatedStyle]}>
      <View style={styles.petalShape} />
    </Animated.View>
  );
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp, user } = useAuth();

  // アニメーション用
  const logoScale = useSharedValue(0.8);
  const logoRotation = useSharedValue(0);
  const heartBeat = useSharedValue(1);
  const sparkleRotation = useSharedValue(0);
  const floatingY = useSharedValue(0);

  useEffect(() => {
    // ロゴの登場アニメーション
    logoScale.value = withSpring(1, { damping: 15, stiffness: 150 });
    
    // ロゴの微細な回転
    logoRotation.value = withRepeat(
      withSequence(
        withTiming(2, { duration: 4000 }),
        withTiming(-2, { duration: 4000 })
      ),
      -1,
      true
    );

    // ハートの鼓動
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );

    // キラキラの回転
    sparkleRotation.value = withRepeat(
      withTiming(360, { duration: 3000 }),
      -1,
      false
    );

    // 浮遊アニメーション
    floatingY.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 2500 }),
        withTiming(10, { duration: 2500 })
      ),
      -1,
      true
    );
  }, []);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: logoScale.value },
      { rotate: `${logoRotation.value}deg` }
    ],
  }));

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  const floatingAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatingY.value }],
  }));

  const handleLogin = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    if (!email.trim() || !password.trim()) {
      Alert.alert('入力エラー', 'メールアドレスとパスワードを入力してください');
      return;
    }

    if (!isLogin && !nickname.trim()) {
      Alert.alert('入力エラー', 'ニックネームを入力してください');
      return;
    }

    // 招待コード入力は廃止


    setIsLoading(true);
    try {
      if (isLogin) {
        console.log('🔐 ログイン処理開始...');
        const { error } = await signIn(email, password);
        if (error) {
          let errorMessage = 'ログインに失敗しました';
          if (error.message === 'Invalid login credentials') {
            errorMessage = 'メールアドレスまたはパスワードが正しくありません';
          } else if (error.message === 'Email not confirmed') {
            errorMessage = 'メールアドレスの確認が完了していません';
          } else {
            errorMessage = error.message;
          }
          Alert.alert('ログインエラー', errorMessage);
        } else {
          console.log('✅ ログイン成功 - 未来をつくる画面に遷移');
          router.replace('/(main)/create');
        }
      }
      else {
        console.log('📝 アカウント作成処理開始...');
        const { data, error } = await signUp(email, password);
        
        if (error) {
          if (error.message.includes('User already registered') || 
              error.message.includes('already registered') ||
              error.message.includes('already exists')) {
            Alert.alert(
              'アカウント作成エラー',
              'このメールアドレスは既に使用されています。ログインしますか？',
              [
                { text: 'キャンセル', style: 'cancel' },
                { 
                  text: 'ログインする', 
                  onPress: () => setIsLogin(true)
                }
              ]
            );
          } else {
            Alert.alert('アカウント作成エラー', error.message);
          }
          return;
        }
        
        if (data?.user?.id) {
          console.log('🎯 アカウント作成完了 - 招待コード処理開始...');
          
          // ニックネームをプロフィールに保存
          if (nickname.trim()) {
            try {
              const { supabase } = await import('@/lib/supabase');
              await supabase
                .from('profiles')
                .upsert({
                  id: data.user.id,
                  display_name: nickname.trim()
                });
              console.log('✅ ニックネーム保存完了:', nickname.trim());
            } catch (profileError) {
              console.error('プロフィール保存エラー:', profileError);
            }
          }

          // 招待コード入力は廃止

          // セッションを確実に設定
          try {
            const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
            if (sessionError) {
              console.error('❌ セッション取得エラー:', sessionError);
            } else {
              console.log('✅ セッション確認完了:', {
                userId: sessionData.session?.user.id,
                email: sessionData.session?.user.email
              });
            }
          } catch (sessionError) {
            console.error('❌ セッション処理エラー:', sessionError);
          }
          
          console.log('🎯 価値観選択画面に遷移');
          router.replace('/(auth)/values');
        }
      }
    } catch (error) {
      console.error('❌ 認証処理エラー:', error);
      Alert.alert('エラー', '予期しないエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.back();
  };

  const handleCreateAccount = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    if (!isLogin) {
      await handleLogin();
    } else {
      setIsLogin(false);
    }
  };

  const toggleMode = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsLogin(!isLogin);
  };

  // 花びらシステム
  const petals = Array.from({ length: 8 }, (_, i) => (
    <FloatingPetal key={i} delay={i * 1500 + Math.random() * 3000} />
  ));

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
        style={styles.background}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
              <ArrowLeft color="#666" size={24} />
            </TouchableOpacity>
          </Animated.View>

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
          <View style={styles.content}>
            {/* ロゴセクション */}
            <Animated.View entering={FadeInUp.delay(200)} style={styles.logoSection}>
              <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
                <View style={styles.logoIconContainer}>
                  <Animated.View style={heartAnimatedStyle}>
                    <Heart color="#ff6b6b" size={48} fill="#ff6b6b" />
                  </Animated.View>
                  <Animated.View style={[styles.sparkleIcon, sparkleAnimatedStyle]}>
                    <Sparkles color="#deb887" size={24} />
                  </Animated.View>
                </View>
                <Text style={styles.logoText}>VISION MONNY</Text>
                <Text style={styles.logoSubtext}>2人の未来をつくるアプリ</Text>
              </Animated.View>

              <Animated.View entering={FadeInUp.delay(400)} style={styles.welcomeCard}>
                <LinearGradient
                  colors={isLogin ? ['#a8e6cf', '#dcedc1'] : ['#ff9a9e', '#fecfef']}
                  style={styles.welcomeGradient}
                >
                  <Users color="#fff" size={32} />
                  <Text style={styles.welcomeTitle}>
                    {isLogin ? 'おかえりなさい！' : 'ようこそ！'}
                  </Text>
                  <Text style={styles.welcomeSubtitle}>
                    {isLogin 
                      ? 'ふたりの未来づくりを続けましょう' 
                      : 'ふたりの素敵な未来を一緒に作りましょう'
                    }
                  </Text>
                </LinearGradient>
              </Animated.View>
            </Animated.View>

          {/* フォームセクション */}
          <Animated.View entering={FadeInUp.delay(600)} style={styles.formSection}>
            <View style={styles.formCard}>
              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Mail color="#deb887" size={20} />
                  <TextInput
                    style={styles.textInput}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="メールアドレス"
                    placeholderTextColor="#999"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Lock color="#deb887" size={20} />
                  <TextInput
                    style={styles.textInput}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="パスワード"
                    placeholderTextColor="#999"
                    secureTextEntry
                  />
                </View>

                {!isLogin && (
                  <View style={styles.inputWrapper}>
                    <Users color="#deb887" size={20} />
                    <TextInput
                      style={styles.textInput}
                      value={nickname}
                      onChangeText={setNickname}
                      placeholder="ニックネーム"
                      placeholderTextColor="#999"
                      autoCapitalize="none"
                    />
                  </View>
                )}
              </View>

              {isLogin && (
                <Animated.View entering={FadeInLeft.delay(200)}>
                  <TouchableOpacity style={styles.forgotButton}>
                    <Text style={styles.forgotText}>パスワードを忘れた方</Text>
                  </TouchableOpacity>
                </Animated.View>
              )}
            </View>
          </Animated.View>

          {/* ボタンセクション */}
          <Animated.View entering={FadeInDown.delay(800)} style={styles.buttonSection}>
            <TouchableOpacity
              style={styles.primaryButtonContainer}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <LinearGradient
                colors={isLogin ? ['#a8e6cf', '#dcedc1', '#ffd3a5'] : ['#ff9a9e', '#fecfef', '#fecfef']}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>
                  {isLoading 
                    ? '処理中...' 
                    : isLogin 
                      ? 'ログイン' 
                      : 'アカウント作成'
                  }
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>または</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={toggleMode}
              disabled={isLoading}
            >
              <Text style={styles.secondaryButtonText}>
                {isLogin ? 'アカウント作成' : 'ログインに戻る'}
              </Text>
            </TouchableOpacity>

            {!isLogin && (
              <Animated.View entering={FadeInUp.delay(200)} style={styles.termsContainer}>
                <Text style={styles.termsText}>
                  アカウント作成により、
                  <Text style={styles.termsLink}>利用規約</Text>
                  および
                  <Text style={styles.termsLink}>プライバシーポリシー</Text>
                  に同意したものとみなします
                </Text>
              </Animated.View>
            )}
          </Animated.View>
        </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'flex-start',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
    position: 'relative',
  },
  sparkleIcon: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 4,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2c2c2e',
    marginBottom: 8,
    letterSpacing: 1,
  },
  logoSubtext: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  welcomeCard: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 15,
    marginBottom: 32,
  },
  welcomeGradient: {
    padding: 32,
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },
  formSection: {
    marginBottom: 32,
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  inputContainer: {
    gap: 16,
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(222, 184, 135, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  forgotText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  buttonSection: {
    marginTop: 'auto',
    paddingBottom: 32,
  },
  primaryButtonContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 12,
    marginBottom: 20,
  },
  primaryButton: {
    paddingVertical: 18,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(200, 200, 200, 0.3)',
  },
  dividerText: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 16,
    paddingHorizontal: 8,
    fontWeight: '500',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.5)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  termsContainer: {
    marginTop: 20,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 8,
  },
  termsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: '#ff6b6b',
    fontWeight: '600',
  },
});