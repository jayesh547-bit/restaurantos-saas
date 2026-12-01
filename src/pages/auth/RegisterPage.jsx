import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  User,
  Mail,
  Lock,
  ArrowRight,
  UtensilsCrossed,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { isValidEmail } from '../../utils/validators';
import { ROUTES } from '../../constants/routes';

export const RegisterPage = () => {
  const { register, isLoading, isCloudAuth } = useAuth();
  const { addNotification, setSettings } = useRestaurant();
  const navigate = useNavigate();

  const [restaurantName, setRestaurantName] = useState(isCloudAuth ? '' : 'L’Aura Gastronomy');
  const [ownerName, setOwnerName] = useState(isCloudAuth ? '' : 'Marco Pierre');
  const [email, setEmail] = useState(isCloudAuth ? '' : 'marco@laura.com');
  const [password, setPassword] = useState(isCloudAuth ? '' : 'password123');
  const [cuisineType, setCuisineType] = useState('Modern Gastronomy & Wine Bar');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [verificationPendingEmail, setVerificationPendingEmail] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!restaurantName.trim()) newErrors.restaurantName = 'Restaurant name is required';
    if (!ownerName.trim()) newErrors.ownerName = 'Owner name is required';
    if (!email.trim()) newErrors.email = 'Email address is required';
    else if (!isValidEmail(email)) newErrors.email = 'Valid email is required';
    if (!password || password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const result = await register({
        restaurantName,
        ownerName,
        email,
        password,
        cuisineType,
      });

      if (result.requiresEmailVerification) {
        setVerificationPendingEmail(result.email);
        addNotification(
          'Verify Your Email',
          `Check ${result.email} to confirm your account and initialize ${restaurantName}.`,
          'info'
        );
        return;
      }

      setSettings((prev) => ({
        ...prev,
        restaurantName,
      }));

      addNotification(
        'Venue Created!',
        `Welcome, ${ownerName}. RestaurantOS workspace ready.`,
        'success'
      );
      navigate(ROUTES.DASHBOARD);
    } catch (err) {
      setErrors({ form: err?.message || 'Registration failed. Please try again.' });
    }
  };

  if (verificationPendingEmail) {
    return (
      <Card variant="glass" className="w-full shadow-2xl p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-burgundy-950">Confirm Your Account Email</h2>
        <p className="text-xs sm:text-sm text-brand-textSecondary leading-relaxed">
          We sent a verification link to <strong>{verificationPendingEmail}</strong>. Once confirmed,
          sign in to complete provisioning for <strong>{restaurantName}</strong>.
        </p>
        <Link
          to={ROUTES.LOGIN}
          className="inline-flex items-center justify-center space-x-2 w-full py-3 rounded-2xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs font-bold"
        >
          <span>Return to Sign In</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </Card>
    );
  }

  return (
    <Card variant="glass" className="w-full shadow-2xl p-6 sm:p-8 space-y-6">
      <div>
        <div className="flex items-center space-x-2">
          <span
            className={`w-2 h-2 rounded-full animate-ping ${
              isCloudAuth ? 'bg-emerald-500' : 'bg-magenta-500'
            }`}
          />
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-burgundy-800">
            {isCloudAuth ? 'Cloud Tenant Onboarding' : 'Onboard New Venue'}
          </span>
        </div>
        <h2 className="text-2xl font-black text-burgundy-950 tracking-tight mt-1">
          Register RestaurantOS
        </h2>
        <p className="text-xs text-brand-textSecondary mt-0.5">
          Deploy an isolated multi-interface SaaS workspace for your dining venue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {errors.form && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errors.form}
          </div>
        )}

        <Input
          label="Restaurant Venue Name"
          type="text"
          name="restaurantName"
          autoComplete="organization"
          leftIcon={Store}
          placeholder="e.g. L’Aura Gastronomy"
          value={restaurantName}
          onChange={(e) => setRestaurantName(e.target.value)}
          error={errors.restaurantName}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Owner / General Manager"
            type="text"
            name="fullName"
            autoComplete="name"
            leftIcon={User}
            placeholder="e.g. Marco Pierre"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            error={errors.ownerName}
            required
          />

          <Input
            label="Cuisine & Concept"
            type="text"
            name="cuisineType"
            leftIcon={UtensilsCrossed}
            placeholder="e.g. Artisanal Italian"
            value={cuisineType}
            onChange={(e) => setCuisineType(e.target.value)}
          />
        </div>

        <Input
          label="Business Email"
          type="email"
          name="email"
          autoComplete="username"
          spellCheck={false}
          leftIcon={Mail}
          placeholder="chef@restaurant.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />

        <Input
          label="Master Password"
          type={showPassword ? 'text' : 'password'}
          name="newPassword"
          autoComplete="new-password"
          leftIcon={Lock}
          placeholder="Minimum 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="p-1 text-brand-textSecondary hover:text-burgundy-900"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <Button
          type="submit"
          variant="magenta"
          size="lg"
          isLoading={isLoading}
          rightIcon={ArrowRight}
          className="w-full mt-2"
        >
          Initialize RestaurantOS
        </Button>
      </form>

      <div className="pt-2 border-t border-lavender-200/80 text-center text-xs text-brand-textSecondary">
        <span>Already have an active terminal? </span>
        <Link
          to={ROUTES.LOGIN}
          className="font-bold text-burgundy-900 hover:text-magenta-600 transition-colors"
        >
          Sign In
        </Link>
      </div>
    </Card>
  );
};
