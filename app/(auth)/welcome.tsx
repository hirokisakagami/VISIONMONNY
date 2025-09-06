import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Users, Sparkles, ArrowRight, Search, UserPlus } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  SlideInLeft,
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  withDelay,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function WelcomeScreen() {
  // アニメーション用
  const heartBeat = useSharedValue(1);
  const sparkleRotation = useSharedValue(0);
  const pathProgress = useSharedValue(0);
  const leftPathScale = useSharedValue(0.8);
  const rightPathScale = useSharedValue(0.8);
  const centerGlow = useSharedValue(0);

  useEffect(() => {
    // ハートビート
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 1500 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      true
    );

    // キラキラ回転
    sparkleRotation.value = withRepeat(
      withTiming(360, { duration: 4000 }),
      -1,
      false
    );

    // 道のアニメーション
    pathProgress.value = withDelay(1000, withTiming(1, { duration: 2000, easing: Easing.out(Easing.cubic) }));
    
    // パスの拡張アニメーション
    leftPathScale.value = withDelay(2500, withSpring(1, { damping: 15, stiffness: 150 }));
    rightPathScale.value = withDelay(2800, withSpring(1, { damping: 15, stiffness: 150 }));

    // 中央のグロー効果
    centerGlow.value = withDelay(1500, withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0.3, { duration: 2000 })
      ),
      -1,
      true
    ));
  }, []);

  const handlePartnerSearch = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push('/(auth)/partner-search');
  };

  const handleCoupleLogin = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push('/(auth)/login');
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotation.value}deg` }],
  }));

  const pathAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pathProgress.value, [0, 1], [0, 1]),
    transform: [{ scaleX: pathProgress.value }],
  }));

  const leftPathAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: leftPathScale.value }],
    opacity: interpolate(leftPathScale.value, [0.8, 1], [0.6, 1]),
  }));

  const rightPathAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rightPathScale.value }],
    opacity: interpolate(rightPathScale.value, [0.8, 1], [0.6, 1]),
  }));

  const centerGlowStyle = useAnimatedStyle(() => ({
    opacity: centerGlow.value,
    transform: [{ scale: 1 + centerGlow.value * 0.1 }],
  }));

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
        style={styles.background}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(200)} style={styles.headerContainer}>
          <Animated.View style={[styles.logoContainer, centerGlowStyle]}>
            <View style={styles.logoBackground}>
              <Animated.View style={[heartAnimatedStyle]}>
                <Heart color="#ff6b6b" size={48} fill="#ff6b6b" />
              </Animated.View>
              <Animated.View style={[styles.sparkleIcon, sparkleAnimatedStyle]}>
                <Sparkles color="#deb887" size={24} />
              </Animated.View>
            </View>
          </Animated.View>
          <Animated.Text entering={FadeInUp.delay(400)} style={styles.title}>VISION MONNY</Animated.Text>
          <Animated.Text entering={FadeInUp.delay(600)} style={styles.subtitle}>あなたの道をお選びください</Animated.Text>
        </Animated.View>

        {/* Path Animation */}
        <View style={styles.pathContainer}>
          <Animated.View style={[styles.centerPath, pathAnimatedStyle]} />
          <Animated.View style={[styles.leftPath, leftPathAnimatedStyle]} />
          <Animated.View style={[styles.rightPath, rightPathAnimatedStyle]} />
          
          {/* Junction Point */}
          <Animated.View style={[styles.junction, centerGlowStyle]}>
            <View style={styles.junctionInner}>
              <Sparkles color="#deb887" size={20} />
            </View>
          </Animated.View>
        </View>

        {/* Choice Cards */}
        <View style={styles.choiceContainer}>
          {/* Left Path - Partner Search */}
          <Animated.View 
            entering={SlideInLeft.delay(3000).springify()} 
            style={styles.leftChoice}
          >
            <TouchableOpacity
              style={styles.choiceCard}
              onPress={handlePartnerSearch}
            >
              <LinearGradient
                colors={['#ff9a9e', '#fad0c4', '#ffd1ff']}
                style={styles.choiceGradient}
              >
                <View style={styles.choiceIcon}>
                  <Search color="#fff" size={32} />
                </View>
                <Text style={styles.choiceTitle}>パートナーを探す</Text>
                <Text style={styles.choiceDescription}>
                  理想のパートナーとの{'\n'}出会いを始めましょう
                </Text>
                <View style={styles.choiceArrow}>
                  <ArrowRight color="#fff" size={20} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Right Path - Couple Login */}
          <Animated.View 
            entering={SlideInRight.delay(3200).springify()} 
            style={styles.rightChoice}
          >
            <TouchableOpacity
              style={styles.choiceCard}
              onPress={handleCoupleLogin}
            >
              <LinearGradient
                colors={['#a8e6cf', '#dcedc8', '#c8e6c9']}
                style={styles.choiceGradient}
              >
                <View style={styles.choiceIcon}>
                  <Animated.View style={heartAnimatedStyle}>
                    <Heart color="#fff" size={32} fill="#fff" />
                  </Animated.View>
                </View>
                <Text style={styles.choiceTitle}>カップルでログイン</Text>
                <Text style={styles.choiceDescription}>
                  一緒に素敵な未来を{'\n'}設計しましょう
                </Text>
                <View style={styles.choiceArrow}>
                  <ArrowRight color="#fff" size={20} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Footer */}
        <Animated.View entering={FadeInUp.delay(3500)} style={styles.footer}>
          <Text style={styles.footerText}>あなたに最適な道へご案内いたします</Text>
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
  headerContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 40,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.3,
    shadowRadius: 25,
    elevation: 20,
    position: 'relative',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  sparkleIcon: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 8,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#2d3748',
    marginBottom: 12,
    letterSpacing: 2,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#718096',
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  pathContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  centerPath: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 100,
    height: 4,
    backgroundColor: 'rgba(222, 184, 135, 0.8)',
    borderRadius: 2,
    marginLeft: -50,
    marginTop: -2,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  leftPath: {
    position: 'absolute',
    top: '50%',
    left: '20%',
    width: 80,
    height: 4,
    backgroundColor: 'rgba(255, 154, 158, 0.8)',
    borderRadius: 2,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
    shadowColor: '#ff9a9e',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  rightPath: {
    position: 'absolute',
    top: '50%',
    right: '20%',
    width: 80,
    height: 4,
    backgroundColor: 'rgba(168, 230, 207, 0.8)',
    borderRadius: 2,
    transform: [{ rotate: '45deg' }],
    marginTop: -2,
    shadowColor: '#a8e6cf',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  junction: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -20,
    marginTop: -20,
  },
  junctionInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 2,
    borderColor: 'rgba(222, 184, 135, 0.5)',
  },
  choiceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 60,
  },
  leftChoice: {
    flex: 1,
    marginRight: 12,
  },
  rightChoice: {
    flex: 1,
    marginLeft: 12,
  },
  choiceCard: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 15,
  },
  choiceGradient: {
    padding: 24,
    alignItems: 'center',
    minHeight: 200,
    justifyContent: 'space-between',
  },
  choiceIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  choiceTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  choiceDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 16,
  },
  choiceArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 40,
    paddingHorizontal: 32,
  },
  footerText: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.3,
    lineHeight: 24,
  },
});