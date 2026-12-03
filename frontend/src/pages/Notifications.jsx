import { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarDays, CheckCheck, CheckSquare, Flag, LoaderCircle, Megaphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime } from '../utils/workspaceDates.js';

const icons = { task: CheckSquare, milestone: Flag, event: CalendarDays, announcement: Megaphone };
const errorMessage = (error) => error.response?.data?.message || error.message || 'Could not load notifications.';
const publishUnreadCount = (count) =>
  window.dispatchEvent(new CustomEvent('launchpad:notifications-updated', { detail: count }));

export default function Notifications() {
  const navigate = useNavigate();
  const { activeProjectId } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await api.get('/workspace/notifications', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(response.data.notifications)) throw new Error('The server returned invalid notifications.');
      setItems(response.data.notifications);
      setUnreadCount(response.data.unreadCount);
      publishUnreadCount(response.data.unreadCount);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (notification) => {
    if (!notification.readAt) {
      setBusy(true); setError('');
      try {
        const response = await api.patch(`/workspace/notifications/${notification._id}/read`);
        setItems((current) => current.map((item) => item._id === notification._id ? response.data.notification : item));
        const nextCount = Math.max(0, unreadCount - 1);
        setUnreadCount(nextCount);
        publishUnreadCount(nextCount);
      } catch (requestError) {
        setError(errorMessage(requestError));
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    if (notification.link) navigate(notification.link);
  };

  const markAllRead = async () => {
    setBusy(true); setError('');
    try {
      await api.patch('/workspace/notifications/read-all');
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => item.readAt ? item : { ...item, readAt: now }));
      setUnreadCount(0);
      publishUnreadCount(0);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">Notifications</h1><p className="mt-2 text-sm leading-6 text-steel-300">Assignments and team updates that need your attention.</p></div>
        <button type="button" className="btn btn-ghost" onClick={markAllRead} disabled={busy || unreadCount === 0}><CheckCheck size={16} aria-hidden="true" />Mark all read <span className="tabular-nums">({unreadCount})</span></button>
      </header>
      {error && <div className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] p-4 text-sm text-rose-100" role="alert"><p>{error}</p><button className="mt-2 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); load(); }}>Retry</button></div>}
      {loading ? <div className="grid min-h-48 place-items-center text-steel-300" role="status"><LoaderCircle size={22} className="animate-spin text-accent-300" />Loading notifications…</div> : !error && items.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center"><Bell size={28} className="mx-auto text-accent-300" aria-hidden="true" /><h2 className="mt-4 font-display text-xl font-semibold text-steel-100">You’re all caught up</h2><p className="mt-2 text-sm text-steel-400">New assignments and team updates will arrive here.</p></div>
      ) : error && items.length === 0 ? null : <section className="metal-card divide-y divide-steel-300/10 px-4 sm:px-6" aria-label="Your notifications">
        {items.map((item) => {
          const Icon = icons[item.type] || Bell;
          return <button key={item._id} type="button" disabled={busy} onClick={() => markRead(item)} className={`flex w-full items-start gap-4 py-4 text-left transition-colors hover:bg-white/[0.025] disabled:cursor-wait ${!item.readAt ? 'text-steel-100' : 'text-steel-400'}`}>
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl border ${item.readAt ? 'border-steel-300/15 bg-steel-300/[0.05] text-steel-400' : 'border-accent-300/25 bg-accent-400/[0.08] text-accent-200'}`}><Icon size={17} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{item.title}</span>{!item.readAt && <span className="size-1.5 rounded-full bg-accent-300" aria-label="Unread" />}</span>
              <span className="mt-1 block text-sm leading-5 text-steel-300">{item.message}</span>
              <time className="mt-1.5 block text-xs text-steel-500" dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
            </span>
            {!item.readAt && <span className="sr-only">Unread</span>}
          </button>;
        })}
      </section>}
    </WorkspaceLayout>
  );
}
