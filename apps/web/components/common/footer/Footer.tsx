"use client";

import React, { useState } from "react";
import TopFooter from "./TopFooter";
import HrLine from "../HrLine";
import Container from "../Container";
import { Title } from "../text";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { payment } from "../../../assets/image";
import { useSubscribe } from "../SubscriptionModal";

const informationTab = [
  { title: "About Us", href: "/about" },
  { title: "Top Searches", href: "/search" },
  { title: "Privacy Policy", href: "/privacy" },
  { title: "Terms and Conditions", href: "/terms" },
  { title: "Testimonials", href: "/testimonials" },
];
const CustomerTab = [
  { title: "My Account", href: "/account" },
  { title: "Track Order", href: "/track-order" },
  { title: "Shop", href: "/shop" },
  { title: "Wishlist", href: "/wishlist" },
  { title: "Returns/Exchange", href: "/returns" },
];
const OthersTab = [
  { title: "Partnership Programs", href: "/programs" },
  { title: "Associate Program", href: "/programs" },
  { title: "Wholesale Socks", href: "/programs" },
  { title: "Wholesale Funny Socks", href: "/programs" },
  { title: "Others", href: "/others" },
];

const Footer = () => {
  const [email, setEmail] = useState("");
  const { subscribe, isLoading } = useSubscribe();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await subscribe(email, "footer");
    if (success) {
      setEmail("");
    }
  };

  return (
    <footer className="w-full bg-babyshopWhite">
      <TopFooter />
      <HrLine />
      {/* FooterMiddle */}
      <Container className="py-10 hidden md:grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <Title className="text-lg mb-4">Information</Title>
          <div className="flex flex-col gap-2">
            {informationTab?.map((item) => (
              <Link
                href={item?.href}
                key={item?.title}
                className="text-babyshopBlack hover:text-babyshopSky hoverEffect"
              >
                {item?.title}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <Title className="text-lg mb-4">Customer Care</Title>
          <div className="flex flex-col gap-2">
            {CustomerTab?.map((item) => (
              <Link
                href={item?.href}
                key={item?.title}
                className="text-babyshopBlack hover:text-babyshopSky hoverEffect"
              >
                {item?.title}
              </Link>
            ))}
          </div>
        </div>{" "}
        <div>
          <Title className="text-lg mb-4">Other Business</Title>
          <div className="flex flex-col gap-2">
            {OthersTab?.map((item) => (
              <Link
                href={item?.href}
                key={item?.title}
                className="text-babyshopBlack hover:text-babyshopSky hoverEffect"
              >
                {item?.title}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <Title className="text-lg mb-4">Newsletter</Title>
          <form
            onSubmit={handleSubscribe}
            className="flex flex-col gap-2 relative"
          >
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="border rounded-full pl-3 pr-16 h-14 placeholder:text-babyshopBlack/50 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="bg-linear-to-r from-babyshopSky to-babyshopPurple text-babyshopWhite w-14 h-14 rounded-full flex items-center justify-center absolute top-0 right-0 hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ArrowRight />
              )}
            </button>
          </form>
        </div>
      </Container>
      <HrLine />
      {/* FooterBottom */}
      <Container className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-5">
        <Link
          href="https://www.reactbd.com/projects/babymart-ecommerce-application-website-mobile-admin-server"
          className="hover:text-babyshopSky hoverEffect"
        >
          <p className="text-sm">© 2026 babymart Theme. All rights reserved.</p>
        </Link>
        <div className="flex items-center gap-2">
          <p className="text-sm">We using safe payment for</p>
          <Image src={payment} alt="paymentImage" />
        </div>
      </Container>
    </footer>
  );
};

export default Footer;
