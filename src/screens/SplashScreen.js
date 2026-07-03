import { View, Text, StyleSheet } from 'react-native';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>QuitX</Text>
      <Text style={styles.tagline}>Be the Best Version of You</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D0D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    fontSize: 42,
    fontWeight: '900',
    color: '#6C63FF',
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 13,
    color: '#666',
    marginTop: 8,
  },
});