import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, Megaphone, Pencil, Pin, Send, Trash2, X } from 'lucide-react';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime } from '../utils/workspaceDates.js';

const blank = { title: '', message: '', pinned: false };
const errorMessage = (error) => error.response?.data?.message || error.message || 'Could not complete the request.';

export default function Announcements() {
  const { canManageProject, activeProjectId } = useAuth();
  const isAdmin = canManageProject;
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { confirm, dialog } = useConfirmation();

  const load = useCallback(async () => {
    try {
      const response = await api.get('/workspace/announcements', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(response.data.announcements)) throw new Error('The server returned invalid announcements.');
      setItems(response.data.announcements);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => { load(); }, [load]);

  const publish = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const response = editingId
        ? await api.patch(`/workspace/announcements/${editingId}`, draft)
        : await api.post('/workspace/announcements', draft);
      setItems((current) => editingId
        ? current.map((item) => item._id === editingId ? response.data.announcement : item)
        : [response.data.announcement, ...current]);
      setDraft(blank);
      setNotice(editingId ? 'Announcement updated.' : 'Announcement published. Team members have been notified.');
      setEditingId(null);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (item) => {
    setDraft({ title: item.title, message: item.message, pinned: item.pinned });
    setEditingId(item._id);
    setError('');
    setNotice('');
  };

  const remove = async (item) => {
    if (!(await confirm({
      title: 'Delete this announcement?',
      message: `“${item.title}” will be removed from the project feed.`,
      confirmLabel: 'Delete announcement',
    }))) return;
    setError(''); setNotice('');
    try {
      await api.delete(`/workspace/announcements/${item._id}`);
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      if (editingId === item._id) {
        setEditingId(null);
        setDraft(blank);
      }
      setNotice('Announcement deleted.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">Team announcements</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">{isAdmin ? 'Share one clear message with the whole team.' : 'Important updates from your LaunchPad admin.'}</p>
      </header>
      {(error || notice) && <p className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? 'border-rose-300/25 bg-rose-400/[0.08] text-rose-100' : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100'}`} role={error ? 'alert' : 'status'}>{error || notice}</p>}
      {isAdmin && <section className="metal-card mb-6 p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div><h2 className="font-display text-xl font-semibold text-steel-100">{editingId ? 'Edit update' : 'Write an update'}</h2><p className="mt-1 text-sm text-steel-400">{editingId ? 'Update the message already shared with your team.' : 'Publishing creates an inbox notification for active members.'}</p></div>
          <Megaphone size={20} className="text-accent-300" aria-hidden="true" />
        </div>
        <form onSubmit={publish} className="space-y-3">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-steel-200">Headline</span><input required maxLength={140} className="input-metal" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="What should everyone know?" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-steel-200">Message</span><textarea required rows={4} maxLength={4000} className="input-metal resize-y" value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} placeholder="Add the details the team needs…" /></label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-steel-300"><input type="checkbox" className="accent-[var(--color-accent-400)]" checked={draft.pinned} onChange={(event) => setDraft({ ...draft, pinned: event.target.checked })} />Pin this announcement</label>
            <div className="flex items-center gap-2">
              {editingId && <button type="button" className="btn btn-ghost" onClick={() => { setEditingId(null); setDraft(blank); }}><X size={15} aria-hidden="true" />Cancel</button>}
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}{saving ? 'Saving…' : editingId ? 'Save update' : 'Publish announcement'}</button>
            </div>
          </div>
        </form>
      </section>}

      {loading ? <div className="grid min-h-48 place-items-center text-steel-300" role="status"><LoaderCircle size={22} className="animate-spin text-accent-300" />Loading announcements…</div> : !error && items.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center"><Megaphone size={28} className="mx-auto text-accent-300" aria-hidden="true" /><h2 className="mt-4 font-display text-xl font-semibold text-steel-100">No announcements yet</h2><p className="mt-2 text-sm text-steel-400">{isAdmin ? 'Post the first update above.' : 'Team-wide updates will appear here.'}</p></div>
      ) : error && items.length === 0 ? null : <div className="space-y-3">
        {items.map((item) => <article key={item._id} className={`metal-card p-5 sm:p-6 ${item.pinned ? 'border-accent-300/30' : ''}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {item.pinned && <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-accent-200"><Pin size={13} aria-hidden="true" />Pinned update</p>}
              <h2 className="break-words font-display text-xl font-semibold text-steel-100">{item.title}</h2>
              <p className="mt-1 text-xs text-steel-500">{item.createdBy?.name || 'LaunchPad admin'} · {formatDateTime(item.createdAt)}</p>
            </div>
            {isAdmin && <div className="flex shrink-0">
              <button type="button" onClick={() => startEditing(item)} className="rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-accent-200" aria-label={`Edit ${item.title}`}><Pencil size={15} aria-hidden="true" /></button>
              <button type="button" onClick={() => remove(item)} className="rounded-lg p-2 text-steel-400 hover:bg-rose-400/10 hover:text-rose-200" aria-label={`Delete ${item.title}`}><Trash2 size={16} aria-hidden="true" /></button>
            </div>}
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-steel-200">{item.message}</p>
        </article>)}
      </div>}
      {dialog}
    </WorkspaceLayout>
  );
}
