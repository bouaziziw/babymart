"use client";

import {
  User,
  ShoppingBag,
  UserCircle,
  Heart,
  Settings,
  LogOut,
  Package,
  Bell,
  Store,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect } from "react";
import { useUserStore } from "../../../lib/store";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import { Separator } from "../../ui/separator";
import { useRouter } from "next/navigation";

import { useHeaderStore } from "@/store/useHeaderStore";

const UserButton = () => {
  const { isAuthenticated, authUser, logoutUser } = useUserStore();
  const { onAuthOpen } = useHeaderStore();
  const [open, setOpen] = useState(false);
  const [isVendor, setIsVendor] = useState(false);
  const [vendorStatus, setVendorStatus] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && authUser) {
      checkVendorStatus();
    }
  }, [isAuthenticated, authUser]);

  const checkVendorStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        if (data.isVendor && data.vendor) {
          setIsVendor(true);
          setVendorStatus(data.vendor.status);
        }
      }
    } catch (error) {
      console.error("Failed to check vendor status:", error);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setOpen(false);
    router.push("/");
  };

  // If not authenticated, show the sign-in link
  if (!isAuthenticated || !authUser) {
    return (
      <button
        onClick={() => onAuthOpen("login")}
        className="flex items-center gap-2 group hover:text-babyshopSky hoverEffect text-left"
      >
        <User size={30} />
        <span>
          <p className="text-xs font-medium">Welcome</p>
          <p className="font-semibold text-sm">Sign in / Register</p>
        </span>
      </button>
    );
  }

  // If authenticated, show dropdown menu
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center gap-2 group hover:text-babyshopSky hoverEffect"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={(e) => {
            // Check if mouse is moving to the popover content
            const relatedTarget = e.relatedTarget as HTMLElement;
            if (
              !relatedTarget ||
              !relatedTarget.closest('[data-slot="popover-content"]')
            ) {
              setOpen(false);
            }
          }}
        >
          <span className="w-10 h-10 border rounded-full p-1 group-hover:border-babyshopSky hoverEffect">
            {authUser.avatar ? (
              <Image
                src={authUser.avatar}
                alt="userImage"
                width={40}
                height={40}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="h-full w-full rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-sm font-semibold">
                {authUser.name?.charAt(0).toUpperCase() || "?"}
              </div>
            )}
          </span>
          <span className="text-left">
            <p className="text-xs font-medium">Welcome</p>
            <p className="font-semibold text-sm">
              {authUser.name || "My Profile"}
            </p>
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-64 p-2"
        align="end"
        sideOffset={8}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <div className="space-y-1">
          {/* User Info Header */}
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-semibold text-gray-900">
              {authUser.name}
            </p>
            <p className="text-xs text-gray-500">{authUser.email}</p>
          </div>

          <Separator />

          {/* Menu Items */}
          <div className="py-1 space-y-1">
            <Link
              href="/user/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <UserCircle className="w-4 h-4" />
              <span>My Profile</span>
            </Link>

            {/* Vendor Dashboard Link - Only for approved vendors or users with vendor role */}
            {((isVendor && vendorStatus === "approved") ||
              authUser.role === "vendor") && (
              <Link
                href="/vendor"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm text-purple-700 hover:bg-purple-50 rounded-md transition-colors font-medium"
              >
                <Store className="w-4 h-4" />
                <span>Vendor Dashboard</span>
              </Link>
            )}

            <Link
              href="/user/orders"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <Package className="w-4 h-4" />
              <span>Orders</span>
            </Link>

            <Link
              href="/user/wishlist"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <Heart className="w-4 h-4" />
              <span>Wishlist</span>
            </Link>

            <Link
              href="/user/notifications"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span>Notifications</span>
            </Link>

            <Link
              href="/shop"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Continue Shopping</span>
            </Link>

            <Link
              href="/user/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </Link>
          </div>

          <Separator />

          {/* Logout Button */}
          <div className="py-1">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors w-full"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default UserButton;
