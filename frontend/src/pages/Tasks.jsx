import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardList,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, localDateInputToIso, toDateInputValue } from '../utils/workspaceDates.js';

const statuses = [
  { value: 'todo', label: 'To do' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

const emptyDraft = {
  title: '',
  description: '',
  project: '',
  assignedTo: '',
  dueDate: '',
};

const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'The request could not be completed.';

export default function Tasks() {
  const { canManageProject, activeProjectId } = useAuth();
  const isAdmin = canManageProject;
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const { confirm, dialog } = useConfirmation();

  const loadTasks = useCallback(async () => {
    try {
      const [taskResponse, userResponse] = await Promise.all([
        api.get('/workspace/tasks', { headers: { 'X-Project-Id': activeProjectId } }),
        isAdmin
          ? api.get('/users', { headers: { 'X-Project-Id': activeProjectId } })
          : Promise.resolve(null),
      ]);
      if (!Array.isArray(taskResponse.data.tasks)) {
        throw new Error('The server returned an invalid task list.');
      }
      setTasks(taskResponse.data.tasks);
      setMembers(
        userResponse?.data.users?.filter((member) => member.role === 'member' && member.isActive) || []
      );
      setLoadError('');
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, activeProjectId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((task) => task.status === 'todo').length,
      'in-progress': tasks.filter((task) => task.status === 'in-progress').length,
      done: tasks.filter((task) => task.status === 'done').length,
    }),
    [tasks]
  );

  const visibleTasks = useMemo(() => {
    const term = query.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus = filter === 'all' || task.status === filter;
      const matchesQuery =
        !term ||
        [task.title, task.description, task.project, task.assignedTo?.name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
      return matchesStatus && matchesQuery;
    });
  }, [tasks, filter, query]);

  const resetDraft = () => {
    setDraft(emptyDraft);
    setEditingId(null);
  };

  const startEditing = (task) => {
    setDraft({
      title: task.title,
      description: task.description || '',
      project: task.project || '',
      assignedTo: task.assignedTo?._id || '',
      dueDate: toDateInputValue(task.dueDate),
    });
    setEditingId(task._id);
    setActionError('');
  };

  const saveTask = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError('');
    setNotice('');
    const payload = {
      ...draft,
      assignedTo: draft.assignedTo || null,
      dueDate: localDateInputToIso(draft.dueDate),
    };

    try {
      const response = editingId
        ? await api.patch(`/workspace/tasks/${editingId}`, payload)
        : await api.post('/workspace/tasks', payload);
      if (!response.data.task) throw new Error('The server did not return the saved task.');
      setTasks((current) =>
        editingId
          ? current.map((task) => (task._id === editingId ? response.data.task : task))
          : [response.data.task, ...current]
      );
      setNotice(editingId ? 'Task details updated.' : 'Task created and assigned.');
      resetDraft();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (task, status) => {
    setBusyId(task._id);
    setActionError('');
    setNotice('');
    try {
      const response = await api.patch(`/workspace/tasks/${task._id}`, { status });
      setTasks((current) =>
        current.map((item) => (item._id === task._id ? response.data.task : item))
      );
      setNotice('Task status updated.');
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const removeTask = async (task) => {
    if (!(await confirm({
      title: 'Delete this task?',
      message: `“${task.title}” will be permanently removed from this project.`,
      confirmLabel: 'Delete task',
    }))) return;
    setBusyId(task._id);
    setActionError('');
    setNotice('');
    try {
      await api.delete(`/workspace/tasks/${task._id}`);
      setTasks((current) => current.filter((item) => item._id !== task._id));
      if (editingId === task._id) resetDraft();
      setNotice('Task deleted.');
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
          Task board
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">
          {isAdmin
            ? 'Turn team priorities into clear owners, dates, and next steps.'
            : 'Your assigned work, with status and deadlines kept in view.'}
        </p>
      </header>

      {actionError && <p className="mb-4 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100" role="alert">{actionError}</p>}
      {notice && <p className="mb-4 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100" role="status">{notice}</p>}

      {isAdmin && (
        <section className="metal-card mb-6 p-5 sm:p-6" aria-labelledby="task-form-title">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 id="task-form-title" className="font-display text-xl font-semibold text-steel-100">
                {editingId ? 'Edit task' : 'Create a task'}
              </h2>
              <p className="mt-1 text-sm text-steel-400">Assign an owner and set a clear target date.</p>
            </div>
            {editingId ? (
              <button type="button" className="btn btn-ghost px-3" onClick={resetDraft} aria-label="Cancel editing">
                <X size={16} aria-hidden="true" /> Cancel
              </button>
            ) : (
              <Plus className="text-accent-300" size={20} aria-hidden="true" />
            )}
          </div>
          <form onSubmit={saveTask} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <label className="sm:col-span-2 xl:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Task name</span>
              <input required maxLength={120} className="input-metal" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Prepare the demo flow" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Owner</span>
              <select className="input-metal" value={draft.assignedTo} onChange={(event) => setDraft({ ...draft, assignedTo: event.target.value })}>
                <option value="">Unassigned</option>
                {members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Due date</span>
              <input type="date" className="input-metal" value={draft.dueDate} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Project</span>
              <input maxLength={120} className="input-metal" value={draft.project} onChange={(event) => setDraft({ ...draft, project: event.target.value })} placeholder="Optional" />
            </label>
            <label className="sm:col-span-2 xl:col-span-4">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Details</span>
              <textarea rows={2} maxLength={2000} className="input-metal resize-y" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Add context or a definition of done" />
            </label>
            <div className="flex items-end">
              <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                {saving ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create task'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section aria-label="Task filters" className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter tasks by status">
          {[['all', 'All'], ...statuses.map(({ value, label }) => [value, label])].map(([value, label]) => (
            <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`touch-target rounded-full border px-3.5 py-2 text-sm transition-colors ${filter === value ? 'border-accent-300/40 bg-accent-400/10 font-semibold text-accent-100' : 'border-steel-300/15 text-steel-300 hover:bg-steel-300/[0.06]'}`}>
              {label}<span className="ml-2 tabular-nums text-steel-400">{counts[value]}</span>
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search tasks</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-steel-400" aria-hidden="true" />
          <input type="search" className="input-metal py-2 pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" />
        </label>
      </section>

      {loading ? (
        <div role="status" className="grid min-h-48 place-items-center text-steel-300"><LoaderCircle size={22} className="animate-spin text-accent-300" />Loading tasks…</div>
      ) : loadError ? (
        <div className="rounded-xl border border-rose-300/25 bg-rose-400/[0.08] p-5 text-rose-100" role="alert">
          <p>{loadError}</p><button className="mt-2 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); loadTasks(); }}>Retry</button>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center">
          <ClipboardList size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">{tasks.length ? 'No matching tasks' : isAdmin ? 'Your board is clear' : 'No tasks assigned yet'}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-steel-400">{tasks.length ? 'Try another filter or search term.' : isAdmin ? 'Create a task above to get the team moving.' : 'Your admin will assign work here when it is ready.'}</p>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {statuses.filter(({ value }) => filter === 'all' || value === filter).map(({ value, label }) => {
            const columnTasks = visibleTasks.filter((task) => task.status === value);
            return (
              <section key={value} aria-labelledby={`tasks-${value}`} className="min-w-0">
                <div className="mb-3 flex items-center justify-between border-b border-steel-300/15 pb-3">
                  <h2 id={`tasks-${value}`} className="font-semibold text-steel-100">{label}</h2>
                  <span className="rounded-full bg-steel-300/[0.08] px-2.5 py-1 text-xs tabular-nums text-steel-300">{columnTasks.length}</span>
                </div>
                <div className="space-y-3">
                  {columnTasks.map((task) => (
                    <article key={task._id} className="metal-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words font-semibold text-steel-100">{task.title}</h3>
                          {task.project && <p className="mt-1 text-xs font-medium uppercase tracking-wide text-accent-200">{task.project}</p>}
                        </div>
                        {isAdmin && <div className="flex shrink-0 gap-1">
                          <button type="button" onClick={() => startEditing(task)} className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-accent-200" aria-label={`Edit ${task.title}`}><Pencil size={15} aria-hidden="true" /></button>
                          <button type="button" onClick={() => removeTask(task)} disabled={busyId === task._id} className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-rose-400/10 hover:text-rose-200 disabled:opacity-50" aria-label={`Delete ${task.title}`}><Trash2 size={15} aria-hidden="true" /></button>
                        </div>}
                      </div>
                      {task.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-5 text-steel-300">{task.description}</p>}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-steel-300/10 pt-3">
                        <div className="text-xs text-steel-400">
                          <p>{task.assignedTo?.name || 'Unassigned'}{task.assignedTo?.post && task.assignedTo.post !== 'Unassigned' ? ` · ${task.assignedTo.post}` : ''}</p>
                          <p className="mt-1">{task.dueDate ? `Due ${formatDate(task.dueDate, { month: 'short', day: 'numeric' })}` : 'No due date'}</p>
                        </div>
                        <label className="sr-only" htmlFor={`task-status-${task._id}`}>Status for {task.title}</label>
                        <select id={`task-status-${task._id}`} className="input-metal w-auto min-w-32 py-1.5 text-xs" value={task.status} disabled={busyId === task._id} onChange={(event) => changeStatus(task, event.target.value)}>
                          {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                        </select>
                      </div>
                    </article>
                  ))}
                  {columnTasks.length === 0 && <p className="rounded-xl border border-dashed border-steel-300/15 px-4 py-7 text-center text-sm text-steel-500">Nothing here yet</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {dialog}
    </WorkspaceLayout>
  );
}
