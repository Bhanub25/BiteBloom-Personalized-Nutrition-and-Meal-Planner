import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ArrowRight } from "lucide-react";

import Features from "./Features";
import DietPlans from "./DietPlans";
import Dieticians from "./Dieticians";
import Articles from "./Articles";
import Contact from "./Contact";

export default function Home() {

  const navigate = useNavigate();

  /* HERO SLIDES */
  const heroImages = [

    "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1920&auto=format&fit=crop",

    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1920&auto=format&fit=crop",

    "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=1920&auto=format&fit=crop",

    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1920&auto=format&fit=crop",

  ];

  const [currentSlide, setCurrentSlide] =
    useState(0);

  /* AUTO SLIDESHOW */
  useEffect(() => {

    const interval = setInterval(() => {

      setCurrentSlide((prev) =>
        prev === heroImages.length - 1
          ? 0
          : prev + 1
      );

    }, 4000);

    return () =>
      clearInterval(interval);

  }, []);

  /* SCROLL TO SECTION */
  const scrollToSection = (id) => {

    const el =
      document.getElementById(id);

    if (el) {

      el.scrollIntoView({
        behavior: "smooth",
      });

    }

  };

  /* LOGIN REDIRECT */
  const goToLogin = () => {

    navigate("/login");

  };

  return (

    <div className="bg-[#120401] text-white overflow-x-hidden">

      {/* HERO SECTION */}
      <section
        id="home"
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
      >

        {/* SLIDESHOW */}
        <div className="absolute inset-0">

          {heroImages.map(
            (img, index) => (

              <img
                key={index}
                src={img}
                alt="Healthy Food"
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[2000ms] ${
                  currentSlide === index
                    ? "opacity-40"
                    : "opacity-0"
                }`}
              />

            )
          )}

          {/* OVERLAY */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-[#120401]" />

        </div>

        {/* CONTENT */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center flex flex-col items-center">

          {/* BADGE */}
          <span className="bg-orange-400/10 border border-orange-300/20 text-orange-300 px-5 py-2 rounded-full text-sm font-semibold tracking-wider backdrop-blur-md mb-6 animate-pulse">

            🍃 Smart Nutrition & Wellness Platform

          </span>

          {/* TITLE */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight max-w-4xl">

            Track.{" "}

            <span className="bg-gradient-to-r from-orange-300 to-orange-500 bg-clip-text text-transparent">

              Improve.

            </span>{" "}

            <span className="bg-gradient-to-r from-yellow-300 via-orange-400 to-red-400 bg-clip-text text-transparent">

              Transform.

            </span>

          </h1>

          {/* DESCRIPTION */}
          <p className="text-gray-300 mt-6 max-w-2xl text-base md:text-lg leading-relaxed">

            Personalized meal planning, certified dieticians,
            smart nutrition tracking, and health analytics —
            everything designed to improve your lifestyle naturally.

          </p>

          {/* BUTTONS */}
          <div className="flex flex-wrap gap-4 mt-10 justify-center">

            <button
              onClick={goToLogin}
              className="bg-gradient-to-r from-orange-400 to-orange-600 hover:from-orange-500 hover:to-red-500 px-8 py-4 rounded-full flex items-center gap-2 transition duration-300 font-bold shadow-xl hover:scale-105"
            >

              Get Started

              <ArrowRight size={18} />

            </button>

            <button
              onClick={() =>
                scrollToSection("plans")
              }
              className="border border-orange-400/40 hover:bg-orange-500/10 px-8 py-4 rounded-full transition duration-300 font-semibold hover:scale-105"
            >

              Explore Plans

            </button>

          </div>

          {/* FEATURE CARDS */}
          <div className="grid md:grid-cols-4 gap-5 mt-20 w-full">

            {[
              {
                title:
                  "Custom Meal Plans",
                desc:
                  "AI-assisted meal recommendations personalized for your body goals.",
              },
              {
                title:
                  "Progress Tracking",
                desc:
                  "Track calories, hydration, weight, and nutrition in real-time.",
              },
              {
                title:
                  "Expert Dieticians",
                desc:
                  "Connect instantly with certified nutrition specialists.",
              },
              {
                title:
                  "Health Reports",
                desc:
                  "Download beautiful PDF reports and health summaries.",
              },
            ].map((item, index) => (

              <div
                key={index}
                onClick={goToLogin}
                className="bg-[#2a120d]/40 backdrop-blur-md border border-[#4a1c12] rounded-2xl p-6 text-left hover:scale-105 transition duration-300 shadow-xl cursor-pointer"
              >

                <h3 className="font-bold text-lg mb-2 text-orange-300">

                  {item.title}

                </h3>

                <p className="text-gray-400 text-sm leading-relaxed">

                  {item.desc}

                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* FEATURES */}
      <section
        id="features"
        className="py-8"
        onClick={goToLogin}
      >
        <Features />
      </section>

      {/* DIET PLANS */}
      <section
        id="plans"
        className="py-8"
      >

        {/* TITLE */}
        <div className="text-center mb-12">

          <h2 className="text-4xl font-bold">

            Diet Plans

          </h2>

          <p className="text-gray-400 mt-3">

            Choose a nutrition plan crafted for your goals.

          </p>

        </div>

        {/* PLAN CARDS */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto px-6">

          {[
            {
              title: "Weight Loss",
              image:
                "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop",
            },
            {
              title: "Muscle Gain",
              image:
                "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop",
            },
            {
              title: "Keto Diet",
              image:
                "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1200&auto=format&fit=crop",
            },
            {
              title: "Vegan Plan",
              image:
                "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
            },
            {
              title: "Diabetic Care",
              image:
                "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=1200&auto=format&fit=crop",
            },
            {
              title: "Balanced Nutrition",
              image:
                "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop",
            },
          ].map((plan, index) => (

            <div
              key={index}
              onClick={goToLogin}
              className="bg-[#1d0905] border border-[#4d2316] rounded-3xl overflow-hidden hover:scale-105 transition duration-300 shadow-xl cursor-pointer"
            >

              <img
                src={plan.image}
                alt={plan.title}
                className="h-56 w-full object-cover"
              />

              <div className="p-6">

                <h3 className="text-2xl font-bold text-orange-300">

                  {plan.title}

                </h3>

                <p className="text-gray-400 text-sm mt-3">

                  Personalized meal schedules and nutrition guidance.

                </p>

                <button className="mt-5 bg-gradient-to-r from-orange-400 to-orange-600 px-5 py-3 rounded-xl text-sm font-bold hover:scale-105 transition">

                  View Plan

                </button>

              </div>

            </div>

          ))}

        </div>

      </section>

      {/* OTHER SECTIONS */}
      <section
        id="dieticians"
        className="py-8"
        onClick={goToLogin}
      >
        <Dieticians />
      </section>

      <section
        id="articles"
        className="py-8"
        onClick={goToLogin}
      >
        <Articles />
      </section>

      <section
        id="contact"
        className="py-8"
      >
        <Contact />
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#2f120d] mt-10 bg-[#0d0200]">

        <div className="max-w-7xl mx-auto px-6 py-14 grid md:grid-cols-5 gap-10">

          {/* LOGO */}
          <div>

            <h2 className="text-2xl font-extrabold">

              <span className="text-white">
                BITE
              </span>{" "}

              <span className="text-orange-400">
                BLOOM
              </span>

            </h2>

            <p className="text-gray-500 text-sm mt-4 leading-relaxed">

              Personalized wellness ecosystem powered by nutrition and smart health analytics.

            </p>

          </div>

          {/* ABOUT */}
          <div>

            <h3 className="font-bold text-white mb-4">

              About

            </h3>

            <ul className="space-y-2 text-gray-400 text-sm">

              <li className="hover:text-orange-300 cursor-pointer">
                Company
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                Careers
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                Certified Experts
              </li>

            </ul>

          </div>

          {/* HELP */}
          <div>

            <h3 className="font-bold text-white mb-4">

              Help

            </h3>

            <ul className="space-y-2 text-gray-400 text-sm">

              <li className="hover:text-orange-300 cursor-pointer">
                Support
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                FAQs
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                Terms & Conditions
              </li>

            </ul>

          </div>

          {/* POLICY */}
          <div>

            <h3 className="font-bold text-white mb-4">

              Consumer Policy

            </h3>

            <ul className="space-y-2 text-gray-400 text-sm">

              <li className="hover:text-orange-300 cursor-pointer">
                Privacy Policy
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                Refund Policy
              </li>

              <li className="hover:text-orange-300 cursor-pointer">
                Security
              </li>

            </ul>

          </div>

          {/* CONTACT */}
          <div>

            <h3 className="font-bold text-white mb-4">

              Mail Us

            </h3>

            <p className="text-gray-400 text-sm leading-relaxed">

              support@bitebloom.com

            </p>

            <div className="flex gap-4 mt-5">

              <div className="w-10 h-10 rounded-full bg-[#2a120d] flex items-center justify-center hover:bg-orange-500 transition cursor-pointer">

                🌐

              </div>

              <div className="w-10 h-10 rounded-full bg-[#2a120d] flex items-center justify-center hover:bg-orange-500 transition cursor-pointer">

                📸

              </div>

              <div className="w-10 h-10 rounded-full bg-[#2a120d] flex items-center justify-center hover:bg-orange-500 transition cursor-pointer">

                ▶️

              </div>

            </div>

          </div>

        </div>

        {/* BOTTOM */}
        <div className="border-t border-[#2a120d] py-5 text-center text-gray-500 text-sm">

          © 2026 Certified BiteBloom.com — All Rights Reserved.

        </div>

      </footer>

    </div>

  );

}