import { useCallback, useEffect, useState } from 'react';
import { Activity as ActivityIcon, Award, CalendarDays, CheckSquare, Flag, Megaphone } from 'lucide-react';
import api from '../api/axios.js';
import LoadingPillars from '../components/LoadingPillars.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime } from '../utils/workspaceDates.js';

const icons = {
  task: CheckSquare,
  milestone: Flag,
  event: CalendarDays,
  announcement: Megaphone,
  certification: Award,
};
const errorMessage = (error) => error.response?.data?.message || error.message || 'Could not load team activity.';

export default function Activity() {
  const { activeProjectId } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await api.get('/workspace/activity', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(response.data.activity)) throw new Error('The server returned an invalid activity feed.');
      setItems(response.data.activity);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => { load(); }, [load]);

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">Team activity</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">A shared trail of the decisions and progress moving LaunchPad forward.</p>
      </header>
      {error && <div className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] p-4 text-sm text-rose-100" role="alert"><p>{error}</p><button className="mt-2 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); load(); }}>Retry</button></div>}
      {loading ? <div className="grid min-h-48 place-items-center"><LoadingPillars size="md" label="Loading activity…" /></div> : error && items.length === 0 ? null : items.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center"><ActivityIcon size={28} className="mx-auto text-accent-300" aria-hidden="true" /><h2 className="mt-4 font-display text-xl font-semibold text-steel-100">The team story starts here</h2><p className="mt-2 text-sm text-steel-400">New tasks, milestones, events, and announcements will appear in this feed.</p></div>
      ) : (
        <section className="metal-card p-5 sm:p-7" aria-label="Recent team activity">
          <ol className="divide-y divide-steel-300/10">
            {items.map((item) => {
              const Icon = icons[item.entityType] || ActivityIcon;
              return <li key={item._id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-steel-300/15 bg-steel-300/[0.06] text-accent-200"><Icon size={17} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm leading-6 text-steel-200"><span className="font-semibold text-steel-100">{item.actorName}</span> {item.action}{item.details ? <> <span className="font-medium text-accent-100">“{item.details}”</span></> : null}</p>
                  <time className="mt-1 block text-xs text-steel-500" dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
                </div>
              </li>;
            })}
          </ol>
        </section>
      )}
    </WorkspaceLayout>
  );
}
