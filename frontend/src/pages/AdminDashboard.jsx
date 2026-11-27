import Navbar from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Placeholder: member management and post assignment are built in Phase 3.
export default function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-14">
        <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-gold-300">
          Admin
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold">
          <span className="metal-text">Command Center, </span>
          <span className="gold-text">{user.name}</span>
        </h1>
        <p className="mt-2 text-steel-400">
          Member management and post assignment arrive in Phase 3.
        </p>

        <div className="metal-card mt-8 p-7">
          <p className="text-sm text-steel-300">
            Signed in as <span className="text-gold-300">{user.email}</span>
          </p>
        </div>
      </main>
    </div>
  );
}