import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { KeyRound, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingButton } from '@/components/common/LoadingButton';
import { changePassword } from '@/api/auth.api';
import { apiErrorMessage } from '@/api/client';
import { logout, setToken } from '@/lib/auth';

const MIN_LENGTH = 8;
const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };
const FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
];

// The only screen available to an account that must change its password.
export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.newPassword.length < MIN_LENGTH) {
      setError(`New password must be at least ${MIN_LENGTH} characters long`);
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const { token } = await changePassword(form);
      setToken(token);
      queryClient.clear();
      toast.success('Password changed');
      navigate('/', { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center p-4 bg-[#050811] overflow-hidden">
      {/* Same background video as the sign-in page: this screen is what /login shows while a password change is due. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
        <video
          src="/bg-video.mp4?v=c9bc4565"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: 'brightness(0.68) contrast(1.06)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/25" />
      </div>
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-5">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <KeyRound className="h-5 w-5 text-blue-600 dark:text-sky-400" />
            Change your password
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            You must set a new password before you can use the system. Use at least {MIN_LENGTH} characters.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {FIELDS.map((field) => (
            <div key={field.name} className="space-y-1.5">
              <Label htmlFor={field.name}>{field.label}</Label>
              <Input
                id={field.name}
                type="password"
                autoComplete={field.autoComplete}
                value={form[field.name]}
                onChange={(e) => setForm((prev) => ({ ...prev, [field.name]: e.target.value }))}
              />
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 pt-1">
            <Button type="button" variant="outline" onClick={handleLogout} className="gap-2">
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
            <LoadingButton type="submit" loading={saving}>
              Change password
            </LoadingButton>
          </div>
        </form>
      </div>
    </main>
  );
}
