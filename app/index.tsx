import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

export default function IndexScreen() {
  // _layout.tsxで遷移制御するため、ここでは何もしない
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#deb887" />
      <Text style={styles.text}>初期化中...</Text>
    </View>
  );
}




const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafb',
  },
  text: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});