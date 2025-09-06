import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Users, Send, Heart, CheckCircle } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
} from 'react-native-reanimated';
import WaitingAnimation from '@/components/WaitingAnimation';
import { useAuth } from '@/hooks/useAuth';
import { useInviteCode } from '@/hooks/useInviteCode';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';

export default function WaitingScreen() {
  const { user } = useAuth();
  const { inviteCode, createInviteCode, loading } = useInviteCode();

  const handleShareInvite = async () => {
    try {
      // 招待コードを生成または取得
      const code = await createInviteCode();
      
      if (!code) {
        Alert.alert('エラー', '招待コードの生成に失敗しました');
        return;
      }

      // 共有メッセージを作成
      const shareMessage = `towayのメッセージ文に招待コードはこちらです。入力して一緒に未来をつくりましょう！

招待コード: ${code}

toway - ふたりの未来をつなぐ`;

      console.log('📝 共有メッセージ作成:', shareMessage);

      // クリップボードにコピー
      await Clipboard.setStringAsync(shareMessage);
      console.log('📋 クリップボードにコピー完了');

      // 共有機能を起動
      console.log('🔗 共有機能開始');
      
      // 共有オプションを表示
      Alert.alert(
        'パートナーを招待',
        `招待コード: ${code}\n\nどの方法で送信しますか？`,
        [
          { text: 'キャンセル', style: 'cancel' },
          { 
            text: 'LINEで送る', 
            onPress: async () => {
              try {
                const lineUrl = `https://line.me/R/msg/text/?${encodeURIComponent(shareMessage)}`;
                const canOpen = await Linking.canOpenURL(lineUrl);
                if (canOpen) {
                  await Linking.openURL(lineUrl);
                } else {
                  Alert.alert('LINEがインストールされていません', 'LINEをインストールしてからお試しください。');
                }
              } catch (error) {
                console.log('❌ LINE送信エラー:', error);
                Alert.alert('エラー', 'LINEでの送信に失敗しました');
              }
            }
          },
          { 
            text: 'メールで送る', 
            onPress: async () => {
              try {
                const mailUrl = `mailto:?subject=${encodeURIComponent('toway招待コード')}&body=${encodeURIComponent(shareMessage)}`;
                const canOpen = await Linking.canOpenURL(mailUrl);
                if (canOpen) {
                  await Linking.openURL(mailUrl);
                } else {
                  Alert.alert('メールアプリが利用できません', 'メールアプリを設定してからお試しください。');
                }
              } catch (error) {
                console.log('❌ メール送信エラー:', error);
                Alert.alert('エラー', 'メールでの送信に失敗しました');
              }
            }
          },
          { 
            text: 'クリップボードにコピー', 
            onPress: async () => {
              try {
                await Clipboard.setStringAsync(shareMessage);
                console.log('📋 クリップボードにコピー完了');
                Alert.alert(
                  'コピー完了',
                  '招待コードをクリップボードにコピーしました。\n\n他のアプリに貼り付けて送信してください。',
                  [{ text: 'OK' }]
                );
              } catch (error) {
                console.log('❌ クリップボードコピーエラー:', error);
                Alert.alert('エラー', 'クリップボードへのコピーに失敗しました');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('招待共有エラー:', error);
      Alert.alert('エラー', '招待の共有に失敗しました');
    }
  };

  const handleStartEarly = () => {
    console.log('🚀 さきにはじめる - 合流画面へ遷移', {
      userExists: !!user,
      userId: user?.id,
      email: user?.email
    });
    router.push('/(main)/matching');
  };
  return (
    <LinearGradient
      colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
      style={styles.container}
    >
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Animated.View entering={FadeInUp.delay(200)} style={styles.headerCard}>
          <View style={styles.iconContainer}>
            <CheckCircle size={32} color="#4a5568" />
          </View>
          <Text style={styles.title}>申請完了！</Text>
          <Text style={styles.subtitle}>パートナーをお待ちしています</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400)} style={styles.animationContainer}>
          <WaitingAnimation />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(600)} style={styles.messageContainer}>
          <View style={styles.messageCard}>
            <View style={styles.heartIconContainer}>
              <Heart size={28} color="#deb887" fill="#deb887" />
            </View>
            <Text style={styles.messageTitle}>もうすぐふたりの未来が始まります</Text>
            <Text style={styles.messageText}>
              あなたの価値観診断が完了しました。{'\n'}
              パートナーも同じ診断を完了すると、{'\n'}
              最適な関係構築をサポートします。
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(800)} style={styles.actionContainer}>
          <TouchableOpacity 
            style={styles.inviteButton} 
            onPress={handleShareInvite}
            disabled={loading}
          >
            <LinearGradient
              colors={['#deb887', '#c9a876', '#b89865']}
              style={styles.gradientButton}
            >
              <Send color="white" size={20} />
              <Text style={styles.inviteButtonText}>
                {loading ? '生成中...' : 'パートナーを招待する'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          
          <Text style={styles.inviteDescription}>
            招待リンクを送って、パートナーにも診断を受けてもらいましょう
          </Text>
          
          <Text style={styles.startEarlyDescription}>
            あとからパートナーを招待できます
          </Text>
          
          <TouchableOpacity 
            style={styles.startEarlyButton} 
            onPress={handleStartEarly}
          >
            <Text style={styles.startEarlyButtonText}>さきにはじめる</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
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
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  headerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 20,
    marginTop: 40,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(222, 184, 135, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.3)',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2d3748',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  animationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 40,
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  messageCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  heartIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(222, 184, 135, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.3)',
  },
  messageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2d3748',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  messageText: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 24,
    letterSpacing: 0.3,
  },
  actionContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  inviteButton: {
    borderRadius: 16,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
    overflow: 'hidden',
  },
  gradientButton: {
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
  },
  inviteButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  inviteDescription: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
    letterSpacing: 0.3,
  },
  startEarlyDescription: {
    fontSize: 14,
    color: '#a0aec0',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 12,
    lineHeight: 20,
    letterSpacing: 0.3,
  },
  startEarlyButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderWidth: 1,
    borderColor: 'rgba(222, 184, 135, 0.5)',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  startEarlyButtonText: {
    color: '#deb887',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});