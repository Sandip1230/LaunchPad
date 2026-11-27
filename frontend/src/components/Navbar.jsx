import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, Rocket } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const onLanding = pathname === '/';
  const onWorkspacePage = ['/dashboard', '/admin', '/learning', '/activity'].includes(pathname);
  const home = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth';

  return (
    <header className="sticky top-0 z-50 border-b border-steel-300/10 bg-royal-950/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="gold-bg grid h-9 w-9 place-items-center rounded-lg shadow-lg shadow-gold-500/30">
            <Rocket size={19} className="text-royal-950" />
          </span>
          <span className="gold-text hidden font-display text-xl font-bold tracking-wide sm:inline">
            LaunchPad
          </span>
        </Link>

        {onLanding && (
          <div className="hidden items-center gap-8 text-sm text-steel-300 md:flex">
            <a href="#features" className="transition hover:text-gold-300">
              Features
            </a>
            <a href="#how" className="transition hover:text-gold-300">
              How it works
            </a>
            <a href="#roles" className="transition hover:text-gold-300">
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
              <button
                type="button"
                onClick={logout}
                className="btn btn-gold h-10 w-10 p-0 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
                aria-label="Sign out"
              >
                <LogOut size={16} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Logout</span>
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-gold">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}