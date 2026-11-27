import { Link, useLocation } from 'react-router-dom';
import { LogOut, Rocket } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const onLanding = pathname === '/';
  const home = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth';

  return (
    <header className="sticky top-0 z-50 border-b border-steel-300/10 bg-royal-950/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="gold-bg grid h-9 w-9 place-items-center rounded-lg shadow-lg shadow-gold-500/30">
            <Rocket size={19} className="text-royal-950" />
          </span>
          <span className="gold-text font-display text-xl font-bold tracking-wide">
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
              <Link to={home} className="btn btn-ghost">
                Dashboard
              </Link>
              <button onClick={logout} className="btn btn-gold">
                <LogOut size={16} />
                Logout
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