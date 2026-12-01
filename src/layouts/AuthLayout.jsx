import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Hero3DContainer } from '../components/3d/Hero3DContainer';
import { ToastContainer } from '../components/common/ToastContainer';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-lavender-50 flex flex-col justify-between selection:bg-magenta-100 selection:text-burgundy-900">
      {/* Top Navbar */}
      <header className="px-6 sm:px-12 py-5 flex items-center justify-between">
        <Link to="/login" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-burgundy-900 via-burgundy-800 to-magenta-600 flex items-center justify-center text-white shadow-soft transition-transform group-hover:scale-105">
            <Sparkles className="w-5 h-5 text-magenta-200" />
          </div>
          <div>
            <span className="font-black text-xl tracking-tight bg-gradient-to-r from-burgundy-950 via-burgundy-800 to-magenta-700 bg-clip-text text-transparent">
              RestaurantOS
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-magenta-50 text-magenta-700 border border-magenta-200/60 ml-2 uppercase">
              Phase 1 Core
            </span>
          </div>
        </Link>

        <div className="flex items-center space-x-3 text-xs">
          <Link
            to="/order/aura-dining"
            className="text-brand-textSecondary hover:text-burgundy-900 font-semibold transition-colors hidden sm:inline"
          >
            Guest Mobile Menu
          </Link>
          <Link
            to="/kitchen"
            className="text-brand-textSecondary hover:text-burgundy-900 font-semibold transition-colors hidden sm:inline"
          >
            Kitchen KDS
          </Link>
        </div>
      </header>

      {/* Main Split Body: 3D Experience (Left/Right) + Auth Form */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-4 sm:py-8 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Section: 3D Culinary Experience */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-white/80 border border-lavender-200 shadow-sm text-xs font-bold text-burgundy-900">
              <span className="w-2 h-2 rounded-full bg-magenta-500 animate-pulse" />
              <span>Next-Generation Culinary SaaS</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-burgundy-950 tracking-tight leading-[1.15]">
              Intelligent Gastronomy & <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-burgundy-800 to-magenta-600 bg-clip-text text-transparent">
                Restaurant Automation
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-brand-textSecondary max-w-lg leading-relaxed">
              Unified operating system coordinating table QR tokens, real-time kitchen line ticketing, AI financial radar, and customer ordering.
            </p>

            {/* Interactive 3D Canvas Cloche */}
            <div className="w-full max-w-lg h-72 sm:h-96">
              <Hero3DContainer />
            </div>
          </div>

          {/* Right Form Card: Outlet for Login or Register */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center text-xs text-brand-textSecondary/70 border-t border-lavender-200/60">
        <p>© 2026 RestaurantOS Platform • Enterprise Multi-Interface Restaurant SaaS</p>
      </footer>
      <ToastContainer />
    </div>
  );
};
