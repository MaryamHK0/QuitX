import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  Alert, StatusBar, Animated, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { login, signUp, resetPassword } from '../services/authService';

const { height } = Dimensions.get('window');

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const logoAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const btnAnim = useRef(new Animated.Value(0)).current;
  const modeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(120, [
      Animated.spring(logoAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(formAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(btnAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
    ]).start();
  }, []);

  function toggleMode() {
    Animated.sequence([
      Animated.timing(modeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.timing(modeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => setIsSignUpMode(prev => !prev));
  }

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Missing Info', 'Please enter your email and password.'); return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.success) {
  Alert.alert('Login Failed', result.message);
  }
  }

  async function handleSignUp() {
    if (!email || !password) {
      Alert.alert('Missing Info', 'Please enter your email and password.'); return;
    }
    setLoading(true);
    const result = await signUp(email, password);
    setLoading(false);
    if (!result.success) {
  Alert.alert('Sign Up Failed', result.message);
    }
  }

  async function handleForgotPassword() {
    if (!email) {
      Alert.alert('Enter Email', 'Type your email above first.'); return;
    }
    const result = await resetPassword(email);
    if (result.success) {
      Alert.alert('Email Sent', 'Check your inbox for a password reset link.');
    } else {
      Alert.alert('Error', result.message);
    }
  }

  const s = makeStyles(colors);

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

      {/* Logo */}
      <Animated.View style={[s.logoSection, {
        opacity: logoAnim,
        transform: [{ translateY: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
      }]}>
        <View style={s.logoCircle}>
          <Text style={s.logoText}>Q</Text>
        </View>
        <Text style={s.appName}>QuitX</Text>
        <Text style={s.tagline}>
          {isSignUpMode ? 'Start your journey today' : 'Welcome back'}
        </Text>
      </Animated.View>

      {/* Form */}
      <Animated.View style={[s.formSection, {
        opacity: Animated.multiply(formAnim, modeAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })),
        transform: [{ translateY: formAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }]}>

        {/* Email */}
        <View style={[s.inputWrapper, focusedField === 'email' && { borderColor: colors.primary }]}>
          <Ionicons name="mail-outline" size={18} color={focusedField === 'email' ? colors.primary : colors.textSecondary} />
          <TextInput
            style={s.input}
            placeholder="Email address"
            placeholderTextColor={colors.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            onFocus={() => setFocusedField('email')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Password */}
        <View style={[s.inputWrapper, focusedField === 'password' && { borderColor: colors.primary }]}>
          <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'password' ? colors.primary : colors.textSecondary} />
          <TextInput
            style={s.input}
            placeholder="Password"
            placeholderTextColor={colors.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            onFocus={() => setFocusedField('password')}
            onBlur={() => setFocusedField(null)}
          />
          <TouchableOpacity onPress={() => setShowPassword(prev => !prev)} activeOpacity={0.7}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {!isSignUpMode && (
          <TouchableOpacity onPress={handleForgotPassword} activeOpacity={0.7}>
            <Text style={s.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* Buttons */}
      <Animated.View style={[s.btnSection, {
        opacity: btnAnim,
        transform: [{ translateY: btnAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }]}>
        {loading ? (
          <View style={s.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={s.loadingText}>{isSignUpMode ? 'Creating account...' : 'Signing in...'}</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={[s.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={isSignUpMode ? handleSignUp : handleLogin}
              activeOpacity={0.85}
            >
              <Text style={s.primaryBtnText}>
                {isSignUpMode ? 'Create Account' : 'Sign In'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity style={s.secondaryBtn} onPress={toggleMode} activeOpacity={0.7}>
              <Text style={s.secondaryBtnText}>
                {isSignUpMode ? 'Already have an account? ' : "Don't have an account? "}
                <Text style={{ color: colors.primary, fontWeight: '800' }}>
                  {isSignUpMode ? 'Sign In' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>
          </>
        )}
      </Animated.View>

      <Text style={s.footerText}>Your journey to a better you starts here ✨</Text>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background,
    paddingHorizontal: 26, justifyContent: 'center',
  },
  logoSection: { alignItems: 'center', marginBottom: 44 },
  logoCircle: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 8,
  },
  logoText: { fontSize: 36, fontWeight: '900', color: '#fff' },
  appName: {
    fontSize: 36, fontWeight: '900',
    color: colors.text, letterSpacing: -1,
  },
  tagline: { fontSize: 14, color: colors.textSecondary, marginTop: 6, fontWeight: '500' },
  formSection: { marginBottom: 20 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.card, borderWidth: 1.5,
    borderColor: colors.border, borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 14,
    marginBottom: 14, gap: 12,
  },
  input: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '500' },
  forgotText: {
    color: colors.primary, fontSize: 13,
    fontWeight: '700', textAlign: 'right', marginTop: 4,
  },
  btnSection: { gap: 12 },
  loadingBox: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  loadingText: { color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 10,
    paddingVertical: 17, borderRadius: 18,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
  secondaryBtn: {
    paddingVertical: 14, alignItems: 'center',
    borderRadius: 16, borderWidth: 1.5,
    borderColor: colors.border,
  },
  secondaryBtnText: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  footerText: {
    textAlign: 'center', fontSize: 12,
    color: colors.textSecondary, marginTop: 32, opacity: 0.5,
  },
});