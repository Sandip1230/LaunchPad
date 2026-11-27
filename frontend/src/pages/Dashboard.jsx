import Navbar from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Placeholder: the full member dashboard is built in Phase 3.
export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-14">
        <h1 className="font-display text-3xl font-bold">
          <span className="metal-text">Welcome, </span>
          <span className="gold-text">{user.name}</span>
        </h1>
        <p className="mt-2 text-steel-400">Your member dashboard is coming in Phase 3.</p>

        <div className="metal-card mt-8 grid gap-6 p-7 sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-steel-500">Email</p>
            <p className="mt-1 text-steel-100">{user.email}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-steel-500">Post</p>
            <p className="mt-1 text-gold-300">{user.post}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-steel-500">Role</p>
            <p className="mt-1 capitalize text-steel-100">{user.role}</p>
          </div>
        </div>
      </main>
    </div>
  );
}