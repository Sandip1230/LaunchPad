import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { ACTIVE_PROJECT_KEY, TOKEN_KEY } from '../api/axios.js';
import { getUtmAttribution } from '../utils/attribution.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(
    () => localStorage.getItem(ACTIVE_PROJECT_KEY) || ''
  );
  const [projectsLoading, setProjectsLoading] = useState(
    () => Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [projectsError, setProjectsError] = useState('');

  const activeProject = projects.find((project) => project._id === activeProjectId) || null;
  const isWorkspaceOwner = user?.role === 'admin';
  const canManageProject = isWorkspaceOwner || Boolean(activeProject?.isLead);
  const canSendTeamMessages =
    canManageProject || Boolean(activeProject?.canSendTeamMessages);

  const refreshProjects = useCallback(async (preferredProjectId = '') => {
    if (!user) return [];
    setProjectsError('');
    try {
      const { data } = await api.get('/projects');
      if (!Array.isArray(data.projects)) {
        throw new Error('The server returned an invalid project list.');
      }
      setProjects(data.projects);
      const savedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
      const nextProject =
        data.projects.find((project) => project._id === preferredProjectId) ||
        data.projects.find((project) => project._id === savedId) ||
        data.projects[0];
      if (nextProject) {
        localStorage.setItem(ACTIVE_PROJECT_KEY, nextProject._id);
        setActiveProjectId(nextProject._id);
      } else {
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
        setActiveProjectId('');
      }
      return data.projects;
    } catch (error) {
      setProjectsError(error.response?.data?.message || error.message || 'Could not load projects.');
      throw error;
    } finally {
      setProjectsLoading(false);
    }
  }, [user]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ACTIVE_PROJECT_KEY);
    setUser(null);
    setProjects([]);
    setActiveProjectId('');
    setProjectsError('');
    setProjectsLoading(false);
  }, []);

  // Restore the session on first load
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) {
      refreshProjects().catch((error) => {
        console.error('Could not load projects:', error);
      });
    } else {
      setProjects([]);
      setActiveProjectId('');
    }
  }, [user, refreshProjects]);

  // Respond to the axios interceptor logging us out
  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  const persist = ({ token, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
    setProjectsLoading(true);
    setProjectsError('');
    return nextUser;
  };

  const selectProject = (projectId) => {
    const project = projects.find((item) => item._id === projectId);
    if (!project) throw new Error('Choose a project you belong to.');
    localStorage.setItem(ACTIVE_PROJECT_KEY, project._id);
    setActiveProjectId(project._id);
  };

  const updateUser = (changes) => {
    setUser((currentUser) => currentUser ? { ...currentUser, ...changes } : currentUser);
  };

  const login = async (email, password, asAdmin = false) => {
    const endpoint = asAdmin ? '/auth/admin/login' : '/auth/login';
    const { data } = await api.post(endpoint, { email, password });
    return persist(data);
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      attribution: getUtmAttribution(),
    });
    return persist(data);
  };

  const googleLogin = async (credential) => {
    const { data } = await api.post('/auth/google', {
      credential,
      attribution: getUtmAttribution(),
    });
    return persist(data);
  };

  const value = {
    user,
    loading,
    isAdmin: user?.role === 'admin',
    isWorkspaceOwner,
    canManageProject,
    canSendTeamMessages,
    projects,
    projectsLoading,
    projectsError,
    activeProject,
    activeProjectId,
    selectProject,
    refreshProjects,
    updateUser,
    login,
    register,
    googleLogin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}