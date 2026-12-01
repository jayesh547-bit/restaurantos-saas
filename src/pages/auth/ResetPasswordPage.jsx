import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, Eye, EyeOff, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { ROUTES } from '../../constants/routes';

export const ResetPasswordPage = () => {
  const { updatePassword, isLoading } = useAuth();
  const { addNotification } = useRestaurant();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    try {
      await updatePassword(newPassword);
      setUpdated(true);
      addNotification('Password Updated', 'Your credentials have been updated.', 'success');
      setTimeout(() => navigate(ROUTES.DASHBOARD), 1200);
    } catch (err) {
      setError(err?.message || 'Unable to update password. Request a fresh reset link.');
    }
  };

  return (
    <Card variant="glass" className="w-full shadow-2xl p-6 sm:p-8 space-y-5">
      <div>
        <Link
          to={ROUTES.LOGIN}
          className="inline-flex items-center space-x-1 text-xs font-bold text-burgundy-800 hover:text-magenta-700 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
        <h2 className="text-2xl font-black text-burgundy-950 tracking-tight">
          Set New Password
        </h2>
        <p className="text-xs text-brand-textSecondary mt-0.5">
          Choose a strong new password for your RestaurantOS terminal access.
        </p>
      </div>

      {updated ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Password updated cleanly! Redirecting to dashboard...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <Input
            label="New Password"
            type={showPassword ? 'text' : 'password'}
            name="newPassword"
            autoComplete="new-password"
            leftIcon={Lock}
            placeholder="Minimum 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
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
            className="w-full"
          >
            Update Password
          </Button>
        </form>
      )}
    </Card>
  );
};
