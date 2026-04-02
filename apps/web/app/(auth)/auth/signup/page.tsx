"use client";

import SignUpForm from "@/components/pages/auth/SignUpForm";
import { ArrowLeft } from "lucide-react";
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

function SignUpPage() {
  return (
    <div className="min-h-screen bg-white">
      <AuthHeader />
      <main className="flex items-center justify-center px-4 py-10 animate-in fade-in duration-500">
        <div className="w-full max-w-[650px]">
          <div className="text-center mb-5">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Create an account
            </h1>
            <p className="text-sm text-gray-400 font-medium">
              Join Babymart for a premium shopping experience
            </p>
          </div>

          <div className="bg-white p-2">
            <SignUpForm />
          </div>
        </div>
      </main>
    </div>
  );
}

export default SignUpPage;
