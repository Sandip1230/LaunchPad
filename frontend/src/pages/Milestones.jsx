import { useCallback, useEffect, useState } from 'react';
import { Check, Flag, LoaderCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, localDateInputToIso, toDateInputValue } from '../utils/workspaceDates.js';

const states = [
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];
const blank = { title: '', description: '', project: '', dueDate: '', status: 'planned' };
const errorMessage = (error) => error.response?.data?.message || error.message || 'Could not complete the request.';

export default function Milestones() {
  const { canManageProject, activeProjectId } = useAuth();
  const isAdmin = canManageProject;
  const [milestones, setMilestones] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { confirm, dialog } = useConfirmation();

  const load = useCallback(async () => {
    try {
      const response = await api.get('/workspace/milestones', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(response.data.milestones)) throw new Error('The server returned an invalid milestone list.');
      setMilestones(response.data.milestones);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => { load(); }, [load]);

  const reset = () => { setDraft(blank); setEditingId(null); };
  const edit = (milestone) => {
    setDraft({
      title: milestone.title,
      description: milestone.description || '',
      project: milestone.project || '',
      dueDate: toDateInputValue(milestone.dueDate),
      status: milestone.status,
    });
    setEditingId(milestone._id);
    setError('');
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    try {
      const payload = { ...draft, dueDate: localDateInputToIso(draft.dueDate) };
      const response = editingId
        ? await api.patch(`/workspace/milestones/${editingId}`, payload)
        : await api.post('/workspace/milestones', payload);
      setMilestones((current) => editingId
        ? current.map((item) => item._id === editingId ? response.data.milestone : item)
        : [...current, response.data.milestone].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)));
      setNotice(editingId ? 'Milestone updated.' : 'Milestone added.');
      reset();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (milestone, status) => {
    setError(''); setNotice('');
    try {
      const response = await api.patch(`/workspace/milestones/${milestone._id}`, { status });
      setMilestones((current) => current.map((item) => item._id === milestone._id ? response.data.milestone : item));
      setNotice('Milestone progress updated.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const remove = async (milestone) => {
    if (!(await confirm({
      title: 'Remove this milestone?',
      message: `“${milestone.title}” will be removed from this project roadmap.`,
      confirmLabel: 'Remove milestone',
    }))) return;
    setError(''); setNotice('');
    try {
      await api.delete(`/workspace/milestones/${milestone._id}`);
      setMilestones((current) => current.filter((item) => item._id !== milestone._id));
      if (editingId === milestone._id) reset();
      setNotice('Milestone removed.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const completed = milestones.filter((item) => item.status === 'completed').length;

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">Project milestones</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">
          Keep the important checkpoints visible from kickoff through the final demo.
        </p>
      </header>
      {(error || notice) && <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? 'border-rose-300/25 bg-rose-400/[0.08] text-rose-100' : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100'}`} role={error ? 'alert' : 'status'}><span>{error || notice}</span>{error && <button className="ml-3 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); load(); }}>Retry</button>}</div>}

      {isAdmin && (
        <section className="metal-card mb-6 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-steel-100">{editingId ? 'Edit milestone' : 'Add a milestone'}</h2>
              <p className="mt-1 text-sm text-steel-400">Give the team a shared target to work toward.</p>
            </div>
            {editingId ? <button type="button" className="btn btn-ghost px-3" onClick={reset}><X size={16} aria-hidden="true" /> Cancel</button> : <Plus size={20} className="text-accent-300" aria-hidden="true" />}
          </div>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Milestone</span>
              <input required maxLength={120} className="input-metal" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Feature freeze" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Target date</span>
              <input type="date" required className="input-metal" value={draft.dueDate} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Project</span>
              <input maxLength={120} className="input-metal" value={draft.project} onChange={(event) => setDraft({ ...draft, project: event.target.value })} placeholder="Optional" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Progress</span>
              <select className="input-metal" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{states.map((state) => <option key={state.value} value={state.value}>{state.label}</option>)}</select>
            </label>
            <label className="sm:col-span-2 xl:col-span-4">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">What needs to be true?</span>
              <textarea rows={2} maxLength={2000} className="input-metal resize-y" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Describe the outcome or deliverable" />
            </label>
            <div className="flex items-end">
              <button className="btn btn-primary w-full" type="submit" disabled={saving}>{saving ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add milestone'}</button>
            </div>
          </form>
        </section>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-y border-steel-300/15 py-3 text-sm">
        <p className="text-steel-300"><span className="font-semibold tabular-nums text-steel-100">{completed}</span> of {milestones.length} milestones complete</p>
        <p className="text-steel-400">{isAdmin ? 'You manage the team roadmap' : 'Shared team roadmap'}</p>
      </div>

      {loading ? <div className="grid min-h-48 place-items-center text-steel-300" role="status"><LoaderCircle size={22} className="animate-spin text-accent-300" />Loading milestones…</div> : milestones.length === 0 && error ? null : milestones.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center">
          <Flag size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">No milestones yet</h2>
          <p className="mt-2 text-sm text-steel-400">{isAdmin ? 'Add the first checkpoint above to give the project a clear path.' : 'Your team roadmap will appear here once an admin adds checkpoints.'}</p>
        </div>
      ) : (
        <ol className="space-y-3">
          {milestones.map((milestone, index) => {
            const overdue = milestone.status !== 'completed' && new Date(milestone.dueDate) < new Date(new Date().toDateString());
            return <li key={milestone._id} className="metal-card grid gap-4 p-5 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:items-center">
              <span className={`grid size-12 place-items-center rounded-xl border text-sm font-semibold tabular-nums ${milestone.status === 'completed' ? 'border-emerald-300/30 bg-emerald-400/[0.08] text-emerald-200' : overdue ? 'border-rose-300/30 bg-rose-400/[0.08] text-rose-200' : 'border-accent-300/25 bg-accent-400/[0.07] text-accent-200'}`}>{String(index + 1).padStart(2, '0')}</span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words font-semibold text-steel-100">{milestone.title}</h2>
                  {milestone.project && <span className="rounded-full border border-steel-300/15 px-2 py-0.5 text-[0.68rem] text-steel-400">{milestone.project}</span>}
                </div>
                {milestone.description && <p className="mt-1 text-sm leading-5 text-steel-300">{milestone.description}</p>}
                <p className={`mt-2 text-xs ${overdue ? 'text-rose-200' : 'text-steel-400'}`}>{overdue ? 'Past target' : 'Target'} · {formatDate(milestone.dueDate)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {isAdmin ? <>
                  <label className="sr-only" htmlFor={`milestone-status-${milestone._id}`}>Progress for {milestone.title}</label>
                  <select id={`milestone-status-${milestone._id}`} className="input-metal w-auto py-2 text-xs" value={milestone.status} onChange={(event) => updateStatus(milestone, event.target.value)}>{states.map((state) => <option key={state.value} value={state.value}>{state.label}</option>)}</select>
                  <button type="button" className="rounded-lg p-2 text-steel-400 hover:text-accent-200" aria-label={`Edit ${milestone.title}`} onClick={() => edit(milestone)}><Pencil size={15} aria-hidden="true" /></button>
                  <button type="button" className="rounded-lg p-2 text-steel-400 hover:text-rose-200" aria-label={`Remove ${milestone.title}`} onClick={() => remove(milestone)}><Trash2 size={15} aria-hidden="true" /></button>
                </> : <span className="rounded-full border border-steel-300/15 px-3 py-1.5 text-xs font-medium text-steel-200">{states.find((state) => state.value === milestone.status)?.label}</span>}
              </div>
            </li>;
          })}
        </ol>
      )}
      {dialog}
    </WorkspaceLayout>
  );
}
