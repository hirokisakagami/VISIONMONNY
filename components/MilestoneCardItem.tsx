import React from 'react';
import { View, Text, Dimensions } from 'react-native';
import Animated, { 
  FadeInLeft,
  FadeInRight,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { width: screenWidth } = Dimensions.get('window');

interface MilestoneCardItemProps {
  milestone: string;
  index: number;
  isEven: boolean;
  getStepColor: (index: number) => string;
}

export default function MilestoneCardItem({ 
  milestone, 
  index, 
  isEven, 
  getStepColor 
}: MilestoneCardItemProps) {
  const delay = 800 + index * 150;
  
  // 各カードの個別アニメーション
  const cardScale = useSharedValue(1);
  const cardRotation = useSharedValue(0);
  const cardY = useSharedValue(0);
  
  React.useEffect(() => {
    // ホバー風の微細な動き
    cardScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 3000 + index * 200 }),
        withTiming(1, { duration: 3000 + index * 200 })
      ),
      -1,
      true
    );
    
    // 微細な回転
    cardRotation.value = withRepeat(
      withSequence(
        withTiming(isEven ? 1 : -1, { duration: 4000 + index * 300 }),
        withTiming(isEven ? -1 : 1, { duration: 4000 + index * 300 })
      ),
      -1,
      true
    );
    
    // 縦方向の浮遊
    cardY.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 2500 + index * 150 }),
        withTiming(3, { duration: 2500 + index * 150 })
      ),
      -1,
      true
    );
  }, [index, isEven]);
  
  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: cardScale.value },
      { rotate: `${cardRotation.value}deg` },
      { translateY: cardY.value }
    ],
  }));

  return (
    <Animated.View 
      entering={isEven ? FadeInLeft.delay(delay) : FadeInRight.delay(delay)}
      style={[
        styles.milestoneRow,
        isEven ? styles.milestoneRowLeft : styles.milestoneRowRight
      ]}
    >
      {/* タイムライン線 */}
      <View style={styles.timelineLine}>
        <View style={[styles.timelineDot, { backgroundColor: getStepColor(index) }]}>
          <Text style={styles.timelineDotText}>{index + 1}</Text>
        </View>
        {index < 9 && <View style={styles.timelineConnector} />}
      </View>

      {/* マイルストーンカード */}
      <Animated.View style={[
        styles.milestoneCard,
        { backgroundColor: getStepColor(index) + '15' },
        isEven ? styles.cardLeft : styles.cardRight,
        cardAnimatedStyle
      ]}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, { backgroundColor: getStepColor(index) }]}>
            <Text style={styles.cardIconText}>{milestone.split(' ')[0]}</Text>
          </View>
          <View style={styles.cardBadge}>
            <Text style={styles.cardBadgeText}>STEP {index + 1}</Text>
          </View>
        </View>
        
        <Text style={styles.milestoneText}>
          {milestone.substring(milestone.indexOf(' ') + 1)}
        </Text>

        {/* 装飾要素 */}
        <View style={styles.cardDecorations}>
          <View style={[styles.decorationDot, { backgroundColor: getStepColor(index) + '40' }]} />
          <View style={[styles.decorationDot, { backgroundColor: getStepColor(index) + '60' }]} />
          <View style={[styles.decorationDot, { backgroundColor: getStepColor(index) + '80' }]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = {
  milestoneRow: {
    flexDirection: 'row' as const,
    marginBottom: 32,
    alignItems: 'flex-start' as const,
  },
  milestoneRowLeft: {
    justifyContent: 'flex-start' as const,
  },
  milestoneRowRight: {
    justifyContent: 'flex-end' as const,
    flexDirection: 'row-reverse' as const,
  },
  timelineLine: {
    alignItems: 'center' as const,
    marginHorizontal: 16,
  },
  timelineDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  timelineDotText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700' as const,
  },
  timelineConnector: {
    width: 3,
    height: 60,
    backgroundColor: '#e1e5e9',
    marginTop: 8,
  },
  milestoneCard: {
    flex: 1,
    maxWidth: screenWidth * 0.65,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  cardLeft: {
    marginRight: 8,
  },
  cardRight: {
    marginLeft: 8,
  },
  cardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  cardIconText: {
    fontSize: 18,
  },
  cardBadge: {
    backgroundColor: 'rgba(222, 184, 135, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  cardBadgeText: {
    fontSize: 12,
    color: '#deb887',
    fontWeight: '700' as const,
  },
  milestoneText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500' as const,
    lineHeight: 22,
    marginBottom: 16,
  },
  cardDecorations: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    gap: 4,
  },
  decorationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
};