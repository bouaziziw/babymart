"use client";

import { create } from "zustand";

export type AuthView =
  | "login"
  | "register"
  | "forgot-password"
  | "reset-password"
  | "otp";

interface HeaderState {
  isAuthOpen: boolean;
  authView: AuthView;
  onAuthOpen: (view?: AuthView) => void;
  onAuthClose: () => void;
  setAuthView: (view: AuthView) => void;
}

export const useHeaderStore = create<HeaderState>((set) => ({
  isAuthOpen: false,
  authView: "login",
  onAuthOpen: (view = "login") => set({ isAuthOpen: true, authView: view }),
  onAuthClose: () => set({ isAuthOpen: false }),
  setAuthView: (view) => set({ authView: view }),
}));
