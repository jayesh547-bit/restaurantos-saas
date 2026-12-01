import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { isValidEmail } from '../../utils/validators';
import { ROUTES } from '../../constants/routes';

export const LoginPage = () => {
  const { login, requestPasswordReset, isLoading, isCloudAuth } = useAuth();
  const { addNotification } = useRestaurant();
  const navigate = useNavigate();

  const [email, setEmail] = useState(isCloudAuth ? '' : 'owner@restaurantos.io');
  const [password, setPassword] = useState(isCloudAuth ? '' : 'password123');
  const [selectedRole, setSelectedRole] = useState('owner');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState(null); // { type: 'success'|'error', message }

  const handleQuickRole = (roleKey, emailVal) => {
    setSelectedRole(roleKey);
    setEmail(emailVal);
    setPassword('password123');
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!email.trim()) newErrors.email = 'Email address is required';
    else if (!isValidEmail(email)) newErrors.email = 'Please enter a valid email address';

    if (!password) newErrors.password = 'Password is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const user = await login({ email, password, role: selectedRole });
      addNotification(
        'Welcome Back!',
        `Signed in as ${user.name} (${String(user.role || 'member').toUpperCase()})`,
        'success'
      );
      navigate(
        user.role === 'kitchen_staff' || user.role === 'kitchen' ? ROUTES.KITCHEN : ROUTES.DASHBOARD
      );
    } catch (err) {
      setErrors({ form: err?.message || 'Authentication failed. Please check credentials.' });
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetStatus(null);
    if (!resetEmail.trim() || !isValidEmail(resetEmail)) {
      setResetStatus({ type: 'error', message: 'Please enter a valid account email address.' });
      return;
    }

    try {
      const res = await requestPasswordReset(resetEmail);
      const message =
        res.mode === 'supabase'
          ? `Password recovery instructions sent to ${resetEmail.trim()}.`
          : `Demo mode: Simulated reset link prepared for ${resetEmail.trim()}. Connect Supabase in .env.local for real emails.`;
      setResetStatus({ type: 'success', message });
      addNotification('Password Reset Dispatched', message, 'info');
    } catch (err) {
      setResetStatus({
        type: 'error',
        message: err?.message || 'Unable to send reset email.',
      });
    }
  };

  if (isResetMode) {
    return (
      <Card variant="glass" className="w-full shadow-2xl p-6 sm:p-8 space-y-5">
        <div>
          <button
            type="button"
            onClick={() => {
              setIsResetMode(false);
              setResetStatus(null);
            }}
            className="inline-flex items-center space-x-1 text-xs font-bold text-burgundy-800 hover:text-magenta-700 mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </button>
          <h2 className="text-2xl font-black text-burgundy-950 tracking-tight">
            Reset Password
          </h2>
          <p className="text-xs text-brand-textSecondary mt-0.5">
            Enter your RestaurantOS account email to receive a recovery link.
          </p>
        </div>

        <form onSubmit={handleResetSubmit} className="space-y-4">
          {resetStatus && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-start space-x-2 ${
                resetStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {resetStatus.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              )}
              <span>{resetStatus.message}</span>
            </div>
          )}

          <Input
            label="Account Email Address"
            type="email"
            autoComplete="username"
            spellCheck={false}
            leftIcon={Mail}
            placeholder="owner@yourrestaurant.com"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />

          <Button
            type="submit"
            variant="magenta"
            size="lg"
            isLoading={isLoading}
            rightIcon={ArrowRight}
            className="w-full"
          >
            Send Reset Link
          </Button>
        </form>
      </Card>
    );
  }

  return (
    <Card variant="glass" className="w-full shadow-2xl p-6 sm:p-8 space-y-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span
              className={`w-2 h-2 rounded-full animate-ping ${
                isCloudAuth ? 'bg-emerald-500' : 'bg-magenta-500'
              }`}
            />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-burgundy-800">
              {isCloudAuth ? 'Supabase Auth Enabled' : 'Demo Terminal Access'}
            </span>
          </div>
          {isCloudAuth && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3" />
              <span>Multi-Tenant RLS</span>
            </span>
          )}
        </div>
        <h2 className="text-2xl font-black text-burgundy-950 tracking-tight mt-1">
          Welcome to RestaurantOS
        </h2>
        <p className="text-xs text-brand-textSecondary mt-0.5">
          Sign in to manage floor seating, live tickets, and AI revenue radar.
        </p>
      </div>

      {/* Demo Role Quick-Select Pills (only shown in local demo mode) */}
      {!isCloudAuth && (
        <div className="space-y-1.5 p-3 bg-lavender-100/70 rounded-2xl border border-lavender-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary block">
            One-Click Demo Roles:
          </span>
          <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleQuickRole('owner', 'owner@restaurantos.io')}
              className={`py-1.5 rounded-xl transition-all ${
                selectedRole === 'owner'
                  ? 'bg-burgundy-800 text-white shadow-sm font-bold'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-200'
              }`}
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() => handleQuickRole('manager', 'manager@restaurantos.io')}
              className={`py-1.5 rounded-xl transition-all ${
                selectedRole === 'manager'
                  ? 'bg-burgundy-800 text-white shadow-sm font-bold'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-200'
              }`}
            >
              Manager
            </button>
            <button
              type="button"
              onClick={() => handleQuickRole('kitchen', 'kitchen@restaurantos.io')}
              className={`py-1.5 rounded-xl transition-all ${
                selectedRole === 'kitchen'
                  ? 'bg-burgundy-800 text-white shadow-sm font-bold'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-200'
              }`}
            >
              Chef
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.form && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errors.form}
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          name="email"
          autoComplete="username"
          spellCheck={false}
          leftIcon={Mail}
          placeholder="owner@restaurantos.io"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          leftIcon={Lock}
          placeholder="••••••••"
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

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center space-x-2 text-brand-textSecondary cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded text-burgundy-800" />
            <span>Remember terminal</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setResetEmail(email || '');
              setIsResetMode(true);
            }}
            className="text-magenta-700 hover:text-burgundy-900 font-semibold"
          >
            Forgot password?
          </button>
        </div>

        <Button
          type="submit"
          variant="magenta"
          size="lg"
          isLoading={isLoading}
          rightIcon={ArrowRight}
          className="w-full"
        >
          Sign In to Terminal
        </Button>
      </form>

      <div className="pt-2 border-t border-lavender-200/80 text-center text-xs text-brand-textSecondary">
        <span>Don't have a RestaurantOS venue registered? </span>
        <Link
          to={ROUTES.REGISTER}
          className="font-bold text-burgundy-900 hover:text-magenta-600 transition-colors"
        >
          Create Restaurant
        </Link>
      </div>
    </Card>
  );
};
