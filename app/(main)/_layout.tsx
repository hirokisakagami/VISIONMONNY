import { Tabs } from 'expo-router';
import { MessageCircle, Sparkles, LogOut, User, Users } from 'lucide-react-native';
import { TouchableOpacity, Alert, Platform } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useMatching } from '@/hooks/useMatching';

export default function MainLayout() {
  const { signOut } = useAuth();
  const { isMatched } = useMatching();

  const handleSignOut = async () => {
    console.log('🚪 メインレイアウトからログアウト処理開始...');
    
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    
    Alert.alert(
      'ログアウト',
      'ログアウトしますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'ログアウト',
          style: 'destructive',
          onPress: async () => {
            console.log('🚪 ログアウト確定 - 処理実行中...');
            try {
              const { error } = await signOut();
              if (error) {
                console.error('❌ ログアウトエラー:', error);
              } else {
                console.log('✅ ログアウト処理完了');
              }
              // useAuthのuseEffectでリダイレクトが自動実行される
            } catch (error) {
              console.error('❌ ログアウト処理エラー:', error);
              // エラーでもリダイレクトは実行される
            }
          },
        },
      ]
    );
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          shadowColor: '#4a5568',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 5,
        },
        headerTitleStyle: {
          color: '#2d3748',
          fontWeight: '700',
          fontSize: 18,
          letterSpacing: 0.5,
        },
        headerRight: () => (
          <TouchableOpacity
            onPress={handleSignOut}
            style={{
              marginRight: 16,
              backgroundColor: 'rgba(222, 184, 135, 0.1)',
              borderRadius: 20,
              padding: 8,
              borderWidth: 1,
              borderColor: 'rgba(222, 184, 135, 0.3)',
            }}
          >
            <LogOut color="#deb887" size={20} />
          </TouchableOpacity>
        ),
        tabBarStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderTopWidth: 1,
          borderTopColor: 'rgba(255, 255, 255, 0.2)',
          paddingBottom: 12,
          paddingTop: 12,
          height: 78,
          shadowColor: '#4a5568',
          shadowOffset: { width: 0, height: -8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 12,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          position: 'absolute',
        },
        tabBarActiveTintColor: '#deb887',
        tabBarInactiveTintColor: '#a0aec0',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 6,
          letterSpacing: 0.3,
        },
      }}
    >
      <Tabs.Screen
        name="discuss"
        options={{
          title: 'はなしあう',
          headerTitle: 'はなしあう',
          tabBarIcon: ({ size, color }) => (
            <MessageCircle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="matching"
        options={{
          title: '合流',
          headerTitle: '合流',
          href: !isMatched ? '/matching' : null, // マッチング済みでない場合のみ表示
          tabBarIcon: ({ size, color }) => (
            <Users size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          href: null, // タブには表示しない
          headerTitle: 'チャット',
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: '未来をつくる',
          headerTitle: '未来をつくる',
          tabBarIcon: ({ size, color }) => (
            <Sparkles size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="mypage"
        options={{
          title: 'マイページ',
          headerTitle: 'マイページ',
          tabBarIcon: ({ size, color }) => (
            <User size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai-chat"
        options={{
          href: null, // タブには表示しない
          headerTitle: 'AIとはなしあう',
        }}
      />
      <Tabs.Screen
        name="topic-chat"
        options={{
          href: null, // タブには表示しない
          headerTitle: 'トピックチャット',
        }}
      />
    </Tabs>
  );
}