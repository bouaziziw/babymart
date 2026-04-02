"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Link from "next/link";
import { X, Eye, EyeOff, Loader2, Check } from "lucide-react";
import React, { useState, useEffect } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useUserStore } from "@/lib/store";
import { useHeaderStore, AuthView } from "@/store/useHeaderStore";

import { Button } from "@/components/ui/button";
import authApi from "@/lib/authApi";
import { AUTH_ENDPOINTS } from "@/constants/endpoints";
import { logo } from "@/assets/image";
import Image from "next/image";

import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import {
  GoogleSignInButton,
  GitHubSignInButton,
} from "@/components/pages/auth/OAuthButtons";

const AuthSidebar = () => {
  const { isAuthOpen, onAuthClose, authView } = useHeaderStore();
  const { login } = useAuthStore();
  const { setAuthToken, updateUser } = useUserStore();
  const [currentView, setCurrentView] = useState<AuthView>(authView);

  const [isLoading, setIsLoading] = useState(false);

  // Password visibility states
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Terms acceptance state
  const [loginTermsAccepted, setLoginTermsAccepted] = useState(true);
  const [registerTermsAccepted, setRegisterTermsAccepted] = useState(true);

  // Login state
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  });

  // Registration state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user",
  });

  // Field-specific errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Sync currentView with the store's authView when the sidebar opens
  useEffect(() => {
    if (isAuthOpen) {
      setCurrentView(authView);
      // Reset form data when sidebar opens
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "user",
      });
      setLoginData({
        email: "",
        password: "",
      });
      setLoginTermsAccepted(true);
      setRegisterTermsAccepted(true);
      setFieldErrors({});
    }
  }, [isAuthOpen, authView]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    // Map ids to state keys
    const keyMap: Record<string, string> = {
      "first-name": "firstName",
      "last-name": "lastName",
      "register-email": "email",
      "register-password": "password",
      "confirm-password": "confirmPassword",
    };

    const key = keyMap[id];
    if (key) {
      setFormData((prev) => ({ ...prev, [key]: value }));
      // Clear error when user types
      if (fieldErrors[id]) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    }
  };

  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    if (id === "login-email") {
      setLoginData((prev) => ({ ...prev, email: value }));
    } else if (id === "login-password") {
      setLoginData((prev) => ({ ...prev, password: value }));
    }

    // Clear error when user types
    if (fieldErrors[id]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({}); // Reset errors

    if (!loginTermsAccepted) {
      toast.error("Please accept the terms and conditions");
      return;
    }
    setIsLoading(true);

    try {
      const response = await authApi.post<any>(AUTH_ENDPOINTS.LOGIN, loginData);

      if (!response.success) {
        throw new Error(response.error?.message || "Invalid credentials");
      }

      const data = response.data as any;
      const token = data.token;

      if (!token) {
        throw new Error("Invalid response from server: missing token");
      }

      // data IS the user object (plus the token), though it might have a 'user' nesting depending on API
      // Usually { success: true, data: { user: {...}, token: "..." } }
      // OR { success: true, data: { ...user, token: "..." } }
      const { token: _, ...userData } = data;

      login(data, token);
      setAuthToken(token); // Sync with userStore to load cart/wishlist
      updateUser(userData); // Sync user data to userStore
      toast.success("Login successful!");

      // Close sidebar after a short delay
      setTimeout(() => {
        onAuthClose();
        setIsLoading(false);
      }, 500);

      // Reset form
      setLoginData({ email: "", password: "" });
    } catch (error: any) {
      const message = error.message || "Invalid credentials";

      // Map common errors to fields
      if (message.toLowerCase().includes("email")) {
        setFieldErrors((prev) => ({ ...prev, "login-email": message }));
      } else if (message.toLowerCase().includes("password")) {
        setFieldErrors((prev) => ({ ...prev, "login-password": message }));
      } else {
        setFieldErrors((prev) => ({ ...prev, form: message }));
      }

      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({}); // Reset errors

    if (!registerTermsAccepted) {
      toast.error("Please accept the terms and conditions");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        "confirm-password": "Passwords do not match",
      }));
      return;
    }

    if (formData.password.length < 8) {
      setFieldErrors((prev) => ({
        ...prev,
        "register-password": "Password must be at least 8 characters",
      }));
      return;
    }

    try {
      setIsLoading(true);
      const response = await authApi.post<any>(AUTH_ENDPOINTS.REGISTER, {
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      if (!response.success) {
        throw new Error(response.error?.message || "Something went wrong");
      }

      toast.success("Registration successful! Please login.");
      setCurrentView("login");
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "user",
      });
      setShowRegisterPassword(false);
      setShowConfirmPassword(false);
    } catch (error: any) {
      const message = error.message || "Something went wrong";

      // Map common errors to fields
      if (
        message.toLowerCase().includes("email sudah terdaftar") ||
        message.toLowerCase().includes("email already registered") ||
        message.toLowerCase().includes("email already exists") ||
        message.toLowerCase().includes("user already exists") ||
        message.toLowerCase().includes("user exits") ||
        message.toLowerCase().includes("user exists") ||
        message.toLowerCase().includes("already exists") ||
        message.toLowerCase().includes("pengguna sudah ada")
      ) {
        setFieldErrors((prev) => ({ ...prev, "register-email": message }));
      } else if (message.toLowerCase().includes("password")) {
        setFieldErrors((prev) => ({ ...prev, "register-password": message }));
      } else {
        setFieldErrors((prev) => ({ ...prev, form: message }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Password strength checker
  const getPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    return strength;
  };

  const ErrorMessage = ({ message }: { message?: string }) => {
    if (!message) return null;
    return (
      <p className="text-red-500 text-xs mt-1 ml-4 animate-in fade-in slide-in-from-top-1 duration-200">
        {message}
      </p>
    );
  };

  const renderHeader = () => {
    let title = "";
    switch (currentView) {
      case "login":
        title = "Login";
        break;
      case "register":
        title = "Register";
        break;
      case "forgot-password":
        title = "Forgot Password";
        break;
      case "reset-password":
        title = "Set Password";
        break;
      case "otp":
        title = "OTP Verification";
        break;
    }

    return (
      <SheetHeader className="flex flex-row items-center justify-between px-6 py-5 border-b border-border bg-background sticky top-0 z-10 space-y-0">
        <SheetTitle className="text-lg font-bold text-foreground">
          {title}
        </SheetTitle>
        <button
          onClick={onAuthClose}
          className="inline-flex items-center justify-center size-10 rounded-full bg-muted hover:bg-muted/80 transition-colors"
        >
          <X className="size-5 text-foreground" />
        </button>
      </SheetHeader>
    );
  };

  const renderLoginView = () => (
    <div
      key="login"
      className="flex flex-col gap-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
    >
      <div className="flex justify-center">
        <Image
          src={logo}
          alt="login"
          className="max-w-[180px] transition-all hover:scale-105"
          width={180}
          height={60}
          priority
        />
      </div>
      <div className="flex flex-col gap-y-6">
        <div className="text-center relative py-4">
          <span
            className="absolute inset-0 flex items-center"
            aria-hidden="true"
          >
            <span className="w-full border-t border-gray-200"></span>
          </span>
          <span className="relative flex justify-center text-sm">
            <span className="px-4 bg-background text-muted-foreground">
              Or continue with
            </span>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3">
          <GoogleSignInButton
            disabled={isLoading}
            noRedirect={true}
            onSuccess={(userData, token) => {
              login(userData, token);
              setAuthToken(token);
              toast.success("Login successful!");
              onAuthClose();
            }}
          />
          <GitHubSignInButton
            disabled={isLoading}
            noRedirect={true}
            onSuccess={(userData, token) => {
              login(userData, token);
              setAuthToken(token);
              toast.success("Login successful!");
              onAuthClose();
            }}
          />
        </div>
        <ErrorMessage message={fieldErrors["form"]} />
        <form onSubmit={handleLogin} className="flex flex-col gap-y-4">
          <div className="relative">
            <input
              type="email"
              className={`w-full px-5 py-3.5 rounded-full border ${
                fieldErrors["login-email"] ? "border-red-500" : "border-border"
              } focus:border-primary outline-none transition-colors peer placeholder-transparent`}
              placeholder="Email"
              id="login-email"
              value={loginData.email}
              onChange={handleLoginChange}
              required
              disabled={isLoading}
            />
            <label
              htmlFor="login-email"
              className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                fieldErrors["login-email"]
                  ? "text-red-500"
                  : "text-muted-foreground"
              } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
            >
              Email Address *
            </label>
          </div>
          <ErrorMessage message={fieldErrors["login-email"]} />

          <div className="relative">
            <input
              type={showLoginPassword ? "text" : "password"}
              className={`w-full px-5 py-3.5 rounded-full border ${
                fieldErrors["login-password"]
                  ? "border-red-500"
                  : "border-border"
              } focus:border-primary outline-none transition-colors peer placeholder-transparent pr-12`}
              placeholder="Password"
              id="login-password"
              value={loginData.password}
              onChange={handleLoginChange}
              required
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowLoginPassword(!showLoginPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showLoginPassword ? (
                <EyeOff className="size-5" />
              ) : (
                <Eye className="size-5" />
              )}
            </button>
            <label
              htmlFor="login-password"
              className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                fieldErrors["login-password"]
                  ? "text-red-500"
                  : "text-muted-foreground"
              } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
            >
              Password *
            </label>
          </div>
          <ErrorMessage message={fieldErrors["login-password"]} />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCurrentView("forgot-password")}
              className="text-primary font-semibold text-sm hover:underline"
              disabled={isLoading}
            >
              Forgot Password?
            </button>
          </div>

          <div className="flex items-center space-x-2 px-1">
            <Checkbox
              id="login-terms"
              checked={loginTermsAccepted}
              onCheckedChange={(checked) =>
                setLoginTermsAccepted(checked === true)
              }
              disabled={isLoading}
            />
            <label
              htmlFor="login-terms"
              className="text-sm text-gray-500 font-normal leading-none cursor-pointer"
            >
              I agree with the{" "}
              <Link href="/privacy" className="text-primary hover:underline">
                Privacy Policy
              </Link>
            </label>
          </div>

          <Button
            type="submit"
            disabled={isLoading || !loginTermsAccepted}
            className="w-full h-14 text-white rounded-full font-bold shadow-lg shadow-primary/20 active:scale-[0.98] mt-2 cursor-pointer bg-babyshopBlack hover:bg-babyshopBlack/90"
          >
            {isLoading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
        <div className="text-center mt-4 text-sm font-medium">
          Don&apos;t have an account?{" "}
          <button
            onClick={() => setCurrentView("register")}
            className="text-primary font-bold hover:underline"
            disabled={isLoading}
          >
            Sign Up Now
          </button>
        </div>
      </div>
    </div>
  );

  const renderRegisterView = () => {
    const passwordStrength = getPasswordStrength(formData.password);
    const getStrengthColor = () => {
      if (passwordStrength <= 1) return "bg-red-500";
      if (passwordStrength <= 3) return "bg-yellow-500";
      return "bg-green-500";
    };
    const getStrengthText = () => {
      if (passwordStrength <= 1) return "Weak";
      if (passwordStrength <= 3) return "Medium";
      return "Strong";
    };

    return (
      <div
        key="register"
        className="flex flex-col gap-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
      >
        <div className="flex justify-center">
          <Image
            src={logo}
            alt="login"
            className="max-w-[180px] transition-all hover:scale-105"
            width={180}
            height={60}
            priority
          />
        </div>
        <div className="flex flex-col gap-y-6">
          <div className="text-center relative py-4">
            <span
              className="absolute inset-0 flex items-center"
              aria-hidden="true"
            >
              <span className="w-full border-t border-gray-200"></span>
            </span>
            <span className="relative flex justify-center text-sm">
              <span className="px-4 bg-background text-muted-foreground">
                Or continue with
              </span>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <GoogleSignInButton
              disabled={isLoading}
              noRedirect={true}
              onSuccess={(userData, token) => {
                login(userData, token);
                setAuthToken(token);
                toast.success("Account created successfully!");
                onAuthClose();
              }}
            />
            <GitHubSignInButton
              disabled={isLoading}
              noRedirect={true}
              onSuccess={(userData, token) => {
                login(userData, token);
                setAuthToken(token);
                toast.success("Account created successfully!");
                onAuthClose();
              }}
            />
          </div>
          <ErrorMessage message={fieldErrors["form"]} />
          <form onSubmit={handleRegister} className="flex flex-col gap-y-4">
            <div className="grid grid-cols-2 gap-x-4">
              <div className="relative">
                <input
                  type="text"
                  className={`w-full px-5 py-3.5 rounded-full border ${
                    fieldErrors["first-name"]
                      ? "border-red-500"
                      : "border-border"
                  } focus:border-primary outline-none transition-colors peer placeholder-transparent`}
                  placeholder="First Name"
                  id="first-name"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
                />
                <label
                  htmlFor="first-name"
                  className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                    fieldErrors["first-name"]
                      ? "text-red-500"
                      : "text-muted-foreground"
                  } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
                >
                  First Name *
                </label>
              </div>
              <div className="relative">
                <input
                  type="text"
                  className={`w-full px-5 py-3.5 rounded-full border ${
                    fieldErrors["last-name"]
                      ? "border-red-500"
                      : "border-border"
                  } focus:border-primary outline-none transition-colors peer placeholder-transparent`}
                  placeholder="Last Name"
                  id="last-name"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
                />
                <label
                  htmlFor="last-name"
                  className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                    fieldErrors["last-name"]
                      ? "text-red-500"
                      : "text-muted-foreground"
                  } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
                >
                  Last Name *
                </label>
              </div>
            </div>
            {(fieldErrors["first-name"] || fieldErrors["last-name"]) && (
              <div className="grid grid-cols-2 gap-x-4">
                <ErrorMessage message={fieldErrors["first-name"]} />
                <ErrorMessage message={fieldErrors["last-name"]} />
              </div>
            )}

            <div className="relative">
              <input
                type="email"
                className={`w-full px-5 py-3.5 rounded-full border ${
                  fieldErrors["register-email"]
                    ? "border-red-500"
                    : "border-border"
                } focus:border-primary outline-none transition-colors peer placeholder-transparent`}
                placeholder="Email Address"
                id="register-email"
                value={formData.email}
                onChange={handleInputChange}
                required
                disabled={isLoading}
              />
              <label
                htmlFor="register-email"
                className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                  fieldErrors["register-email"]
                    ? "text-red-500"
                    : "text-muted-foreground"
                } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
              >
                Email Address *
              </label>
            </div>
            <ErrorMessage message={fieldErrors["register-email"]} />

            <div className="relative">
              <input
                type={showRegisterPassword ? "text" : "password"}
                className={`w-full px-5 py-3.5 rounded-full border ${
                  fieldErrors["register-password"]
                    ? "border-red-500"
                    : "border-border"
                } focus:border-primary outline-none transition-colors peer placeholder-transparent pr-12`}
                placeholder="Password"
                id="register-password"
                value={formData.password}
                onChange={handleInputChange}
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showRegisterPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
              <label
                htmlFor="register-password"
                className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                  fieldErrors["register-password"]
                    ? "text-red-500"
                    : "text-muted-foreground"
                } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
              >
                Password *
              </label>
            </div>
            <ErrorMessage message={fieldErrors["register-password"]} />

            {formData.password && (
              <div className="px-1 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">
                    Security:{" "}
                    <span className="font-bold uppercase tracking-wider">
                      {getStrengthText()}
                    </span>
                  </span>
                  <div className="flex gap-1 h-1 w-32">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`flex-1 rounded-full ${
                          level <= passwordStrength
                            ? getStrengthColor()
                            : "bg-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-y-1">
                  <PasswordRequirement
                    met={formData.password.length >= 8}
                    text="8+ chars"
                  />
                  <PasswordRequirement
                    met={
                      /[a-z]/.test(formData.password) &&
                      /[A-Z]/.test(formData.password)
                    }
                    text="Aa"
                  />
                  <PasswordRequirement
                    met={/\d/.test(formData.password)}
                    text="0-9"
                  />
                  <PasswordRequirement
                    met={/[^a-zA-Z\d]/.test(formData.password)}
                    text="!@#"
                  />
                </div>
              </div>
            )}

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                className={`w-full px-5 py-3.5 rounded-full border ${
                  fieldErrors["confirm-password"]
                    ? "border-red-500"
                    : "border-border"
                } focus:border-primary outline-none transition-colors peer placeholder-transparent pr-12`}
                placeholder="Confirm Password"
                id="confirm-password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
              <label
                htmlFor="confirm-password"
                className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                  fieldErrors["confirm-password"]
                    ? "text-red-500"
                    : "text-muted-foreground"
                } transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider`}
              >
                Confirm Password *
              </label>
            </div>
            <ErrorMessage message={fieldErrors["confirm-password"]} />

            <div className="flex items-start space-x-2 px-1 mt-2">
              <Checkbox
                id="register-terms"
                checked={registerTermsAccepted}
                onCheckedChange={(checked) =>
                  setRegisterTermsAccepted(checked === true)
                }
                disabled={isLoading}
                className="mt-0.5"
              />
              <label
                htmlFor="register-terms"
                className="text-sm text-gray-500 font-normal leading-tight cursor-pointer"
              >
                By creating an account, I agree to the{" "}
                <Link href="/privacy" className="text-primary font-bold">
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="text-primary font-bold">
                  Terms of Use
                </Link>
              </label>
            </div>

            <Button
              type="submit"
              disabled={isLoading || !registerTermsAccepted}
              className="w-full h-14 text-white rounded-full font-bold shadow-lg shadow-primary/20 active:scale-[0.98] mt-2 cursor-pointer bg-babyshopBlack hover:bg-babyshopBlack/90"
            >
              {isLoading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                "Create Account"
              )}
            </Button>
          </form>
          <div className="text-center mt-4 text-sm font-medium">
            Already have an account?{" "}
            <button
              onClick={() => setCurrentView("login")}
              className="text-primary font-bold hover:underline"
              disabled={isLoading}
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderForgotPasswordView = () => (
    <div
      key="forgot-password"
      className="flex flex-col gap-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
    >
      <div className="flex justify-center">
        <Image
          src="/assets/image/readyToDeliver.png"
          alt="forgot-password"
          className="max-w-[180px]"
          width={180}
          height={60}
        />
      </div>
      <div className="flex flex-col gap-y-6">
        <div className="text-center">
          <p className="text-muted-foreground">
            Enter your email and we&apos;ll send you a code to reset your
            password.
          </p>
        </div>
        <form className="flex flex-col gap-y-4">
          <div className="relative">
            <input
              type="email"
              className="w-full px-5 py-3.5 rounded-full border border-border focus:border-primary outline-none transition-colors peer placeholder-transparent"
              placeholder="Email Address"
              id="forgot-email"
              required
              disabled={isLoading}
            />
            <label
              htmlFor="forgot-email"
              className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider"
            >
              Email Address *
            </label>
          </div>
          <Button
            type="button"
            onClick={() => setCurrentView("otp")}
            disabled={isLoading}
            className="w-full h-14 text-white rounded-full font-bold shadow-lg shadow-primary/20 active:scale-[0.98] mt-2 cursor-pointer bg-babyshopBlack hover:bg-babyshopBlack/90"
          >
            Send Reset Code
          </Button>
        </form>
        <div className="text-center mt-4">
          <button
            onClick={() => setCurrentView("login")}
            className="text-primary font-bold text-sm hover:underline"
            disabled={isLoading}
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );

  const renderOtpView = () => (
    <div
      key="otp"
      className="flex flex-col gap-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
    >
      <div className="flex justify-center">
        <Image
          src="/assets/image/readyToDeliver.png"
          alt="otp"
          className="max-w-[180px]"
          width={180}
          height={60}
        />
      </div>
      <div className="flex flex-col gap-y-6">
        <div className="text-center">
          <h6 className="font-bold text-lg mb-1">Verification Required</h6>
          <p className="text-muted-foreground text-sm">
            Enter the 6-digit code sent to your email address
          </p>
        </div>
        <div className="flex justify-between gap-x-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <input
              key={i}
              type="text"
              maxLength={1}
              className="w-full h-14 border border-border rounded-2xl text-center text-xl font-bold focus:border-primary outline-none transition-colors"
            />
          ))}
        </div>
        <div className="text-right">
          <button className="text-primary text-sm font-semibold hover:underline cursor-pointer">
            Resend Code
          </button>
        </div>
        <Button
          onClick={() => setCurrentView("reset-password")}
          className="w-full h-14 text-white rounded-full font-bold shadow-lg shadow-primary/20 active:scale-[0.98] mt-2 cursor-pointer bg-babyshopBlack hover:bg-babyshopBlack/90"
        >
          Verify Code
        </Button>
        <div className="text-center mt-4">
          <button
            onClick={() => setCurrentView("forgot-password")}
            className="text-primary font-bold text-sm hover:underline"
          >
            Try different email
          </button>
        </div>
      </div>
    </div>
  );

  const renderResetPasswordView = () => (
    <div
      key="reset-password"
      className="flex flex-col gap-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
    >
      <div className="flex justify-center">
        <Image
          src="/assets/image/readyToDeliver.png"
          alt="reset"
          className="max-w-[180px]"
          width={180}
          height={60}
        />
      </div>
      <div className="flex flex-col gap-y-6">
        <div className="text-center">
          <h6 className="font-bold text-lg mb-1">Reset Your Password</h6>
          <p className="text-muted-foreground text-sm">
            Create a new strong password for your account
          </p>
        </div>
        <form className="flex flex-col gap-y-4">
          <div className="relative">
            <input
              type="password"
              className="w-full px-5 py-3.5 rounded-full border border-border focus:border-primary outline-none transition-colors peer placeholder-transparent"
              placeholder="New Password"
              id="new-password"
              required
            />
            <label
              htmlFor="new-password"
              className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider"
            >
              New Password *
            </label>
          </div>
          <div className="relative">
            <input
              type="password"
              className="w-full px-5 py-3.5 rounded-full border border-border focus:border-primary outline-none transition-colors peer placeholder-transparent"
              placeholder="Confirm Password"
              id="confirm-reset-password"
              required
            />
            <label
              htmlFor="confirm-reset-password"
              className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground transition-all peer-placeholder-shown:text-base peer-focus:text-xs peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 bg-background px-1 uppercase tracking-wider"
            >
              Confirm Password *
            </label>
          </div>
          <Button className="w-full h-14 text-white rounded-full font-bold shadow-lg shadow-primary/20 active:scale-[0.98] mt-2 cursor-pointer bg-babyshopBlack hover:bg-babyshopBlack/90">
            Update Password
          </Button>
        </form>
        <div className="text-center mt-4">
          <button
            onClick={() => setCurrentView("login")}
            className="text-primary font-bold text-sm hover:underline"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (currentView) {
      case "login":
        return renderLoginView();
      case "register":
        return renderRegisterView();
      case "forgot-password":
        return renderForgotPasswordView();
      case "otp":
        return renderOtpView();
      case "reset-password":
        return renderResetPasswordView();
      default:
        return renderLoginView();
    }
  };

  return (
    <Sheet open={isAuthOpen} onOpenChange={onAuthClose}>
      <SheetContent
        side="right"
        className="flex flex-col w-full sm:max-w-[550px] p-0 border-none rounded-2xl overflow-hidden inset-y-2.5 right-2.5 h-[calc(100vh-20px)] shadow-2xl z-50 bg-background"
      >
        {renderHeader()}
        <div className="flex-1 overflow-y-auto p-8 lg:p-10">
          {renderContent()}
        </div>
      </SheetContent>
    </Sheet>
  );
};

// Helper component for password requirements
function PasswordRequirement({ met, text }: { met: boolean; text: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px]">
      {met ? (
        <Check className="w-3 h-3 text-green-500" />
      ) : (
        <X className="w-3 h-3 text-gray-300" />
      )}
      <span className={met ? "text-green-600 font-medium" : "text-gray-400"}>
        {text}
      </span>
    </div>
  );
}

export default AuthSidebar;
