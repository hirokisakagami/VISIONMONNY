import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  Alert, 
  Platform,
  ScrollView 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Heart, Target, Sparkles } from 'lucide-react-native';
import Animated, { 
  FadeInUp, 
  FadeInDown,
  FadeInLeft,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import BubbleSelector from '@/components/BubbleSelector';

const VALUES_OPTIONS = [
  { key: 'family', label: '家族' },
  { key: 'career', label: 'キャリア' },
  { key: 'health', label: '健康' },
  { key: 'friendship', label: '友情' },
  { key: 'creativity', label: '創造性' },
  { key: 'adventure', label: '冒険' },
  { key: 'learning', label: '学習' },
  { key: 'spirituality', label: '精神性' },
  { key: 'wealth', label: '富' },
  { key: 'freedom', label: '自由' },
  { key: 'security', label: '安全' },
  { key: 'recognition', label: '承認' },
];

export default function ValuesScreen() {
  const { user } = useAuth();
  const [selectedValues, setSelectedValues] = useState<string[]>([]);

  const handleValueSelect = (valueKey: string) => {
    setSelectedValues(prev => {
      if (prev.includes(valueKey)) {
        return prev.filter(v => v !== valueKey);
      } else if (prev.length < 3) {
        return [...prev, valueKey];
      } else {
        Alert.alert('選択制限', '最大3つまで選択できます');
        return prev;
      }
    });
  };

  const handleComplete = async () => {
    if (selectedValues.length !== 3) {
      Alert.alert('選択不足', '3つの価値観を選択してください');
      return;
    }

    console.log('🎯 価値観選択完了 - 処理開始:', {
      selectedValues,
      selectedCount: selectedValues.length
    });

    try {
      // 価値観データはハリボテ - 保存処理をスキップ
      console.log('📝 価値観データ（ハリボテ）:', selectedValues);
      
      // 招待コードによる自動マッチング処理を実行
      const { supabase } = await import('@/lib/supabase');
      
      // ユーザーのプロフィールを取得して、招待コードが使用されているかチェック
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (profileError) {
        console.error('❌ プロフィール取得エラー:', profileError);
      } else {
        console.log('📊 プロフィール取得完了:', profile);
        
        // 招待コードが使用されている場合（partner_idが設定されている場合）
        if (profile.partner_id) {
          console.log('🔗 招待コードによる自動マッチング実行:', { userId: user?.id, partnerId: profile.partner_id });
          
          // パートナーのプロフィールも更新（相互マッチング）
          const { error: partnerUpdateError } = await supabase
            .from('profiles')
            .update({
              partner_id: user?.id
            })
            .eq('id', profile.partner_id);

          if (partnerUpdateError) {
            console.error('❌ パートナープロフィール更新エラー:', partnerUpdateError);
            console.log('⚠️ パートナープロフィール更新エラーだが、チャット画面に遷移');
          } else {
            console.log('✅ パートナープロフィール更新完了');
          }

          console.log('🎉 マッチング完了 - チャット画面に遷移');
          router.replace('/(main)/chat');
          return;
        } else {
          console.log('📝 招待コードなし - 通常の申請完了画面に遷移');
        }
      }
      
      // 招待コードがない場合は通常の申請完了画面に遷移
      console.log('🚀 申請完了画面に遷移開始...');
      router.replace('/(auth)/waiting');
      console.log('✅ 申請完了画面遷移完了');
    } catch (error) {
      console.error('❌ 価値観選択処理エラー:', error);
      Alert.alert('エラー', '処理中にエラーが発生しました');
    }
  };

  return (
    <LinearGradient
      colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
      style={styles.container}
    >
      <Animated.View 
        entering={FadeInUp.duration(800).delay(200)} 
        style={styles.headerCard}
      >
        <View style={styles.iconContainer}>
          <Sparkles size={28} color="#4a5568" />
        </View>
        <Text style={styles.title}>あなたの価値観を選んでください</Text>
        <Text style={styles.subtitle}>
          3つの価値観を選択してください ({selectedValues.length}/3)
        </Text>
      </Animated.View>

      <Animated.View 
        entering={FadeInUp.duration(800).delay(400)} 
        style={styles.content}
      >
        <BubbleSelector
          options={VALUES_OPTIONS}
          selectedValues={selectedValues}
          onValueSelect={handleValueSelect}
          maxSelections={3}
        />
      </Animated.View>

      <Animated.View 
        entering={FadeInUp.duration(800).delay(600)} 
        style={styles.footer}
      >
        <TouchableOpacity
          style={[
            styles.completeButton,
            selectedValues.length === 3 ? styles.completeButtonActive : styles.completeButtonDisabled
          ]}
          onPress={handleComplete}
          disabled={selectedValues.length !== 3}
        >
          <LinearGradient
            colors={selectedValues.length === 3 
              ? ['#deb887', '#c9a876', '#b89865'] 
              : ['#e9ecef', '#dee2e6', '#d6d9dc']
            }
            style={styles.gradientButton}
          >
            <Text style={[
              styles.completeButtonText,
              selectedValues.length === 3 ? styles.completeButtonTextActive : styles.completeButtonTextDisabled
            ]}>
              完了
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 20,
    marginTop: 60,
    marginBottom: 20,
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
    fontSize: 24,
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
    lineHeight: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  completeButton: {
    borderRadius: 16,
    shadowColor: '#4a5568',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  gradientButton: {
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonActive: {
    // Remove background color as we use gradient
  },
  completeButtonDisabled: {
    // Remove background color as we use gradient
  },
  completeButtonText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
  completeButtonTextActive: {
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  completeButtonTextDisabled: {
    color: '#a0a0a0',
  },
});