import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Navbar() {
  const { user, logout, projects, activeProjectId, selectProject } = useAuth();
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationCountError, setNotificationCountError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const onLanding = pathname === '/';
  const onWorkspacePage = [
    '/dashboard',
    '/admin',
    '/projects',
    '/certifications',
    '/contact-lead',
    '/activity',
    '/tasks',
    '/milestones',
    '/calendar',
    '/announcements',
    '/notifications',
  ].includes(pathname);
  const home = user ? (user.role === 'admin' || user.isProjectLead ? '/admin' : '/dashboard') : '/auth';

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    const loadUnreadCount = () => {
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
    };
    loadUnreadCount();
    const interval = window.setInterval(loadUnreadCount, 30_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [user, activeProjectId]);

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
      <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link
          to="/"
          aria-label="LaunchPad home"
          className="flex items-center gap-2.5"
          onClick={() => setMobileMenuOpen(false)}
        >
          <img src="/favicon.svg" alt="" className="size-9 shrink-0" />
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
          {user && projects.length > 0 && onWorkspacePage && (
            <label>
              <span className="sr-only">Active project</span>
              <select
                value={activeProjectId}
                onChange={(event) => selectProject(event.target.value)}
                className="input-metal h-10 w-24 min-w-0 px-2 py-1 text-xs sm:w-48"
              >
                {projects.map((project) => (
                  <option key={project._id} value={project._id}>{project.name}</option>
                ))}
              </select>
            </label>
          )}
          <ThemeToggle />
          {onLanding && (
            <button
              type="button"
              className="btn btn-ghost h-10 w-10 p-0 md:hidden"
              aria-label={mobileMenuOpen ? 'Close site navigation' : 'Open site navigation'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-site-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          )}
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
            <Link to="/auth" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
              Sign in
            </Link>
          )}
        </div>
        {onLanding && mobileMenuOpen && (
          <div
            id="mobile-site-navigation"
            className="absolute inset-x-0 top-full z-50 grid gap-1 border-b border-steel-600/60 bg-graphite-950 px-5 py-3 shadow-xl md:hidden"
          >
            {[
              ['Features', '#features'],
              ['How it works', '#how'],
              ['Roles', '#roles'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-steel-200 hover:bg-graphite-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300"
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}