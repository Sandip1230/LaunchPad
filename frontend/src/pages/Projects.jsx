import { useState } from 'react';
import { FolderKanban, LoaderCircle, Plus, Save, UsersRound } from 'lucide-react';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'Could not complete the project update.';

export default function Projects() {
  const { projects, refreshProjects, activeProjectId, isWorkspaceOwner } = useAuth();
  const [form, setForm] = useState({ name: '', description: '', leadEmail: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [leadEmails, setLeadEmails] = useState({});
  const [leadBusy, setLeadBusy] = useState('');
  const [projectNames, setProjectNames] = useState({});
  const [renameBusy, setRenameBusy] = useState('');
  const { confirm, dialog } = useConfirmation();

  const createProject = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/projects', form);
      if (!data.project?._id) throw new Error('The server did not return the new project.');
      await refreshProjects(data.project._id);
      setForm({ name: '', description: '', leadEmail: '' });
      setNotice(`${data.project.name} is ready. Its lead can now manage the team.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const changeLead = async (projectId) => {
    const confirmed = await confirm({
      title: 'Transfer project lead access?',
      message: 'The current lead will become a project member, and the selected member will be able to manage this project.',
      confirmLabel: 'Transfer lead',
    });
    if (!confirmed) return;
    setLeadBusy(projectId);
    setError('');
    setNotice('');
    try {
      await api.patch(`/projects/${projectId}/lead`, { email: leadEmails[projectId] });
      await refreshProjects();
      setLeadEmails((current) => ({ ...current, [projectId]: '' }));
      setNotice('Project lead updated.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLeadBusy('');
    }
  };

  const renameProject = async (event, project) => {
    event.preventDefault();
    const name = (projectNames[project._id] ?? project.name).trim();
    if (!name || name.length > 120) {
      setError('Project name must be between 1 and 120 characters.');
      return;
    }
    if (name === project.name) return;

    setRenameBusy(project._id);
    setError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/projects/${project._id}`, { name });
      if (data.project?._id !== project._id || data.project.name !== name) {
        throw new Error('The server did not confirm the project name change.');
      }
      await refreshProjects(activeProjectId);
      setProjectNames((current) => ({ ...current, [project._id]: name }));
      setNotice(`Project renamed to ${name}.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setRenameBusy('');
    }
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">
          {isWorkspaceOwner ? 'Projects' : 'Project settings'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300">
          {isWorkspaceOwner
            ? 'Create team spaces, rename projects, and assign their leads.'
            : 'Update the name of a project you lead.'}
        </p>
      </header>

      {error && <p className="mb-4 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100" role="alert">{error}</p>}
      {notice && <p className="mb-4 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100" role="status">{notice}</p>}

      {isWorkspaceOwner && <form onSubmit={createProject} className="metal-card mb-6 space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold text-steel-100">Create a project</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1.5 block text-sm font-medium text-steel-200">Project name</span>
            <input required maxLength={120} className="input-metal" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-medium text-steel-200">Lead email</span>
            <input required type="email" className="input-metal" value={form.leadEmail} onChange={(event) => setForm({ ...form, leadEmail: event.target.value })} placeholder="Must already have a LaunchPad account" />
          </label>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-steel-200">Description</span>
          <textarea maxLength={1000} rows={3} className="input-metal resize-y" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
          {busy ? 'Creating…' : 'Create project'}
        </button>
      </form>}

      <section aria-label="Your projects" className="space-y-3">
        {projects.map((project) => (
          <article key={project._id} className="metal-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/20 bg-accent-400/[0.08] text-accent-200">
                <FolderKanban size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold text-steel-100">{project.name}</h2>
                <p className="text-sm text-steel-400">Lead: {project.lead?.name || project.lead?.email || 'Not set'}</p>
                {(project.isLead || project.isOwner) && (
                  <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => renameProject(event, project)}>
                    <label className="sr-only" htmlFor={`project-name-${project._id}`}>Rename {project.name}</label>
                    <input
                      id={`project-name-${project._id}`}
                      required
                      maxLength={120}
                      className="input-metal min-h-10 w-64 max-w-full py-2 text-sm"
                      value={projectNames[project._id] ?? project.name}
                      onChange={(event) => setProjectNames((current) => ({ ...current, [project._id]: event.target.value }))}
                    />
                    <button type="submit" className="btn btn-ghost py-2 text-xs" disabled={renameBusy === project._id}>
                      {renameBusy === project._id ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
                      {renameBusy === project._id ? 'Saving…' : 'Save name'}
                    </button>
                  </form>
                )}
                {isWorkspaceOwner && (
                  <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); changeLead(project._id); }}>
                    <label className="sr-only" htmlFor={`lead-${project._id}`}>New lead email for {project.name}</label>
                    <input id={`lead-${project._id}`} required type="email" className="input-metal min-h-10 w-64 max-w-full py-2 text-sm" placeholder="New lead’s registered email" value={leadEmails[project._id] || ''} onChange={(event) => setLeadEmails((current) => ({ ...current, [project._id]: event.target.value }))} />
                    <button type="submit" className="btn btn-ghost py-2 text-xs" disabled={leadBusy === project._id}>
                      {leadBusy === project._id ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : null}
                      Change lead
                    </button>
                  </form>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-sm text-steel-300">
              <UsersRound size={16} aria-hidden="true" /> {project.memberCount} members
            </span>
          </article>
        ))}
      </section>
      {dialog}
    </WorkspaceLayout>
  );
}
