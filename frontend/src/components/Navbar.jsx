import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Rocket } from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationCountError, setNotificationCountError] = useState(false);

  const onLanding = pathname === '/';
  const onWorkspacePage = [
    '/dashboard',
    '/admin',
    '/learning',
    '/activity',
    '/tasks',
    '/milestones',
    '/calendar',
    '/announcements',
    '/notifications',
  ].includes(pathname);
  const home = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth';

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    api
      .get('/workspace/notifications', { params: { unread: 'true' } })
      .then(({ data }) => {
        if (!Number.isInteger(data.unreadCount)) {
          throw new Error('The server returned an invalid unread notification count.');
        }
        if (active) {
          setUnreadCount(data.unreadCount);
          setNotificationCountError(false);
        }
      })
      .catch(() => {
        if (active) setNotificationCountError(true);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const handleNotificationUpdate = (event) => {
      if (!Number.isInteger(event.detail) || event.detail < 0) return;
      setUnreadCount(event.detail);
      setNotificationCountError(false);
    };

    window.addEventListener('launchpad:notifications-updated', handleNotificationUpdate);
    return () => {
      window.removeEventListener('launchpad:notifications-updated', handleNotificationUpdate);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-steel-300/10 bg-graphite-950/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="accent-bg grid h-9 w-9 place-items-center rounded-lg shadow-lg shadow-accent-500/30">
            <Rocket size={19} className="text-white" />
          </span>
          <span className="accent-text hidden font-display text-xl font-bold tracking-wide sm:inline">
            LaunchPad
          </span>
        </Link>

        {onLanding && (
          <div className="hidden items-center gap-8 text-sm text-steel-300 md:flex">
            <a href="#features" className="transition hover:text-accent-300">
              Features
            </a>
            <a href="#how" className="transition hover:text-accent-300">
              How it works
            </a>
            <a href="#roles" className="transition hover:text-accent-300">
              Roles
            </a>
          </div>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {!onWorkspacePage && (
                <Link
                  to={home}
                  className="btn btn-ghost h-10 w-10 p-0 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
                  aria-label="Open dashboard"
                >
                  <LayoutDashboard size={16} aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Dashboard</span>
                </Link>
              )}
              {onWorkspacePage && (
                <span className="hidden max-w-40 truncate text-sm text-steel-300 sm:inline">
                  {user.name}
                </span>
              )}
              <Link
                to="/notifications"
                className="btn btn-ghost relative h-10 w-10 p-0"
                aria-label={
                  notificationCountError
                    ? 'Notifications, unread count unavailable'
                    : `Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`
                }
                title={
                  notificationCountError
                    ? 'Unread notification count unavailable'
                    : `${unreadCount} unread notifications`
                }
              >
                <Bell size={17} aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-graphite-950 bg-accent-400 px-1 text-[0.62rem] font-bold leading-none text-white"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
                {notificationCountError && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-graphite-950 bg-accent-300"
                  />
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="btn btn-primary h-10 w-10 p-0 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
                aria-label="Sign out"
              >
                <LogOut size={16} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Logout</span>
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}