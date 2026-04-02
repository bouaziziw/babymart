"use client";

import { LogIn, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { z } from "zod";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUserStore } from "../../../lib/store";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
} from "../../../components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../../components/ui/form";
import { Input } from "../../../components/ui/input";
import { Checkbox } from "../../../components/ui/checkbox";
import { Button } from "../../../components/ui/button";
import authApi from "../../../lib/authApi";
import { GoogleSignInButton, GitHubSignInButton } from "./OAuthButtons";

// Define the schema for the login form
const loginSchema = z
  .object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    termsAccepted: z.boolean(),
  })
  .refine((data) => data.termsAccepted === true, {
    message: "You must accept the terms and privacy policy",
    path: ["termsAccepted"],
  });

type LoginFormData = z.infer<typeof loginSchema>;

interface SignInFormProps {
  onSuccess?: () => void;
}

const SignInForm = ({ onSuccess }: SignInFormProps) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthToken, updateUser } = useUserStore();

  const redirectTo = searchParams.get("redirect") || "/";

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      termsAccepted: true,
    },
  });

  const login = async (data: LoginFormData): Promise<boolean> => {
    try {
      const response = await authApi.post("/auth/login", {
        email: data.email,
        password: data.password,
      });

      if (response.success && response.data) {
        const { token, ...userData } = response.data as {
          token: string;
          [key: string]: any;
        };
        setAuthToken(token);
        updateUser(userData as any);
        return true;
      } else {
        toast.error("Login failed", {
          description: response.error?.message || "Invalid email or password",
          className: "bg-red-50 text-gray-800 border-red-200",
          duration: 7000,
        });
        return false;
      }
    } catch {
      toast.error("Login failed", {
        description: "An unexpected error occurred. Please try again later.",
        className: "bg-red-50 text-gray-800 border-red-200",
        duration: 7000,
      });
      return false;
    }
  };

  const onSubmit: (data: LoginFormData) => Promise<void> = async (data) => {
    setIsLoading(true);
    const success = await login(data);
    if (success) {
      toast.success("Login successful", {
        description: "You have been signed in",
        className: "bg-green-50 text-gray-800 border-green-200",
        duration: 5000,
      });
      if (onSuccess) {
        onSuccess();
      } else {
        router.push(redirectTo);
      }
    }
    setIsLoading(false);
  };

  const ErrorMessage = ({ message }: { message?: string }) => {
    if (!message) return null;
    return (
      <p className="text-red-500 text-[10px] mt-1 ml-4 animate-in fade-in slide-in-from-top-1 duration-200 uppercase font-bold tracking-wider">
        {message}
      </p>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="space-y-0">
                <FormControl>
                  <div className="relative">
                    <input
                      {...field}
                      type="email"
                      placeholder="Email Address"
                      disabled={isLoading}
                      className={`w-full px-5 py-3.5 rounded-full border ${
                        form.formState.errors.email
                          ? "border-red-500"
                          : "border-gray-200"
                      } focus:border-babyshopBlack outline-none transition-colors peer placeholder-transparent backdrop-blur-sm bg-white/50`}
                      id="signin-email"
                    />
                    <label
                      htmlFor="signin-email"
                      className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                        form.formState.errors.email
                          ? "text-red-500"
                          : "text-gray-400"
                      } transition-all peer-placeholder-shown:text-sm peer-focus:text-[10px] peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2 bg-white px-1 uppercase font-bold tracking-wider pointer-events-none`}
                    >
                      Email Address *
                    </label>
                  </div>
                </FormControl>
                <ErrorMessage message={form.formState.errors.email?.message} />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="space-y-0">
                <FormControl>
                  <div className="relative">
                    <input
                      {...field}
                      type={showPassword ? "text" : "password"}
                      placeholder="Password"
                      disabled={isLoading}
                      className={`w-full px-5 py-3.5 rounded-full border ${
                        form.formState.errors.password
                          ? "border-red-500"
                          : "border-gray-200"
                      } focus:border-babyshopBlack outline-none transition-colors peer placeholder-transparent pr-12 backdrop-blur-sm bg-white/50`}
                      id="signin-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-babyshopBlack transition-colors"
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <EyeOff className="size-5" />
                      ) : (
                        <Eye className="size-5" />
                      )}
                    </button>
                    <label
                      htmlFor="signin-password"
                      className={`absolute left-5 top-1/2 -translate-y-1/2 ${
                        form.formState.errors.password
                          ? "text-red-500"
                          : "text-gray-400"
                      } transition-all peer-placeholder-shown:text-sm peer-focus:text-[10px] peer-focus:top-2 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2 bg-white px-1 uppercase font-bold tracking-wider pointer-events-none`}
                    >
                      Password *
                    </label>
                  </div>
                </FormControl>
                <div className="flex justify-end mt-1 px-1">
                  <Link
                    href="/auth/forgot-password"
                    className="text-[10px] uppercase font-bold text-gray-400 hover:text-babyshopBlack transition-colors tracking-wider"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <ErrorMessage
                  message={form.formState.errors.password?.message}
                />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="termsAccepted"
            render={({ field }) => (
              <FormItem className="flex items-start space-x-2 px-1">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isLoading}
                    className="mt-0.5"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-[11px] text-gray-400 font-medium leading-tight cursor-pointer">
                    By signing in, I agree to the{" "}
                    <Link
                      href="/privacy"
                      className="text-babyshopBlack font-bold"
                    >
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/terms"
                      className="text-babyshopBlack font-bold"
                    >
                      Terms of Use
                    </Link>
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full h-14 bg-babyshopBlack hover:bg-black/90 text-white font-bold rounded-full transition-all duration-200 shadow-lg shadow-black/10 active:scale-[0.98] cursor-pointer"
            disabled={isLoading || !form.watch("termsAccepted")}
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <LogIn className="size-5" />
              </motion.div>
            ) : (
              "Sign In"
            )}
          </Button>

          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-100" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
              <span className="bg-white px-4 text-gray-300">
                Or continue with
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <GoogleSignInButton
              disabled={isLoading}
              redirectTo={redirectTo}
              onSuccess={(userData, token) => {
                setAuthToken(token);
                updateUser(userData);
                toast.success("Login successful");
                if (onSuccess) onSuccess();
                else router.push(redirectTo);
              }}
            />
            <GitHubSignInButton
              disabled={isLoading}
              redirectTo={redirectTo}
              onSuccess={(userData, token) => {
                setAuthToken(token);
                updateUser(userData);
                toast.success("Login successful");
                if (onSuccess) onSuccess();
                else router.push(redirectTo);
              }}
            />
          </div>
        </form>
      </Form>

      <div className="text-center mt-8 text-xs font-semibold text-gray-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/signup"
          className="text-babyshopBlack font-bold hover:underline ml-1"
        >
          Sign Up
        </Link>
      </div>
    </motion.div>
  );
};

export default SignInForm;
