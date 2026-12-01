import React from 'react';
import { motion } from 'framer-motion';
import { Utensils, Sparkles, ChefHat, Flame, Star } from 'lucide-react';

export const FallbackHero2D = () => {
  return (
    <div className="w-full h-full flex items-center justify-center p-6 relative overflow-hidden select-none">
      {/* Background Ambient Glows */}
      <div className="absolute w-72 h-72 rounded-full bg-magenta-500/15 blur-3xl pointer-events-none" />
      <div className="absolute w-60 h-60 -bottom-10 -left-10 rounded-full bg-burgundy-600/15 blur-3xl pointer-events-none" />

      {/* Floating 2.5D Cloche Visual */}
      <motion.div
        animate={{
          y: [-10, 10, -10],
          rotate: [-1, 1, -1]
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className="relative z-10 flex flex-col items-center"
      >
        {/* Dome Crown / Finial */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-burgundy-900 to-magenta-600 shadow-md border-2 border-white/60 mb-1" />
        <div className="w-4 h-3 bg-burgundy-800 rounded-sm mb-1" />

        {/* Dome Body */}
        <div className="w-56 h-36 rounded-t-full bg-gradient-to-b from-white via-lavender-100 to-lavender-200 border-2 border-white shadow-2xl relative overflow-hidden flex items-center justify-center">
          {/* Reflective Sheen Highlights */}
          <div className="absolute top-4 left-6 w-16 h-24 rounded-full bg-white/70 blur-md transform -rotate-12 pointer-events-none" />
          
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white flex items-center justify-center shadow-lg border border-white/30">
            <Utensils className="w-8 h-8 text-magenta-200" />
          </div>
        </div>

        {/* Cloche Base Tray */}
        <div className="w-64 h-5 rounded-full bg-gradient-to-r from-lavender-200 via-white to-lavender-200 border border-lavender-300 shadow-lg mt-0.5" />

        {/* Soft Floor Shadow */}
        <div className="w-48 h-4 rounded-full bg-burgundy-950/15 blur-md mt-6" />

        {/* Orbiting Floating Badges */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-4 -right-6 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-elevated border border-lavender-200 flex items-center space-x-1.5 text-xs font-bold text-burgundy-950"
        >
          <Sparkles className="w-3.5 h-3.5 text-magenta-600" />
          <span>AI Gastronomy</span>
        </motion.div>

        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="absolute -bottom-2 -left-6 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-elevated border border-lavender-200 flex items-center space-x-1.5 text-xs font-bold text-brand-textPrimary"
        >
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>Michelin OS</span>
        </motion.div>
      </motion.div>
    </div>
  );
};
