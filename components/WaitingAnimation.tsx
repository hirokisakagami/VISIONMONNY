import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  interpolate,
} from 'react-native-reanimated';

export default function WaitingAnimation() {
  const heart1Scale = useSharedValue(1);
  const heart2Scale = useSharedValue(1);
  const heart3Scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    // Heart pulsing animations with staggered timing
    heart1Scale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      false
    );

    heart2Scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 333 }),
        withTiming(1.3, { duration: 1000 }),
        withTiming(1, { duration: 1000 }),
        withTiming(1, { duration: 333 })
      ),
      -1,
      false
    );

    heart3Scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 667 }),
        withTiming(1.15, { duration: 1000 }),
        withTiming(1, { duration: 1000 }),
        withTiming(1, { duration: 667 })
      ),
      -1,
      false
    );

    // Gentle rotation
    rotation.value = withRepeat(
      withTiming(360, { duration: 10000 }),
      -1,
      false
    );

    // Opacity pulsing
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0.6, { duration: 2000 })
      ),
      -1,
      true
    );
  }, []);

  const heart1Style = useAnimatedStyle(() => ({
    transform: [{ scale: heart1Scale.value }],
  }));

  const heart2Style = useAnimatedStyle(() => ({
    transform: [{ scale: heart2Scale.value }],
  }));

  const heart3Style = useAnimatedStyle(() => ({
    transform: [{ scale: heart3Scale.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.heartsContainer, containerStyle]}>
        {/* Center heart */}
        <Animated.View style={[styles.heart, styles.centerHeart, heart1Style]}>
          <View style={[styles.heartShape, { backgroundColor: '#deb887' }]} />
        </Animated.View>

        {/* Orbiting hearts */}
        <Animated.View style={[styles.heart, styles.topHeart, heart2Style]}>
          <View style={[styles.heartShape, { backgroundColor: '#f5deb3' }]} />
        </Animated.View>

        <Animated.View style={[styles.heart, styles.bottomHeart, heart3Style]}>
          <View style={[styles.heartShape, { backgroundColor: '#d2b48c' }]} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartsContainer: {
    width: 160,
    height: 160,
    position: 'relative',
  },
  heart: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerHeart: {
    top: 60,
    left: 60,
    width: 40,
    height: 40,
  },
  topHeart: {
    top: 20,
    left: 70,
    width: 24,
    height: 24,
  },
  bottomHeart: {
    bottom: 20,
    right: 70,
    width: 28,
    height: 28,
  },
  heartShape: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
});