import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, Calendar, CircleCheck as CheckCircle, Circle, Gift, Users, TrendingUp, Clock, Target, Heart, Star, ArrowRight } from 'lucide-react-native';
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
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useCoupleTimer } from '@/hooks/useCoupleTimer';

const { width: screenWidth } = Dimensions.get('window');

interface Service {
  id: string;
  name: string;
  description: string;
  benefit: string;
  condition: string;
  userCompleted: boolean;
  partnerCompleted: boolean;
  category: 'finance' | 'lifestyle' | 'health' | 'learning';
  estimatedEarning: string;
}

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export default function CreateScreen() {
  const { countdown, isGiftAvailable, loading: timerLoading } = useCoupleTimer();
  const [services, setServices] = useState<Service[]>([
    {
      id: '1',
      name: '楽天カード',
      description: '2人で楽天経済圏を活用して日常の買い物でポイント還元',
      benefit: '年間約3万円相当のポイント獲得',
      condition: '2人とも楽天カードを作成し、月5万円以上利用',
      userCompleted: true,
      partnerCompleted: false,
      category: 'finance',
      estimatedEarning: '30,000円/年',
    },
    {
      id: '2',
      name: 'ふるさと納税',
      description: '2人で協力してふるさと納税の上限を最大活用',
      benefit: '実質2,000円で年間10万円相当の返礼品',
      condition: '2人合わせて年間15万円以上のふるさと納税実施',
      userCompleted: false,
      partnerCompleted: false,
      category: 'finance',
      estimatedEarning: '100,000円相当/年',
    },
    {
      id: '3',
      name: 'つみたてNISA',
      description: '2人で長期投資を始めて将来の資産形成',
      benefit: '20年後に約1,600万円の資産形成見込み',
      condition: '2人とも月33,333円の積立投資を1年継続',
      userCompleted: false,
      partnerCompleted: true,
      category: 'finance',
      estimatedEarning: '16,000,000円/20年',
    },
    {
      id: '4',
      name: 'ペアでフィットネス',
      description: '2人で健康管理アプリを使って運動習慣を作る',
      benefit: '健康維持と医療費削減、保険料優遇',
      condition: '2人とも月20日以上の運動記録を6ヶ月継続',
      userCompleted: false,
      partnerCompleted: false,
      category: 'health',
      estimatedEarning: '50,000円節約/年',
    },
    {
      id: '5',
      name: 'スキルシェア',
      description: '2人でオンライン講座を受講してスキルアップ',
      benefit: '副業収入の増加と転職時の年収アップ',
      condition: '2人とも1つ以上の資格取得または講座修了',
      userCompleted: true,
      partnerCompleted: false,
      category: 'learning',
      estimatedEarning: '200,000円/年',
    },
  ]);

  const [canClaimGift, setCanClaimGift] = useState(false);

  // アニメーション用
  const giftRotation = useSharedValue(0);
  const sparkleScale = useSharedValue(1);
  const heartBeat = useSharedValue(1);

  useEffect(() => {
    // ギフトアイコンの回転
    giftRotation.value = withRepeat(
      withTiming(360, { duration: 8000 }),
      -1,
      false
    );

    // キラキラアニメーション
    sparkleScale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 1000 }),
        withTiming(0.8, { duration: 1000 })
      ),
      -1,
      true
    );

    // ハートビート
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 800 }),
        withTiming(1, { duration: 800 })
      ),
      -1,
      true
    );
  }, []);

  // 365日経過でギフト受け取り可能
  useEffect(() => {
    if (isGiftAvailable) {
      setCanClaimGift(true);
    }
  }, [isGiftAvailable]);

  const toggleServiceCompletion = (serviceId: string, isUser: boolean) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setServices(prev => prev.map(service => {
      if (service.id === serviceId) {
        return {
          ...service,
          [isUser ? 'userCompleted' : 'partnerCompleted']: !service[isUser ? 'userCompleted' : 'partnerCompleted']
        };
      }
      return service;
    }));
  };

  const handleClaimGift = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    Alert.alert(
      '🎉 おめでとうございます！',
      '1年間お疲れさまでした！\n\n2万円分のギフトコードを発行いたします。\n\n次の未来づくりも一緒に頑張りましょう！',
      [
        { 
          text: 'ギフトを受け取る', 
          onPress: () => {
            Alert.alert('ギフトコード', 'TOWAY-2024-LOVE-GIFT\n\n（デモ用コード）');
          }
        }
      ]
    );
  };

  const getCompletionRate = () => {
    const totalConditions = services.length * 2; // 各サービスでユーザーとパートナーの2つの条件
    const completedConditions = services.reduce((acc, service) => {
      return acc + (service.userCompleted ? 1 : 0) + (service.partnerCompleted ? 1 : 0);
    }, 0);
    return (completedConditions / totalConditions) * 100;
  };

  const getCategoryIcon = (category: Service['category']) => {
    switch (category) {
      case 'finance': return <TrendingUp color="#4ecdc4" size={20} />;
      case 'health': return <Heart color="#ff6b6b" size={20} />;
      case 'learning': return <Star color="#feca57" size={20} />;
      case 'lifestyle': return <Users color="#96ceb4" size={20} />;
      default: return <Circle color="#999" size={20} />;
    }
  };

  const giftAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${giftRotation.value}deg` }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkleScale.value }],
  }));

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const renderService = (service: Service, index: number) => {
    const bothCompleted = service.userCompleted && service.partnerCompleted;
    const delay = index * 100;

    return (
      <Animated.View 
        key={service.id}
        entering={FadeInUp.delay(600 + delay)}
        style={[
          styles.serviceCard,
          bothCompleted && styles.serviceCardCompleted
        ]}
      >
        <View style={styles.serviceHeader}>
          <View style={styles.serviceIconContainer}>
            {getCategoryIcon(service.category)}
          </View>
          <View style={styles.serviceInfo}>
            <Text style={styles.serviceName}>{service.name}</Text>
            <Text style={styles.serviceEarning}>{service.estimatedEarning}</Text>
          </View>
          {bothCompleted && (
            <Animated.View style={heartAnimatedStyle}>
              <CheckCircle color="#4CAF50" size={24} fill="#4CAF50" />
            </Animated.View>
          )}
        </View>

        <Text style={styles.serviceDescription}>{service.description}</Text>
        <Text style={styles.serviceBenefit}>💰 {service.benefit}</Text>
        <Text style={styles.serviceCondition}>🎯 {service.condition}</Text>

        <View style={styles.progressContainer}>
          <View style={styles.progressRow}>
            <TouchableOpacity
              style={styles.progressItem}
              onPress={() => toggleServiceCompletion(service.id, true)}
            >
              {service.userCompleted ? (
                <CheckCircle color="#4CAF50" size={20} fill="#4CAF50" />
              ) : (
                <Circle color="#ccc" size={20} />
              )}
              <Text style={[
                styles.progressText,
                service.userCompleted && styles.progressTextCompleted
              ]}>
                あなた
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.progressItem}
              onPress={() => toggleServiceCompletion(service.id, false)}
            >
              {service.partnerCompleted ? (
                <CheckCircle color="#4CAF50" size={20} fill="#4CAF50" />
              ) : (
                <Circle color="#ccc" size={20} />
              )}
              <Text style={[
                styles.progressText,
                service.partnerCompleted && styles.progressTextCompleted
              ]}>
                パートナー
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    );
  };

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
            <Animated.View style={[styles.iconContainer, sparkleAnimatedStyle]}>
              <Sparkles color="#deb887" size={48} />
            </Animated.View>
            <Text style={styles.title}>未来をつくる</Text>
            <Text style={styles.subtitle}>2人で使えるサービスで一緒に稼ぐ</Text>
          </Animated.View>

          {/* Countdown Timer */}
          <Animated.View entering={FadeInUp.delay(400)} style={styles.countdownContainer}>
            <View style={styles.countdownCard}>
              <Calendar color="#deb887" size={24} />
              <Text style={styles.countdownTitle}>2人の未来づくり開始から</Text>
              <View style={styles.countdownNumbers}>
                <View style={styles.countdownItem}>
                  <Text style={styles.countdownNumber}>{countdown.days}</Text>
                  <Text style={styles.countdownLabel}>日</Text>
                </View>
                <Text style={styles.countdownSeparator}>:</Text>
                <View style={styles.countdownItem}>
                  <Text style={styles.countdownNumber}>{countdown.hours}</Text>
                  <Text style={styles.countdownLabel}>時間</Text>
                </View>
                <Text style={styles.countdownSeparator}>:</Text>
                <View style={styles.countdownItem}>
                  <Text style={styles.countdownNumber}>{countdown.minutes}</Text>
                  <Text style={styles.countdownLabel}>分</Text>
                </View>
                <Text style={styles.countdownSeparator}>:</Text>
                <View style={styles.countdownItem}>
                  <Text style={styles.countdownNumber}>{countdown.seconds}</Text>
                  <Text style={styles.countdownLabel}>秒</Text>
                </View>
              </View>
              <Text style={styles.countdownSubtext}>
                365日達成まで残り {Math.max(0, 365 - countdown.days)} 日
              </Text>
            </View>
          </Animated.View>

          {/* Progress Overview */}
          <Animated.View entering={FadeInUp.delay(500)} style={styles.progressOverview}>
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Target color="#deb887" size={24} />
                <Text style={styles.progressTitle}>達成状況</Text>
                <Text style={styles.progressPercentage}>{Math.round(getCompletionRate())}%</Text>
              </View>
              
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarTrack}>
                  <View 
                    style={[
                      styles.progressBarFill,
                      { width: `${getCompletionRate()}%` }
                    ]} 
                  />
                </View>
              </View>
              
              <Text style={styles.progressDescription}>
                2人で条件を達成すると、1年後に2万円分のギフトがもらえます
              </Text>
            </View>
          </Animated.View>

          {/* Services List */}
          <View style={styles.servicesContainer}>
            <Animated.View entering={FadeInUp.delay(600)} style={styles.servicesHeader}>
              <Text style={styles.servicesTitle}>💰 2人で稼げるサービス</Text>
              <Text style={styles.servicesSubtitle}>
                実際に使えて、無駄のない厳選サービス
              </Text>
            </Animated.View>

            {services.map(renderService)}
          </View>

          {/* Gift Claim Section */}
          <Animated.View entering={FadeInUp.delay(800 + services.length * 100)} style={styles.giftContainer}>
            <View style={styles.giftCard}>
              <Animated.View style={[styles.giftIcon, giftAnimatedStyle]}>
                <Gift color="#ffd700" size={32} />
              </Animated.View>
              
              <Text style={styles.giftTitle}>🎁 1年後のギフト</Text>
              <Text style={styles.giftDescription}>
                全条件達成から1年後に{'\n'}
                <Text style={styles.giftAmount}>2万円分のギフト</Text>が受け取れます
              </Text>
              
              <TouchableOpacity
                style={[
                  styles.claimButton,
                  canClaimGift ? styles.claimButtonActive : styles.claimButtonInactive
                ]}
                onPress={handleClaimGift}
                disabled={!canClaimGift}
              >
                <Text style={[
                  styles.claimButtonText,
                  canClaimGift && styles.claimButtonTextActive
                ]}>
                  {canClaimGift ? '次のみらいをつくる' : `あと${Math.max(0, 365 - countdown.days)}日`}
                </Text>
                {canClaimGift && <ArrowRight color="white" size={20} />}
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Relationship Message */}
          <Animated.View entering={FadeInUp.delay(1000 + services.length * 100)} style={styles.relationshipContainer}>
            <View style={styles.relationshipCard}>
              <Heart color="#ff6b6b" size={24} fill="#ff6b6b" />
              <Text style={styles.relationshipTitle}>2人で未来を見るから、関係が続く</Text>
              <Text style={styles.relationshipDescription}>
                一緒に目標に向かって頑張ることで、{'\n'}
                より深い絆と信頼関係を築いていけます
              </Text>
            </View>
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
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#deb887',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#d2b48c',
    fontWeight: '500',
    textAlign: 'center',
  },
  countdownContainer: {
    marginBottom: 24,
  },
  countdownCard: {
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
  countdownTitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    marginBottom: 16,
    textAlign: 'center',
  },
  countdownNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  countdownItem: {
    alignItems: 'center',
    minWidth: 50,
  },
  countdownNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#deb887',
  },
  countdownLabel: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  countdownSeparator: {
    fontSize: 20,
    color: '#deb887',
    fontWeight: '700',
    marginHorizontal: 8,
  },
  countdownSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  progressOverview: {
    marginBottom: 32,
  },
  progressCard: {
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
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flex: 1,
  },
  progressPercentage: {
    fontSize: 20,
    fontWeight: '700',
    color: '#deb887',
  },
  progressBarContainer: {
    marginBottom: 12,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#deb887',
    borderRadius: 4,
  },
  progressDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  servicesContainer: {
    marginBottom: 32,
  },
  servicesHeader: {
    marginBottom: 24,
  },
  servicesTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  servicesSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  serviceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  serviceCardCompleted: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(200, 255, 200, 0.3)',
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  serviceIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  serviceEarning: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  serviceDescription: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
    marginBottom: 12,
  },
  serviceBenefit: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 8,
  },
  serviceCondition: {
    fontSize: 14,
    color: '#ff9500',
    fontWeight: '600',
    marginBottom: 16,
  },
  progressContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  progressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f8fafb',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  progressTextCompleted: {
    color: '#4CAF50',
    fontWeight: '700',
  },
  giftContainer: {
    marginBottom: 32,
  },
  giftCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 2,
    borderColor: '#ffd700',
  },
  giftIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff9e6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  giftTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  giftDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  giftAmount: {
    color: '#ffd700',
    fontWeight: '700',
    fontSize: 18,
  },
  claimButton: {
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  claimButtonActive: {
    backgroundColor: '#ffd700',
  },
  claimButtonInactive: {
    backgroundColor: '#ccc',
  },
  claimButtonText: {
    fontSize: 18,
    fontWeight: '700',
  },
  claimButtonTextActive: {
    color: 'white',
  },
  relationshipContainer: {
    marginBottom: 40,
  },
  relationshipCard: {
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
    borderColor: 'rgba(255, 107, 107, 0.2)',
  },
  relationshipTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  relationshipDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});
