import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  Easing,
} from 'react-native-reanimated';

const { width: screenWidth } = Dimensions.get('window');
const containerSize = Math.min(screenWidth - 48, 350);

interface BubbleSelectorProps {
  options: Array<{ key: string; label: string }>;
  selectedValues: string[];
  onValueSelect: (value: string) => void;
  maxSelections: number;
}

// Color palette for gradient design
const colors = [
  '#deb887', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', 
  '#ff9ff3', '#54a0ff', '#5f27cd', '#e17055', '#a29bfe', '#fd79a8'
];

export default function BubbleSelector({ options, selectedValues, onValueSelect, maxSelections }: BubbleSelectorProps) {
  // Generate balloon positions based on options count
  const generatePositions = (count: number) => {
    const positions = [];
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      
      // Add some randomness to avoid perfect grid
      const baseX = (col + 0.5) / cols;
      const baseY = (row + 0.5) / rows;
      
      const randomOffsetX = (Math.random() - 0.5) * 0.15;
      const randomOffsetY = (Math.random() - 0.5) * 0.15;
      
      positions.push({
        x: Math.max(0.1, Math.min(0.9, baseX + randomOffsetX)),
        y: Math.max(0.1, Math.min(0.9, baseY + randomOffsetY))
      });
    }
    return positions;
  };

  const positions = generatePositions(options.length);

  const renderBalloon = (option: typeof options[0], index: number) => {
    const translateY = useSharedValue(0);
    const translateX = useSharedValue(0);
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const isSelected = selectedValues.includes(option.key);
    const position = positions[index];
    const color = colors[index % colors.length];

    useEffect(() => {
      // 軽やかな浮遊アニメーション
      translateY.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(8, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );

      translateX.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(4, { duration: 3000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }, []);

    const tapGesture = Gesture.Tap()
      .onStart(() => {
        // 破裂効果
        scale.value = withSequence(
          withTiming(1.3, { duration: 100 }),
          withTiming(0.8, { duration: 100 }),
          withTiming(1, { duration: 200 })
        );
        
        opacity.value = withSequence(
          withTiming(0.3, { duration: 100 }),
          withTiming(1, { duration: 200 })
        );
        
        runOnJS(onValueSelect)(option.key);
      });

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value }
      ],
      opacity: opacity.value,
    }));

    return (
      <View
        key={option.key}
        style={[
          styles.balloonWrapper,
          {
            left: position.x * (containerSize - 80),
            top: position.y * (containerSize - 80),
          },
        ]}
      >
        <GestureDetector gesture={tapGesture}>
          <Animated.View style={[styles.balloonContainer, animatedStyle]}>
            <View
              style={[
                styles.balloon,
                {
                  backgroundColor: color,
                  borderColor: isSelected ? '#fff' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: isSelected ? 3 : 1,
                },
              ]}
            >
              {/* 風船のハイライト */}
              <View style={styles.balloonHighlight} />
              
              <Text style={styles.balloonLabel}>
                {option.label}
              </Text>
              
              {isSelected && (
                <View style={styles.selectedIndicator}>
                  <Text style={styles.checkmark}>✓</Text>
                </View>
              )}
            </View>
            
            {/* 風船の糸 */}
            <View style={styles.balloonString} />
          </Animated.View>
        </GestureDetector>
      </View>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={[styles.playground, { width: containerSize, height: containerSize }]}>
        <View style={styles.backgroundGradient} />
        {options.map((option, index) => renderBalloon(option, index))}
      </View>
      <Text style={styles.instruction}>
        風船をタップして{maxSelections}つ選んでください ({selectedValues.length}/{maxSelections})
      </Text>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  playground: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(222, 184, 135, 0.05)',
  },
  balloonWrapper: {
    position: 'absolute',
  },
  balloonContainer: {
    alignItems: 'center',
  },
  balloon: {
    width: 70,
    height: 85,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    position: 'relative',
  },
  balloonHighlight: {
    position: 'absolute',
    top: 15,
    left: 20,
    width: 20,
    height: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 10,
  },
  balloonLabel: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    zIndex: 1,
  },
  selectedIndicator: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  checkmark: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '700',
  },
  balloonString: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    marginTop: -2,
  },
  instruction: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});