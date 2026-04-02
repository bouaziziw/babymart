"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "../../../components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "../../../components/ui/form";
import { Checkbox } from "../../../components/ui/checkbox";
import { UserPlus, Eye, EyeOff, Check, X } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useUserStore } from "../../../lib/store";
import { GoogleSignInButton, GitHubSignInButton } from "./OAuthButtons";

// Define the schema for the form, including terms acceptance
const registerSchema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password is required"),
    role: z.literal("user"),
    termsAccepted: z.boolean(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.termsAccepted === true, {
    message: "You must agree to the Privacy Policy and Terms of Use",
    path: ["termsAccepted"],
  });

type FormData = z.infer<typeof registerSchema>;

interface SignUpFormProps {
  onSuccess?: () => void;
}

export default function SignUpForm({ onSuccess }: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);
  const router = useRouter();
  const { register: registerAction, setAuthToken, updateUser } = useUserStore();

  const form = useForm<FormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "user",
      termsAccepted: true,
    },
  });

  async function onSubmit(data: FormData) {
    setIsLoading(true);
    try {
      const registerData = {
        name: `${data.firstName} ${data.lastName}`,
        email: data.email,
        password: data.password,
        role: data.role,
      };
      await registerAction(registerData);
      toast.success("Registration successful");
      if (onSuccess) {
        onSuccess();
      } else {
        router.push("/");
      }
    } catch (error: any) {
      console.error("Failed to register:", error);
      toast.error("Registration failed", {
        description:
          error.message || "Failed to register new user. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const getPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    return strength;
  };

  const passwordStrength = getPasswordStrength(form.watch("password") || "");
  const getStrengthColor = () => {
    if (passwordStrength <= 1) return "bg-red-500";
    if (passwordStrength <= 3) return "bg-yellow-500";
    return "bg-green-500";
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
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="w-full"
    >
      <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[40px] p-8 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative overflow-hidden">
        {/* Subtle decorative background elements */}
        <div className="absolute -top-24 -right-24 size-48 bg-babyshopSky/10 blur-3xl rounded-full" />
        <div className="absolute -bottom-24 -left-24 size-48 bg-babyshopPurple/10 blur-3xl rounded-full" />

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-7 relative z-10"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="space-y-0">
                    <FormControl>
                      <div className="relative group">
                        <input
                          {...field}
                          placeholder="First Name"
                          disabled={isLoading}
                          className={`w-full px-6 py-4 rounded-full border ${
                            form.formState.errors.firstName
                              ? "border-red-500 bg-red-50/10"
                              : "border-gray-200 bg-white/50 group-hover:border-gray-300"
                          } focus:border-babyshopBlack focus:bg-white outline-none transition-all duration-300 peer placeholder-transparent backdrop-blur-sm shadow-sm`}
                          id="register-firstname"
                        />
                        <label
                          htmlFor="register-firstname"
                          className={`absolute left-6 top-1/2 -translate-y-1/2 ${
                            form.formState.errors.firstName
                              ? "text-red-500"
                              : "text-gray-400"
                          } transition-all duration-300 peer-placeholder-shown:text-base peer-focus:text-[10px] peer-focus:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2.5 bg-white sm:bg-transparent sm:px-0 group-focus-within:bg-white sm:group-focus-within:px-1 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 uppercase font-bold tracking-wider pointer-events-none`}
                        >
                          First Name *
                        </label>
                      </div>
                    </FormControl>
                    <ErrorMessage
                      message={form.formState.errors.firstName?.message}
                    />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem className="space-y-0">
                    <FormControl>
                      <div className="relative group">
                        <input
                          {...field}
                          placeholder="Last Name"
                          disabled={isLoading}
                          className={`w-full px-6 py-4 rounded-full border ${
                            form.formState.errors.lastName
                              ? "border-red-500 bg-red-50/10"
                              : "border-gray-200 bg-white/50 group-hover:border-gray-300"
                          } focus:border-babyshopBlack focus:bg-white outline-none transition-all duration-300 peer placeholder-transparent backdrop-blur-sm shadow-sm`}
                          id="register-lastname"
                        />
                        <label
                          htmlFor="register-lastname"
                          className={`absolute left-6 top-1/2 -translate-y-1/2 ${
                            form.formState.errors.lastName
                              ? "text-red-500"
                              : "text-gray-400"
                          } transition-all duration-300 peer-placeholder-shown:text-base peer-focus:text-[10px] peer-focus:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2.5 bg-white sm:bg-transparent sm:px-0 group-focus-within:bg-white sm:group-focus-within:px-1 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 uppercase font-bold tracking-wider pointer-events-none`}
                        >
                          Last Name *
                        </label>
                      </div>
                    </FormControl>
                    <ErrorMessage
                      message={form.formState.errors.lastName?.message}
                    />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <FormControl>
                    <div className="relative group">
                      <input
                        {...field}
                        type="email"
                        placeholder="Email Address"
                        disabled={isLoading}
                        className={`w-full px-6 py-4 rounded-full border ${
                          form.formState.errors.email
                            ? "border-red-500 bg-red-50/10"
                            : "border-gray-200 bg-white/50 group-hover:border-gray-300"
                        } focus:border-babyshopBlack focus:bg-white outline-none transition-all duration-300 peer placeholder-transparent backdrop-blur-sm shadow-sm`}
                        id="register-email"
                      />
                      <label
                        htmlFor="register-email"
                        className={`absolute left-6 top-1/2 -translate-y-1/2 ${
                          form.formState.errors.email
                            ? "text-red-500"
                            : "text-gray-400"
                        } transition-all duration-300 peer-placeholder-shown:text-base peer-focus:text-[10px] peer-focus:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2.5 bg-white sm:bg-transparent sm:px-0 group-focus-within:bg-white sm:group-focus-within:px-1 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 uppercase font-bold tracking-wider pointer-events-none`}
                      >
                        Email Address *
                      </label>
                    </div>
                  </FormControl>
                  <ErrorMessage
                    message={form.formState.errors.email?.message}
                  />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <FormControl>
                    <div className="relative group">
                      <input
                        {...field}
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        disabled={isLoading}
                        className={`w-full px-6 py-4 rounded-full border ${
                          form.formState.errors.password
                            ? "border-red-500 bg-red-50/10"
                            : "border-gray-200 bg-white/50 group-hover:border-gray-300"
                        } focus:border-babyshopBlack focus:bg-white outline-none transition-all duration-300 peer placeholder-transparent pr-14 backdrop-blur-sm shadow-sm`}
                        id="register-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-babyshopBlack transition-colors p-2 rounded-full hover:bg-gray-100/50"
                        disabled={isLoading}
                      >
                        {showPassword ? (
                          <EyeOff className="size-5" />
                        ) : (
                          <Eye className="size-5" />
                        )}
                      </button>
                      <label
                        htmlFor="register-password"
                        className={`absolute left-6 top-1/2 -translate-y-1/2 ${
                          form.formState.errors.password
                            ? "text-red-500"
                            : "text-gray-400"
                        } transition-all duration-300 peer-placeholder-shown:text-base peer-focus:text-[10px] peer-focus:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2.5 bg-white sm:bg-transparent sm:px-0 group-focus-within:bg-white sm:group-focus-within:px-1 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 uppercase font-bold tracking-wider pointer-events-none`}
                      >
                        Password *
                      </label>
                    </div>
                  </FormControl>
                  {field.value && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="px-6 mt-4"
                    >
                      <div className="flex gap-2 mb-3">
                        {[1, 2, 3, 4, 5].map((level) => (
                          <div
                            key={level}
                            className={`flex-1 h-1.5 rounded-full ${
                              level <= passwordStrength
                                ? getStrengthColor()
                                : "bg-gray-100"
                            } transition-all duration-500 shadow-sm`}
                          />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <PasswordRequirement
                          met={field.value.length >= 8}
                          text="Length 8+"
                        />
                        <PasswordRequirement
                          met={
                            /[a-z]/.test(field.value) &&
                            /[A-Z]/.test(field.value)
                          }
                          text="Upper/Lower"
                        />
                        <PasswordRequirement
                          met={/\d/.test(field.value)}
                          text="Numerical"
                        />
                        <PasswordRequirement
                          met={/[^a-zA-Z\d]/.test(field.value)}
                          text="Special"
                        />
                      </div>
                    </motion.div>
                  )}
                  <ErrorMessage
                    message={form.formState.errors.password?.message}
                  />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <FormControl>
                    <div className="relative group">
                      <input
                        {...field}
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm Password"
                        disabled={isLoading}
                        className={`w-full px-6 py-4 rounded-full border ${
                          form.formState.errors.confirmPassword
                            ? "border-red-500 bg-red-50/10"
                            : "border-gray-200 bg-white/50 group-hover:border-gray-300"
                        } focus:border-babyshopBlack focus:bg-white outline-none transition-all duration-300 peer placeholder-transparent pr-14 backdrop-blur-sm shadow-sm`}
                        id="register-confirm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-babyshopBlack transition-colors p-2 rounded-full hover:bg-gray-100/50"
                        disabled={isLoading}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="size-5" />
                        ) : (
                          <Eye className="size-5" />
                        )}
                      </button>
                      <label
                        htmlFor="register-confirm"
                        className={`absolute left-6 top-1/2 -translate-y-1/2 ${
                          form.formState.errors.confirmPassword
                            ? "text-red-500"
                            : "text-gray-400"
                        } transition-all duration-300 peer-placeholder-shown:text-base peer-focus:text-[10px] peer-focus:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:top-2.5 bg-white sm:bg-transparent sm:px-0 group-focus-within:bg-white sm:group-focus-within:px-1 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1 uppercase font-bold tracking-wider pointer-events-none`}
                      >
                        Confirm Password *
                      </label>
                    </div>
                  </FormControl>
                  <ErrorMessage
                    message={form.formState.errors.confirmPassword?.message}
                  />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="termsAccepted"
              render={({ field }) => (
                <FormItem className="flex items-start space-x-3 px-2 pt-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                      className="mt-1 size-5 rounded-md border-gray-300 data-[state=checked]:bg-babyshopBlack data-[state=checked]:border-babyshopBlack transition-all"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-xs text-gray-500 font-medium leading-relaxed cursor-pointer">
                      I have read and agree to the{" "}
                      <Link
                        href="/privacy"
                        className="text-babyshopBlack font-bold hover:underline"
                      >
                        Privacy Policy
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/terms"
                        className="text-babyshopBlack font-bold hover:underline"
                      >
                        Terms of Use
                      </Link>
                    </FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <div className="pt-4">
              <Button
                type="submit"
                className="w-full h-16 bg-babyshopBlack hover:bg-black/90 text-white font-bold rounded-full transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.15)] active:scale-[0.98] cursor-pointer group flex items-center justify-center gap-3"
                disabled={isLoading || !form.watch("termsAccepted")}
              >
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  >
                    <UserPlus className="size-6" />
                  </motion.div>
                ) : (
                  <>
                    <span className="text-lg">Create Account</span>
                    <UserPlus className="size-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </Button>
            </div>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-100" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-[0.2em]">
                <span className="bg-white/80 backdrop-blur-sm px-6 text-gray-400">
                  Quick Access
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <GoogleSignInButton
                disabled={isLoading}
                onSuccess={(userData, token) => {
                  setAuthToken(token);
                  updateUser(userData);
                  toast.success("Account created successfully");
                  if (onSuccess) onSuccess();
                  else router.push("/");
                }}
              />
              <GitHubSignInButton
                disabled={isLoading}
                onSuccess={(userData, token) => {
                  setAuthToken(token);
                  updateUser(userData);
                  toast.success("Account created successfully");
                  if (onSuccess) onSuccess();
                  else router.push("/");
                }}
              />
            </div>
          </form>
        </Form>
      </div>

      <div className="text-center mt-10 text-sm font-semibold text-gray-400">
        Already part of Babymart?{" "}
        <Link
          href="/auth/signin"
          className="text-babyshopBlack font-bold hover:underline ml-1.5 inline-flex items-center gap-1 group"
        >
          Sign In
        </Link>
      </div>
    </motion.div>
  );
}

function PasswordRequirement({ met, text }: { met: boolean; text: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <motion.div
        animate={{ scale: met ? 1.1 : 1 }}
        className={`size-4 rounded-full flex items-center justify-center ${
          met ? "bg-green-100/50" : "bg-gray-50"
        } transition-colors`}
      >
        {met ? (
          <Check className="w-2.5 h-2.5 text-green-500 stroke-3" />
        ) : (
          <div className="size-1 rounded-full bg-gray-300" />
        )}
      </motion.div>
      <span
        className={
          met ? "text-green-700 font-bold" : "text-gray-400 font-medium"
        }
      >
        {text}
      </span>
    </div>
  );
}
