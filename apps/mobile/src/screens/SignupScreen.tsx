import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { SignupScreenNavigationProp } from '../../types';
import { useAuth } from '../hooks/useAuth';
import colors from '../constants/colors';
import { FormSkeleton } from '../components/skeletons';
import { HugeiconsIcon } from '@hugeicons/react-native';
import {
  Mail01Icon,
  LockKeyIcon,
  ViewIcon,
  ViewOffIcon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { logo } from '../assets/image';

const SignupScreen: React.FC<{ navigation: SignupScreenNavigationProp }> = ({
  navigation,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const { register, loginWithGoogle } = useAuth();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const validate = () => {
    let isValid = true;
    const newErrors: { [key: string]: string } = {};

    if (!name) {
      newErrors.name = 'Full name is required';
      isValid = false;
    }

    if (!email) {
      newErrors.email = 'Email address is required';
      isValid = false;
    } else if (!email.includes('@')) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!password) {
      newErrors.password = 'Password is required';
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
      isValid = false;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required';
      isValid = false;
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSignup = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      await register(name, email, password);
      // Navigation is handled automatically
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      // Navigate to Home after successful signup
      navigation.navigate('MainTabs');
    } catch (error: any) {
      // Only show error if it's not a user cancellation
      if (!error.message?.toLowerCase().includes('cancel')) {
        Alert.alert(
          'Google Sign-Up Failed',
          error.message || 'Failed to sign up with Google. Please try again.',
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogoPress = () => {
    // Navigate to MainTabs (Home)
    navigation.navigate('MainTabs');
  };

  const handleInputChange = (field: string, value: string) => {
    setErrors(prev => ({ ...prev, [field]: '' }));
    switch (field) {
      case 'name':
        setName(value);
        break;
      case 'email':
        setEmail(value);
        break;
      case 'password':
        setPassword(value);
        break;
      case 'confirmPassword':
        setConfirmPassword(value);
        break;
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Logo Area */}
            <View style={styles.logoContainer}>
              <TouchableOpacity onPress={() => navigation.navigate('MainTabs')}>
                <Image source={logo} style={styles.logo} resizeMode="contain" />
              </TouchableOpacity>
              <Text style={styles.welcomeText}>Join Us!</Text>
              <Text style={styles.subtitleText}>
                Create an account to start shopping
              </Text>
            </View>

            {/* Social Login Section (Moved to Top) */}
            <View style={styles.socialSection}>
              <View style={styles.dividerContainer}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>Or register with</Text>
                <View style={styles.divider} />
              </View>

              <TouchableOpacity
                style={[
                  styles.socialButton,
                  isGoogleLoading && styles.disabledButton,
                ]}
                onPress={handleGoogleSignup}
                disabled={isGoogleLoading || isLoading}
                activeOpacity={0.8}
              >
                {isGoogleLoading ? (
                  <ActivityIndicator color={colors.primaryText} />
                ) : (
                  <>
                    <Image
                      source={{
                        uri: 'https://cdn4.iconfinder.com/data/icons/logos-brands-7/512/google_logo-google_icongoogle-512.png',
                      }}
                      style={styles.socialIcon}
                    />
                    <Text style={styles.socialButtonText}>Google</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Form Inputs */}
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.name && styles.inputError,
                  ]}
                >
                  <HugeiconsIcon
                    icon={UserIcon}
                    size={20}
                    color={errors.name ? colors.error : colors.secondaryText}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={text => handleInputChange('name', text)}
                    placeholder="Full Name"
                    placeholderTextColor={colors.mutedText}
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>
                {errors.name ? (
                  <Text style={styles.errorText}>{errors.name}</Text>
                ) : null}
              </View>

              <View style={styles.inputGroup}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.email && styles.inputError,
                  ]}
                >
                  <HugeiconsIcon
                    icon={Mail01Icon}
                    size={20}
                    color={errors.email ? colors.error : colors.secondaryText}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={text => handleInputChange('email', text)}
                    placeholder="Email Address"
                    placeholderTextColor={colors.mutedText}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
                {errors.email ? (
                  <Text style={styles.errorText}>{errors.email}</Text>
                ) : null}
              </View>

              <View style={styles.inputGroup}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.password && styles.inputError,
                  ]}
                >
                  <HugeiconsIcon
                    icon={LockKeyIcon}
                    size={20}
                    color={
                      errors.password ? colors.error : colors.secondaryText
                    }
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={text => handleInputChange('password', text)}
                    placeholder="Password"
                    placeholderTextColor={colors.mutedText}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <HugeiconsIcon
                      icon={showPassword ? ViewIcon : ViewOffIcon}
                      size={20}
                      color={colors.secondaryText}
                    />
                  </TouchableOpacity>
                </View>
                {errors.password ? (
                  <Text style={styles.errorText}>{errors.password}</Text>
                ) : null}
              </View>

              <View style={styles.inputGroup}>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.confirmPassword && styles.inputError,
                  ]}
                >
                  <HugeiconsIcon
                    icon={LockKeyIcon}
                    size={20}
                    color={
                      errors.confirmPassword
                        ? colors.error
                        : colors.secondaryText
                    }
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={text =>
                      handleInputChange('confirmPassword', text)
                    }
                    placeholder="Confirm Password"
                    placeholderTextColor={colors.mutedText}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeIcon}
                  >
                    <HugeiconsIcon
                      icon={showConfirmPassword ? ViewIcon : ViewOffIcon}
                      size={20}
                      color={colors.secondaryText}
                    />
                  </TouchableOpacity>
                </View>
                {errors.confirmPassword ? (
                  <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  styles.signupButton,
                  isLoading && styles.disabledButton,
                ]}
                onPress={handleSignup}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.signupButtonText}>Create Account</Text>
                )}
              </TouchableOpacity>

              <View style={styles.loginContainer}>
                <Text style={styles.loginText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                  <Text style={styles.loginLink}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Loading Overlay */}
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <FormSkeleton />
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.babyWhite,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  contentContainer: {
    width: '100%',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 60,
  },
  logo: {
    width: 150,
    height: 60,
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primaryText,
    marginBottom: 8,
  },
  subtitleText: {
    fontSize: 16,
    color: colors.secondaryText,
  },
  socialSection: {
    width: '100%',
    marginBottom: 24,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.lightBorder,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: colors.secondaryText,
    fontWeight: '500',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.lightBorder,
    borderRadius: 999, // Rounded full
    height: 50,
    width: '100%',
  },
  socialIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  socialButtonText: {
    color: colors.primaryText,
    fontSize: 16,
    fontWeight: '600',
  },
  formContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 999, // Rounded full
    borderWidth: 1,
    borderColor: colors.lightBorder,
    paddingHorizontal: 20,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    marginLeft: 12, // Increased spacing
    fontSize: 16,
    color: colors.primaryText,
  },
  eyeIcon: {
    padding: 8,
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 12,
  },
  signupButton: {
    backgroundColor: '#000000', // Black button
    borderRadius: 999, // Rounded full
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 24,
    marginTop: 8,
  },
  disabledButton: {
    backgroundColor: colors.mediumGray,
    shadowOpacity: 0,
    elevation: 0,
  },
  signupButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontSize: 15,
    color: colors.secondaryText,
    fontWeight: '500',
  },
  loginLink: {
    fontSize: 15,
    color: colors.babyshopSky,
    fontWeight: '700',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    zIndex: 1000,
  },
});

export default SignupScreen;
