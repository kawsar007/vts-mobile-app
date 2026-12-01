import { Ionicons } from "@expo/vector-icons";
import Entypo from "@expo/vector-icons/Entypo";
import { useState } from "react";
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Spacer from "../../components/Spacer";
import ThemedButton from "../../components/ThemedButton";
import ThemedLoader from "../../components/ThemedLoader";
import ThemedText from "../../components/ThemedText";
import ThemedTextInput from "../../components/ThemedTextInput";
import ThemedView from "../../components/ThemedView";
import { Colors } from "../../constants/Colors";
import { useUser } from "../../hooks/useUser";

const Login = () => {
  const { login } = useUser();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Validation function
  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (!username.trim()) {
      newErrors.username = "Username is required";
    } else if (username.trim().length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    // Password validation
    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Clear error for specific field when user starts typing
  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleUsernameChange = (text) => {
    setUsername(text);
    clearFieldError("username");
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    clearFieldError("password");
  };

  const handleSubmit = async () => {
    // Dismiss keyboard
    Keyboard.dismiss();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      await login(username.trim(), password);
      // Navigation will be handled by your auth flow
    } catch (error) {
      // Handle different error types
      let errorMessage = error.message || "Login failed. Please try again.";

      if (errorMessage.includes("Access denied")) {
        Alert.alert(
          "Access Denied",
          "Your account does not have the required permissions to access this application. Only vehicle owners and managers can log in.",
          [{ text: "OK" }],
        );
      } else if (
        errorMessage.includes("network") ||
        errorMessage.includes("fetch")
      ) {
        Alert.alert(
          "Connection Error",
          "Unable to connect to the server. Please check your internet connection and try again.",
          [{ text: "OK" }],
        );
      } else {
        setErrors({ general: errorMessage });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps='handled'
            showsVerticalScrollIndicator={false}>
            <ThemedView style={styles.container}>
              <View style={styles.content}>
                <View style={styles.headerContainer}>
                  <Image
                    source={require("../../assets/img/logo.png")}
                    style={styles.logo}
                    resizeMode='contain'
                  />
                  <ThemedText title={true} style={styles.title}>
                    Welcome Back
                  </ThemedText>
                  <ThemedText style={styles.subtitle}>
                    Sign in to continue
                  </ThemedText>
                </View>

                <View style={styles.formContainer}>
                  {/* General Error Message */}
                  {errors.general && (
                    <View style={styles.errorContainer}>
                      <Ionicons
                        name='alert-circle'
                        size={16}
                        color={Colors.warning}
                      />
                      <Text style={styles.errorText}>{errors.general}</Text>
                    </View>
                  )}

                  {/* Username Input */}
                  <View style={styles.inputWrapper}>
                    <ThemedText style={styles.label}>Username</ThemedText>
                    <ThemedTextInput
                      style={[
                        styles.input,
                        errors.username && styles.inputError,
                      ]}
                      placeholder='Enter your username'
                      placeholderTextColor='#9ca3af'
                      autoCapitalize='none'
                      autoCorrect={false}
                      onChangeText={handleUsernameChange}
                      value={username}
                      editable={!isLoading}
                    />
                    {errors.username && (
                      <Text style={styles.fieldError}>{errors.username}</Text>
                    )}
                  </View>

                  {/* Password Input */}
                  <View style={styles.inputWrapper}>
                    <ThemedText style={styles.label}>Password</ThemedText>
                    <View style={styles.passwordContainer}>
                      <ThemedTextInput
                        style={[
                          styles.input,
                          styles.passwordInput,
                          errors.password && styles.inputError,
                        ]}
                        placeholder='Enter your password'
                        placeholderTextColor='#9ca3af'
                        onChangeText={handlePasswordChange}
                        value={password}
                        secureTextEntry={!showPassword}
                        editable={!isLoading}
                        autoCapitalize='none'
                      />
                      <TouchableOpacity
                        style={styles.eyeIconContainer}
                        onPress={() => setShowPassword(!showPassword)}
                        disabled={isLoading}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        {showPassword ? (
                          <Ionicons name='eye' size={19} color='#64748b' />
                        ) : (
                          <Entypo
                            name='eye-with-line'
                            size={19}
                            color='#64748b'
                          />
                        )}
                      </TouchableOpacity>
                    </View>
                    {errors.password && (
                      <Text style={styles.fieldError}>{errors.password}</Text>
                    )}
                  </View>

                  {/* Forgot Password Link */}
                  <TouchableWithoutFeedback>
                    <View style={styles.forgotPasswordContainer}>
                      <ThemedText style={styles.forgotPasswordText}>
                        Forgot Password?
                      </ThemedText>
                    </View>
                  </TouchableWithoutFeedback>

                  <Spacer height={24} />

                  {/* Login Button */}
                  <ThemedButton
                    onPress={handleSubmit}
                    disabled={isLoading}
                    style={[
                      styles.loginButton,
                      isLoading && styles.loginButtonDisabled,
                    ]}>
                    {isLoading ? (
                      <ThemedLoader size='small' color='#f2f2f2' />
                    ) : (
                      <Text style={styles.loginButtonText}>Login</Text>
                    )}
                  </ThemedButton>

                  <Spacer height={28} />

                  {/* Access Info */}
                  <View style={styles.infoContainer}>
                    <Ionicons
                      name='information-circle-outline'
                      size={16}
                      color={Colors.primary}
                    />
                    <ThemedText style={styles.infoText}>
                      Access limited to vehicle owners and managers only
                    </ThemedText>
                  </View>
                </View>
              </View>
            </ThemedView>
          </ScrollView>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

export default Login;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  // Caps the form's width on larger screens (tablets/web) so the layout
  // stays readable and centered instead of stretching edge to edge, while
  // `width: "100%"` keeps it filling narrow phone screens exactly as
  // before.
  content: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 36,
  },
  logo: {
    width: 172,
    height: 72,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: "#64748b",
  },
  formContainer: {
    width: "100%",
  },
  inputWrapper: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
    marginLeft: 2,
  },
  input: {
    width: "100%",
  },
  passwordContainer: {
    position: "relative",
    width: "100%",
    justifyContent: "center",
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeIconContainer: {
    position: "absolute",
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  inputError: {
    borderColor: Colors.warning,
    borderWidth: 1.5,
  },
  fieldError: {
    color: Colors.warning,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 2,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fdecea",
    borderColor: Colors.warning,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    color: Colors.warning,
    fontSize: 13.5,
  },
  forgotPasswordContainer: {
    alignSelf: "flex-end",
    marginTop: -6,
  },
  forgotPasswordText: {
    fontSize: 13.5,
    color: Colors.primary,
    fontWeight: "600",
  },
  loginButton: {
    width: "100%",
    height: 56,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: "#f2f2f2",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  registerText: {
    fontSize: 14,
  },
  registerLink: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "600",
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary + "15",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    color: "#475569",
  },
});