import React from 'react';
import { Link } from 'react-router-dom';
import { Utensils, ArrowLeft, Home, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ROUTES } from '../constants/routes';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-lavender-50 flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white flex items-center justify-center shadow-elevated mb-6">
        <Utensils className="w-10 h-10 text-magenta-200" />
      </div>

      <span className="px-3 py-1 rounded-full bg-magenta-50 text-magenta-700 text-xs font-bold border border-magenta-200 uppercase tracking-widest mb-3">
        404 — Course Not Found
      </span>

      <h1 className="text-3xl sm:text-5xl font-black text-burgundy-950 tracking-tight">
        Table Not Found on Floor
      </h1>

      <p className="text-xs sm:text-sm text-brand-textSecondary max-w-md mt-2 leading-relaxed">
        The route you are attempting to visit does not exist or has been 86'ed from the restaurant directory.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to={ROUTES.DASHBOARD}>
          <Button variant="primary" size="lg" leftIcon={Home}>
            Return to Dashboard
          </Button>
        </Link>
        <Link to={ROUTES.LOGIN}>
          <Button variant="secondary" size="lg" leftIcon={ArrowLeft}>
            Sign In Terminal
          </Button>
        </Link>
      </div>

      <div className="mt-12 text-xs text-brand-textSecondary/60">
        RestaurantOS Architecture v1.0.0
      </div>
    </div>
  );
};
