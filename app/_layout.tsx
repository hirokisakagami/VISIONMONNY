import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet } from 'react-native';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useAuth } from '@/hooks/useAuth';
import { router } from 'expo-router';
import WaitingAnimation from '@/components/WaitingAnimation';

export default function RootLayout() {
  useFrameworkReady();
  const { user, loading } = useAuth();

  useEffect(() => {
    // ローディング中は何もしない（重要：これがないとuser=nullの瞬間にリダイレクトが発火）
    if (loading) return;

    if (!user) {
      // 未認証の場合はウェルカム画面へ
      router.replace('/(auth)/welcome');
    }
    // 認証済みの場合は何もしない（各画面で個別に遷移制御）
  }, [user, loading]); // loadingが重要：これがfalseになるまで遷移しない

  // 認証状態のローディング中
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <WaitingAnimation />
        <Text style={styles.loadingText}>認証状態を確認しています...</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(main)" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafb',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 24,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});