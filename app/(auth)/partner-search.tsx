import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Users, Heart, Search, MessageCircle } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
  FadeInLeft,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

export default function PartnerSearchScreen() {
  const handleBackPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.back();
  };

  const handleComingSoon = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    Alert.alert(
      '準備中',
      'パートナー探し機能は現在開発中です。\n近日公開予定ですので、もうしばらくお待ちください。',
      [{ text: 'わかりました', style: 'default' }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
        style={styles.background}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <ArrowLeft color="#666" size={24} />
          </TouchableOpacity>
        </Animated.View>

        {/* Main Content */}
        <View style={styles.mainContent}>
          <Animated.View entering={FadeInUp.delay(200)} style={styles.titleContainer}>
            <View style={styles.iconContainer}>
              <Users color="#ff6b6b" size={48} />
            </View>
            <Text style={styles.title}>パートナー探し</Text>
            <Text style={styles.subtitle}>
              あなたと価値観の合う{'\n'}
              素敵なパートナーを見つけましょう
            </Text>
          </Animated.View>

          <View style={styles.featuresContainer}>
            <Animated.View entering={FadeInLeft.delay(400)} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Heart color="#ff6b6b" size={24} />
              </View>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>価値観マッチング</Text>
                <Text style={styles.featureDescription}>
                  お互いの価値観や将来の目標を基に、相性の良いパートナーをご紹介
                </Text>
              </View>
            </Animated.View>

            <Animated.View entering={FadeInLeft.delay(500)} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Search color="#4ecdc4" size={24} />
              </View>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>安心・安全</Text>
                <Text style={styles.featureDescription}>
                  本人確認済みのユーザーのみ。真剣な出会いをサポート
                </Text>
              </View>
            </Animated.View>

            <Animated.View entering={FadeInLeft.delay(600)} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <MessageCircle color="#feca57" size={24} />
              </View>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>未来設計サポート</Text>
                <Text style={styles.featureDescription}>
                  出会いから将来設計まで、2人の関係を長期的にサポート
                </Text>
              </View>
            </Animated.View>
          </View>

          <Animated.View entering={FadeInUp.delay(800)} style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.comingSoonButton}
              onPress={handleComingSoon}
            >
              <LinearGradient
                colors={['#ff9a9e', '#fecfef']}
                style={styles.buttonGradient}
              >
                <Users color="#fff" size={24} />
                <Text style={styles.buttonText}>パートナー探しを始める</Text>
                <Text style={styles.comingSoonLabel}>準備中</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.noteText}>
              現在、より良いマッチング機能を開発中です。{'\n'}
              近日公開予定ですので、もうしばらくお待ちください。
            </Text>
          </Animated.View>
        </View>

        {/* Footer */}
        <Animated.View entering={FadeInUp.delay(1000)} style={styles.footerContainer}>
          <TouchableOpacity
            style={styles.existingUserButton}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={styles.existingUserText}>
              既にアカウントをお持ちの方は
            </Text>
            <Text style={styles.loginText}>こちらからログイン</Text>
          </TouchableOpacity>
        </Animated.View>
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
  mainContent: {
    flex: 1,
    paddingHorizontal: 24,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2c2c2e',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresContainer: {
    marginBottom: 40,
    gap: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  actionContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  comingSoonButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#ff9a9e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 24,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
    gap: 12,
    position: 'relative',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  comingSoonLabel: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#feca57',
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  noteText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  footerContainer: {
    paddingHorizontal: 24,
    paddingBottom: 50,
    paddingTop: 20,
    alignItems: 'center',
  },
  existingUserButton: {
    alignItems: 'center',
  },
  existingUserText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  loginText: {
    fontSize: 16,
    color: '#ff6b6b',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});