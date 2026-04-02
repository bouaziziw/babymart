"use client";

import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import SignInForm from "@/components/pages/auth/SignInForm";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { logo } from "@/assets/image";

function AuthHeader() {
  return (
    <header className="w-full bg-white border-b border-gray-100 py-6">
      <div className="max-w-6xl mx-auto px-4 flex justify-center">
        <Link href="/" className="hover:opacity-80 transition-opacity">
          <Image
            src={logo}
            alt="Babymart Logo"
            className="h-10 w-auto"
            priority
          />
        </Link>
      </div>
    </header>
  );
}

function SignInContent() {
  return (
    <div className="min-h-screen bg-white">
      <AuthHeader />
      <main className="flex items-center justify-center px-4 py-12 sm:py-20 animate-in fade-in duration-500">
        <div className="w-full max-w-[650px]">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome back
            </h1>
            <p className="text-sm text-gray-400 font-medium">
              Please enter your details to sign in
            </p>
          </div>

          <div className="bg-white p-2">
            <SignInForm />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-babyshopSky mb-4" />
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
