import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader, Lock, Mail, Rocket, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function Field({ icon: Icon, right, ...props }) {
  return (
    <div className="relative">
      <Icon
        size={17}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-steel-400"
      />
      <input className="input-metal pl-10 pr-11" {...props} />
      {right}
    </div>
  );
}

export default function Auth() {
  const { user, loading, login, register } = useAuth();
  const location = useLocation();

  const [tab, setTab] = useState('member'); // 'member' | 'admin'
  const [mode, setMode] = useState('login'); // 'login' | 'register' (member only)
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdminTab = tab === 'admin';
  const isRegister = !isAdminTab && mode === 'register';

  // Already signed in (or just signed in): leave the auth page
  if (!loading && user) {
    const destination =
      user.role === 'admin' ? '/admin' : location.state?.from?.pathname || '/dashboard';
    return <Navigate to={destination} replace />;
  }

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const switchTab = (next) => {
    setTab(next);
    setError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister && form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);
    try {
      if (isAdminTab) {
        await login(form.email, form.password, true);
      } else if (isRegister) {
        await register(form.name, form.email, form.password);
      } else {
        await login(form.email, form.password, false);
      }
      // Redirect happens above once `user` is set
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const heading = isAdminTab ? 'Admin Portal' : isRegister ? 'Join the team' : 'Welcome back';
  const submitLabel = isAdminTab ? 'Sign in as Admin' : isRegister ? 'Create account' : 'Sign in';

  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="accent-bg grid h-10 w-10 place-items-center rounded-lg shadow-lg shadow-accent-500/30">
            <Rocket size={21} className="text-white" />
          </span>
          <span className="accent-text font-display text-2xl font-bold tracking-wide">
            LaunchPad
          </span>
        </Link>

        <div className="metal-card p-8">
          {/* Member / Admin tabs */}
          <div className="grid grid-cols-2 rounded-xl border border-steel-300/15 bg-graphite-950/60 p-1">
            {[
              { id: 'member', label: 'Member', icon: User },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                  tab === id
                    ? 'accent-bg text-white shadow'
                    : 'text-steel-300 hover:text-accent-300'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>

          <h1 className="mt-7 font-display text-2xl font-bold text-steel-100">{heading}</h1>
          <p className="mt-1 text-sm text-steel-400">
            {isAdminTab
              ? 'Restricted access. Admin accounts are created by the platform owner.'
              : isRegister
                ? 'Create your member account to get started.'
                : 'Sign in to continue to your dashboard.'}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <Field
                icon={User}
                name="name"
                type="text"
                placeholder="Full name"
                value={form.name}
                onChange={onChange}
                autoComplete="name"
                required
              />
            )}

            <Field
              icon={Mail}
              name="email"
              type="email"
              placeholder="Email address"
              value={form.email}
              onChange={onChange}
              autoComplete="email"
              required
            />

            <Field
              icon={Lock}
              name="password"
              type={showPw ? 'text' : 'password'}
              placeholder="Password"
              value={form.password}
              onChange={onChange}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              right={
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-steel-400 transition hover:text-accent-300"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              }
            />

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-accent-300/30 bg-accent-400/10 px-3.5 py-2.5 text-sm text-accent-200"
              >
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting && <Loader size={18} className="animate-spin" />}
              {submitLabel}
            </button>
          </form>

          {!isAdminTab && (
            <p className="mt-6 text-center text-sm text-steel-400">
              {isRegister ? 'Already have an account?' : 'New to LaunchPad?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-semibold text-accent-300 hover:underline"
              >
                {isRegister ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}