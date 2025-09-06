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
  TextInput,
  Modal,
  Linking,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';
import { 
  User, 
  Heart, 
  Calendar, 
  Target, 
  TrendingUp, 
  Star, 
  Settings, 
  CreditCard as Edit3, 
  Users, 
  MessageCircle,
  Bell,
  Shield,
  FileText,
  HelpCircle,
  Info,
  Mail,
  BookOpen,
  ChevronRight,
  LogOut,
  UserCheck,
  Lock,
  Eye,
  Smartphone,
  Globe
} from 'lucide-react-native';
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
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { generateMilestones } from '@/services/aiAnalysis';
import MilestoneCardItem from '@/components/MilestoneCardItem';

const { width: screenWidth } = Dimensions.get('window');

export default function MyPageScreen() {
  const { user, signOut } = useAuth();
  const { profile, fetchProfile, updateProfile, loading, error } = useProfile();
  const [milestones, setMilestones] = useState<string[]>([]);
  const [isGeneratingMilestones, setIsGeneratingMilestones] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [editingName, setEditingName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // アニメーション用
  const heartBeat = useSharedValue(1);
  const profileGlow = useSharedValue(0);

  useEffect(() => {
    if (user) {
      console.log('🔍 マイページ: ユーザー情報確認', {
        userId: user.id,
        email: user.email,
        userExists: !!user
      });
      fetchProfile(user.id);
    } else {
      console.log('⚠️ マイページ: ユーザーが存在しません');
    }
  }, [user]);

  useEffect(() => {
    if (profile?.display_name) {
      setEditingName(profile.display_name);
    }
    if (profile?.avatar_url) {
      // キャッシュをクリアするためにタイムスタンプを追加
      setProfileImage(profile.avatar_url + '?t=' + Date.now());
    }
  }, [profile?.display_name, profile?.avatar_url]);

  useEffect(() => {
    // ハートビート
    heartBeat.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );

    // プロフィールグロー
    profileGlow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0.3, { duration: 2000 })
      ),
      -1,
      true
    );
  }, []);

  const handleGenerateMilestones = async () => {
    console.log('🤖 AI人生設計生成開始', {
      userExists: !!user,
      userId: user?.id,
      email: user?.email,
      profileExists: !!profile
    });

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setIsGeneratingMilestones(true);
    try {
      const userData = {
        selectedValues: [],
        lifeGoals: profile?.life_goals || '',
      };

      console.log('📊 AI分析用データ:', userData);
      const result = await generateMilestones(userData);
      console.log('✅ AI人生設計生成完了:', {
        milestonesCount: result.milestones.length
      });
      setMilestones(result.milestones);
    } catch (error) {
      console.error('マイルストーン生成エラー:', error);
      Alert.alert('エラー', 'マイルストーンの生成に失敗しました');
    } finally {
      setIsGeneratingMilestones(false);
    }
  };

  const handleEditName = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setEditingName(profile?.display_name || user?.email?.split('@')[0] || '');
    setShowNameModal(true);
  };

  const handleSaveName = async () => {
    if (!user?.id || !editingName.trim()) {
      Alert.alert('エラー', '名前を入力してください');
      return;
    }

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setIsUpdatingName(true);
    try {
      console.log('📝 名前更新開始:', {
        userId: user.id,
        newName: editingName.trim()
      });

      const result = await updateProfile(user.id, {
        display_name: editingName.trim()
      });

      if (result) {
        console.log('✅ 名前更新成功');
        setShowNameModal(false);
        Alert.alert('完了', '名前を更新しました');
      } else {
        Alert.alert('エラー', '名前の更新に失敗しました');
      }
    } catch (error) {
      console.error('❌ 名前更新エラー:', error);
      Alert.alert('エラー', '名前の更新に失敗しました');
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleCancelEdit = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setEditingName(profile?.display_name || '');
    setShowNameModal(false);
  };

  const handleSignOut = () => {
    Alert.alert(
      'ログアウト',
      'ログアウトしますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: 'ログアウト', style: 'destructive', onPress: signOut }
      ]
    );
  };

  const handleOpenLink = (url: string, title: string) => {
    Alert.alert(
      title,
      `${title}を開きますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: '開く', onPress: () => Linking.openURL(url) }
      ]
    );
  };

  const handleImageUpload = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      // 権限をリクエスト
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('権限が必要', '写真ライブラリへのアクセス権限が必要です');
        return;
      }

      // 画像を選択
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingImage(true);
        
        try {
          const imageUri = result.assets[0].uri;
          
          // Supabase Storageにアップロード
          const fileName = `avatars/${user?.id}/${Date.now()}.jpg`;
          
          // 画像をBase64に変換
          const response = await fetch(imageUri);
          const blob = await response.blob();
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(fileName, blob, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) {
            console.error('Supabase Storageアップロードエラー:', uploadError);
            throw new Error('画像のアップロードに失敗しました');
          }

          // 公開URLを取得
          const { data: urlData } = supabase.storage
            .from('avatars')
            .getPublicUrl(fileName);

          const publicUrl = urlData.publicUrl;
          
          // プロフィールを更新
          if (user?.id) {
            await updateProfile(user.id, {
              avatar_url: publicUrl
            });
            // キャッシュをクリアするために少し遅延を入れる
            setTimeout(() => {
              setProfileImage(publicUrl + '?t=' + Date.now());
            }, 100);
            Alert.alert('完了', 'プロフィール画像を更新しました');
          }
        } catch (error) {
          console.error('画像アップロードエラー:', error);
          Alert.alert('エラー', '画像のアップロードに失敗しました');
        } finally {
          setIsUploadingImage(false);
        }
      }
    } catch (error) {
      console.error('画像選択エラー:', error);
      Alert.alert('エラー', '画像の選択に失敗しました');
    }
  };

  const getStepColor = (index: number) => {
    const colors = [
      '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
      '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'
    ];
    return colors[index % colors.length];
  };

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeat.value }],
  }));

  const profileAnimatedStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(profileGlow.value, [0, 1], [0.2, 0.6]),
  }));

  const menuItems = [
    {
      icon: Bell,
      title: '通知設定',
      color: '#4ecdc4',
      onPress: () => Alert.alert('通知設定', '通知設定画面を開きます')
    },
    {
      icon: Shield,
      title: 'プライバシー',
      color: '#ff6b6b',
      onPress: () => Alert.alert('プライバシー', 'プライバシー設定画面を開きます')
    },
    {
      icon: Lock,
      title: 'セキュリティ',
      color: '#feca57',
      onPress: () => Alert.alert('セキュリティ', 'セキュリティ設定画面を開きます')
    },
    {
      icon: Smartphone,
      title: 'デバイス管理',
      color: '#96ceb4',
      onPress: () => Alert.alert('デバイス管理', 'デバイス管理画面を開きます')
    },
    {
      icon: Globe,
      title: '言語設定',
      color: '#54a0ff',
      onPress: () => Alert.alert('言語設定', '言語設定画面を開きます')
    },
    {
      icon: UserCheck,
      title: 'アカウント情報',
      color: '#5f27cd',
      onPress: () => Alert.alert('アカウント情報', 'アカウント情報画面を開きます')
    }
  ];

  const footerLinks = [
    {
      icon: FileText,
      title: '利用規約',
      onPress: () => handleOpenLink('https://example.com/terms', '利用規約')
    },
    {
      icon: Shield,
      title: 'プライバシーポリシー',
      onPress: () => handleOpenLink('https://example.com/privacy', 'プライバシーポリシー')
    },
    {
      icon: Lock,
      title: '個人情報の取り扱いについて',
      onPress: () => handleOpenLink('https://example.com/data-handling', '個人情報の取り扱いについて')
    },
    {
      icon: Mail,
      title: 'お問い合わせ',
      onPress: () => handleOpenLink('mailto:support@example.com', 'お問い合わせ')
    },
    {
      icon: Bell,
      title: 'お知らせ',
      onPress: () => Alert.alert('お知らせ', 'お知らせ画面を開きます')
    },
    {
      icon: BookOpen,
      title: 'ご利用ガイド',
      onPress: () => handleOpenLink('https://example.com/guide', 'ご利用ガイド')
    },
    {
      icon: HelpCircle,
      title: 'ヘルプ',
      onPress: () => handleOpenLink('https://example.com/help', 'ヘルプ')
    }
  ];

  // エラー状態の表示
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
          style={styles.background}
        >
          <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>エラーが発生しました</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => user?.id && fetchProfile(user.id)}
          >
            <Text style={styles.retryButtonText}>再試行</Text>
          </TouchableOpacity>
        </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // ローディング状態の表示
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#f0f8ff', '#e6f3ff', '#ddeeff', '#d4e9ff']}
          style={styles.background}
        >
          <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>読み込み中...</Text>
        </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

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
            <Animated.View style={[styles.profileCard, profileAnimatedStyle]}>
              <View style={styles.profileHeader}>
                <TouchableOpacity 
                  style={styles.avatarContainer}
                  onPress={handleImageUpload}
                  disabled={isUploadingImage}
                >
                  {profileImage ? (
                    <Image 
                      source={{ uri: profileImage }} 
                      style={styles.avatarImage}
                      cachePolicy="reload"
                    />
                  ) : (
                    <User color="#deb887" size={32} />
                  )}
                  <Animated.View style={[styles.heartIcon, heartAnimatedStyle]}>
                    <Heart color="#ff6b6b" size={16} fill="#ff6b6b" />
                  </Animated.View>
                  {isUploadingImage && (
                    <View style={styles.uploadingOverlay}>
                      <Text style={styles.uploadingText}>更新中...</Text>
                    </View>
                  )}
                </TouchableOpacity>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>
                    {profile?.display_name || user?.email?.split('@')[0] || 'ユーザー'}
                  </Text>
                  <Text style={styles.profileEmail}>{user?.email}</Text>
                </View>
                <TouchableOpacity 
                  style={styles.editButton}
                  onPress={handleEditName}
                >
                  <Edit3 color="#deb887" size={20} />
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>

          {/* Settings Menu */}
          <Animated.View entering={FadeInUp.delay(400)} style={styles.settingsContainer}>
            <Text style={styles.sectionTitle}>設定</Text>
            <View style={styles.menuGrid}>
              {menuItems.map((item, index) => (
                <Animated.View 
                  key={index}
                  entering={FadeInLeft.delay(600 + index * 100)}
                >
                  <TouchableOpacity 
                    style={styles.menuItem}
                    onPress={item.onPress}
                  >
                    <View style={[styles.menuIcon, { backgroundColor: item.color + '20' }]}>
                      <item.icon color={item.color} size={20} />
                    </View>
                    <Text style={styles.menuText}>{item.title}</Text>
                    <ChevronRight color="#ccc" size={16} />
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>
          </Animated.View>

          {/* Milestones Section */}
          <Animated.View entering={FadeInUp.delay(800)} style={styles.milestonesContainer}>
            <View style={styles.sectionHeader}>
              <TrendingUp color="#deb887" size={24} />
              <Text style={styles.sectionTitle}>人生設計</Text>
            </View>

            {milestones.length === 0 ? (
              <View style={styles.generateContainer}>
                <TouchableOpacity
                  style={styles.generateButton}
                  onPress={handleGenerateMilestones}
                  disabled={isGeneratingMilestones}
                >
                  <Star color="white" size={20} />
                  <Text style={styles.generateButtonText}>
                    {isGeneratingMilestones ? 'AI分析中...' : 'AI人生設計を作成'}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.generateDescription}>
                  あなたの目標から、AIが詳細な人生設計を作成します
                </Text>
              </View>
            ) : (
              <View style={styles.milestonesTimeline}>
                {milestones.map((milestone, index) => (
                  <MilestoneCardItem
                    key={index}
                    milestone={milestone}
                    index={index}
                    isEven={index % 2 === 0}
                    getStepColor={getStepColor}
                  />
                ))}
              </View>
            )}
          </Animated.View>

          {/* Quick Actions */}
          <Animated.View entering={FadeInUp.delay(1000)} style={styles.actionsContainer}>
            <Text style={styles.actionsTitle}>クイックアクション</Text>
            
            <View style={styles.actionsGrid}>
              <TouchableOpacity style={styles.actionCard}>
                <MessageCircle color="#4ecdc4" size={24} />
                <Text style={styles.actionText}>パートナーと話し合う</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionCard}>
                <Users color="#ff6b6b" size={24} />
                <Text style={styles.actionText}>関係を深める</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionCard}>
                <Calendar color="#feca57" size={24} />
                <Text style={styles.actionText}>目標を設定</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionCard}>
                <Settings color="#96ceb4" size={24} />
                <Text style={styles.actionText}>設定</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Footer Links */}
          <Animated.View entering={FadeInUp.delay(1200)} style={styles.footerContainer}>
            <Text style={styles.footerTitle}>サポート・情報</Text>
            <View style={styles.footerLinks}>
              {footerLinks.map((link, index) => (
                <Animated.View 
                  key={index}
                  entering={FadeInLeft.delay(1400 + index * 100)}
                >
                  <TouchableOpacity 
                    style={styles.footerLink}
                    onPress={link.onPress}
                  >
                    <link.icon color="#666" size={18} />
                    <Text style={styles.footerLinkText}>{link.title}</Text>
                    <ChevronRight color="#ccc" size={16} />
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>
          </Animated.View>

          {/* Sign Out Button */}
          <Animated.View entering={FadeInUp.delay(1600)} style={styles.signOutContainer}>
            <TouchableOpacity 
              style={styles.signOutButton}
              onPress={handleSignOut}
            >
              <LogOut color="#ff6b6b" size={20} />
              <Text style={styles.signOutText}>ログアウト</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Name Edit Modal */}
        <Modal
          visible={showNameModal}
          transparent={true}
          animationType="fade"
          onRequestClose={handleCancelEdit}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <User color="#deb887" size={24} />
                <Text style={styles.modalTitle}>名前を変更</Text>
              </View>
              
              <View style={styles.modalContent}>
                <Text style={styles.inputLabel}>表示名</Text>
                <TextInput
                  style={styles.nameInput}
                  value={editingName}
                  onChangeText={setEditingName}
                  placeholder="名前を入力してください"
                  placeholderTextColor="#999"
                  maxLength={20}
                  autoFocus={true}
                />
                <Text style={styles.inputHint}>
                  この名前がアプリ内で表示されます（最大20文字）
                </Text>
              </View>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEdit}
                  disabled={isUpdatingName}
                >
                  <Text style={styles.cancelButtonText}>キャンセル</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    (!editingName.trim() || isUpdatingName) && styles.saveButtonDisabled
                  ]}
                  onPress={handleSaveName}
                  disabled={!editingName.trim() || isUpdatingName}
                >
                  <Text style={[
                    styles.saveButtonText,
                    (!editingName.trim() || isUpdatingName) && styles.saveButtonTextDisabled
                  ]}>
                    {isUpdatingName ? '保存中...' : '保存'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ff6b6b',
    marginBottom: 12,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  retryButton: {
    backgroundColor: '#deb887',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 32,
  },
  profileCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#f5deb3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 18,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  avatarImage: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 34,
  },
  uploadingText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  heartIcon: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c2c2e',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  profileEmail: {
    fontSize: 15,
    color: '#8a8a8e',
    letterSpacing: 0.2,
  },
  editButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#f5f5f7',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  settingsContainer: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  menuGrid: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  milestonesContainer: {
    marginBottom: 32,
  },
  generateContainer: {
    alignItems: 'center',
    padding: 32,
  },
  generateButton: {
    backgroundColor: '#deb887',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#deb887',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 16,
  },
  generateButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  generateDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  milestonesTimeline: {
    paddingVertical: 16,
  },
  actionsContainer: {
    marginBottom: 32,
  },
  actionsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: (screenWidth - 60) / 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    textAlign: 'center',
  },
  footerContainer: {
    marginBottom: 32,
  },
  footerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  footerLinks: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  footerLinkText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginLeft: 16,
  },
  signOutContainer: {
    alignItems: 'center',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff5f5',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderWidth: 1,
    borderColor: '#ffebeb',
    gap: 12,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ff6b6b',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  modalContent: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  nameInput: {
    borderWidth: 2,
    borderColor: '#e1e5e9',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#f8fafb',
    marginBottom: 8,
  },
  inputHint: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f8fafb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#deb887',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  saveButtonTextDisabled: {
    color: '#999',
  },
});