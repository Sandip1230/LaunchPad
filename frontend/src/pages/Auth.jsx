import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import LoadingPillars from '../components/LoadingPillars.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

export default function Auth() {
  const { user, loading, googleLogin } = useAuth();
  const reduceMotion = useReducedMotion();
  const location = useLocation();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const googleButtonContainer = useRef(null);
  const [googleButtonWidth, setGoogleButtonWidth] = useState(350);

  useEffect(() => {
    const container = googleButtonContainer.current;
    if (!container) return undefined;

    const updateWidth = () => {
      const nextWidth = Math.min(350, Math.floor(container.getBoundingClientRect().width));
      setGoogleButtonWidth((currentWidth) => (currentWidth === nextWidth ? currentWidth : nextWidth));
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth);
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  if (!loading && user) {
    const destination =
      user.role === 'admin' ? '/admin' : location.state?.from?.pathname || '/dashboard';
    return <Navigate to={destination} replace />;
  }

  const onGoogleSuccess = async ({ credential }) => {
    if (!credential) {
      setError('Google did not return a sign-in credential. Please try again.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await googleLogin(credential);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogleError = () => {
    setError('Google sign-in was cancelled or could not be completed.');
  };

  return (
    <div className="grid min-h-screen place-items-start px-5 pt-10 pb-72 sm:place-items-center sm:py-10">
      <motion.div
        initial={
          reduceMotion
            ? false
            : {
                transform: 'translateY(22px) scale(0.96)',
                clipPath: 'inset(0% 0% 100% 0% round 16px)',
              }
        }
        animate={{
          transform: 'translateY(0px) scale(1)',
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
        }}
        transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-md"
      >
        <Link
          to="/"
          aria-label="LaunchPad home"
          className="mb-6 flex items-center justify-center gap-2.5"
        >
          <img src="/favicon.svg" alt="" className="size-10 shrink-0" />
          <span className="accent-text font-display text-2xl font-bold tracking-wide">
            LaunchPad
          </span>
        </Link>

        <section className="metal-card p-5 sm:p-8" aria-labelledby="auth-heading">
          <h1 id="auth-heading" className="font-display text-2xl font-bold text-steel-100">
            Sign in with Google
          </h1>
          <p className="mt-2 text-sm leading-6 text-steel-300">
            Use your Google account to join your team workspace. New accounts are created when you
            continue.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3.5 py-2.5 text-sm text-rose-100"
            >
              {error}
            </div>
          )}

          {googleClientId ? (
            <div
              ref={googleButtonContainer}
              className="mx-auto mt-6 flex min-h-11 w-full max-w-[350px] min-w-0 justify-center"
            >
              <GoogleLogin
                onSuccess={onGoogleSuccess}
                onError={onGoogleError}
                text="continue_with"
                theme="filled_black"
                shape="rectangular"
                size="large"
                width={String(googleButtonWidth)}
              />
            </div>
          ) : (
            <div className="mt-6">
              <button type="button" disabled className="btn btn-ghost w-full">
                Continue with Google
              </button>
              <p className="mt-2 text-center text-xs text-steel-400">
                Google sign-in needs VITE_GOOGLE_CLIENT_ID in frontend/.env.
              </p>
            </div>
          )}

          {submitting && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-steel-300" role="status">
              <LoadingPillars size="sm" inline />
              Verifying your Google account…
            </p>
          )}

          <p className="mt-6 border-t border-steel-300/15 pt-5 text-xs leading-5 text-steel-400">
            Your project lead assigns your role after you join. The configured workspace owner
            receives administrator access automatically.
          </p>
        </section>

        <p className="mt-5 text-center text-sm text-steel-400">
          <Link to="/" className="font-medium text-accent-300 underline-offset-4 hover:underline">
            Back to LaunchPad
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
