import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, adminOnly = false, projectLeadOnly = false }) {
  const { user, loading, canManageProject, projectsLoading, projectsError, projects, activeProject, refreshProjects } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-accent-300">
        <Loader className="animate-spin" size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  if (projectsLoading) {
    return (
      <div className="grid min-h-screen place-items-center text-accent-300" role="status">
        <Loader className="animate-spin" size={32} />
        <span className="sr-only">Loading your projects…</span>
      </div>
    );
  }

  if (projectsError) {
    return (
      <div className="grid min-h-screen place-items-center px-5 text-center">
        <div className="max-w-md">
          <h1 className="font-display text-2xl font-semibold text-steel-100">Projects couldn’t load</h1>
          <p className="mt-3 text-sm leading-6 text-steel-300">{projectsError}</p>
          <button type="button" className="btn btn-primary mt-5" onClick={() => refreshProjects().catch(() => {})}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!projects.length && location.pathname !== '/projects') {
    return (
      <div className="grid min-h-screen place-items-center px-5 text-center">
        <div className="max-w-md">
          <h1 className="font-display text-2xl font-semibold text-steel-100">
            {user.role === 'admin' ? 'No project is set up yet' : 'No project assigned yet'}
          </h1>
          <p className="mt-3 text-sm leading-6 text-steel-300">
            {user.role === 'admin'
              ? 'Create a project to start organizing your team.'
              : 'Your account is ready. Ask the workspace owner or project lead to add you to a project.'}
          </p>
          {user.role === 'admin' && <Link className="btn btn-primary mt-5" to="/projects">Set up a project</Link>}
          {user.role !== 'admin' && (
            <button
              type="button"
              className="btn btn-ghost mt-5"
              onClick={() => refreshProjects().catch(() => undefined)}
            >
              Check again
            </button>
          )}
        </div>
      </div>
    );
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (projectLeadOnly && !canManageProject) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!activeProject && location.pathname !== '/projects') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}