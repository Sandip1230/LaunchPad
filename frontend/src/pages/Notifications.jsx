import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  CheckSquare,
  Flag,
  Mail,
  Megaphone,
  MessageSquarePlus,
  MessageSquareText,
  Send,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import LoadingPillars from '../components/LoadingPillars.jsx';
import { PanelReveal } from '../components/PageTransition.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime } from '../utils/workspaceDates.js';

const icons = {
  task: CheckSquare,
  milestone: Flag,
  event: CalendarDays,
  announcement: Megaphone,
  team_message: MessageSquareText,
  lead_message: Mail,
  member_joined: UserPlus,
  member_left: UserMinus,
};
const errorMessage = (error) => error.response?.data?.message || error.message || 'Could not load notifications.';
const publishUnreadCount = (count) =>
  window.dispatchEvent(new CustomEvent('launchpad:notifications-updated', { detail: count }));

export default function Notifications() {
  const navigate = useNavigate();
  const { activeProjectId, activeProject, canSendTeamMessages } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [messageDraft, setMessageDraft] = useState({ title: '', message: '' });
  const [messageNotice, setMessageNotice] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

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

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 15_000);
    return () => window.clearInterval(interval);
  }, [load]);

  const sendTeamMessage = async (event) => {
    event.preventDefault();
    setSendingMessage(true);
    setError('');
    setMessageNotice('');
    try {
      const { data } = await api.post('/workspace/messages', messageDraft, {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Number.isInteger(data.recipientCount) || data.recipientCount < 0) {
        throw new Error('The server did not confirm who received the message.');
      }
      setMessageNotice(
        data.recipientCount
          ? `Message sent to ${data.recipientCount} active project member${data.recipientCount === 1 ? '' : 's'}.`
          : 'There are no other active members in this project yet.'
      );
      setMessageDraft({ title: '', message: '' });
      setComposerOpen(false);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSendingMessage(false);
    }
  };

  const markRead = async (notification) => {
    if (!notification.readAt) {
      setBusy(true);
      setError('');
      try {
        const response = await api.patch(`/workspace/notifications/${notification._id}/read`);
        setItems((current) =>
          current.map((item) => (item._id === notification._id ? response.data.notification : item))
        );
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
    if (notification.link && notification.link !== '/notifications') navigate(notification.link);
  };

  const markAllRead = async () => {
    setBusy(true);
    setError('');
    try {
      await api.patch('/workspace/notifications/read-all');
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => (item.readAt ? item : { ...item, readAt: now })));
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
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm leading-6 text-steel-300">
            Incoming project updates and messages that need your attention.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {canSendTeamMessages && (
            <button
              type="button"
              className="btn btn-primary"
              aria-expanded={composerOpen}
              aria-controls="team-message-composer"
              onClick={() => {
                setComposerOpen((open) => !open);
                setError('');
              }}
            >
              {composerOpen ? (
                <>
                  <X size={16} aria-hidden="true" />
                  Close composer
                </>
              ) : (
                <>
                  <MessageSquarePlus size={16} aria-hidden="true" />
                  Message team
                </>
              )}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={markAllRead}
            disabled={busy || unreadCount === 0}
          >
            <CheckCheck size={16} aria-hidden="true" />
            Mark all read <span className="tabular-nums">({unreadCount})</span>
          </button>
        </div>
      </header>

      {error && (
        <div
          className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] p-4 text-sm text-rose-100"
          role="alert"
        >
          <p>{error}</p>
          <button
            type="button"
            className="mt-2 font-semibold underline underline-offset-4"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            Retry
          </button>
        </div>
      )}

      {messageNotice && (
        <p
          className="mb-5 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100"
          role="status"
        >
          {messageNotice}
        </p>
      )}

      <AnimatePresence initial={false}>
        {canSendTeamMessages && composerOpen && (
          <PanelReveal key="team-message-panel" className="mb-6">
            <section
              id="team-message-composer"
              aria-labelledby="team-message-heading"
              className="metal-card border-accent-300/35 p-5 sm:p-6"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/20 bg-accent-400/[0.08] text-accent-200">
                    <MessageSquareText size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="team-message-heading" className="font-display text-xl font-semibold text-steel-100">
                      Message the project team
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-steel-400">
                      Send an inbox message to active members of {activeProject?.name || 'this project'}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-steel-100"
                  aria-label="Close message composer"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>
              <form onSubmit={sendTeamMessage} className="space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">Subject</span>
                  <input
                    required
                    maxLength={140}
                    className="input-metal"
                    value={messageDraft.title}
                    onChange={(event) => setMessageDraft((current) => ({ ...current, title: event.target.value }))}
                    placeholder="What should the team know?"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">Message</span>
                  <textarea
                    required
                    maxLength={4000}
                    rows={4}
                    className="input-metal resize-y"
                    value={messageDraft.message}
                    onChange={(event) => setMessageDraft((current) => ({ ...current, message: event.target.value }))}
                    placeholder="Write an update for your project members…"
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-steel-400">
                    Delivered to the active project team, excluding you.
                    <span className="ml-2 tabular-nums">{messageDraft.message.length}/4000</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setComposerOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={sendingMessage || !messageDraft.title.trim() || !messageDraft.message.trim()}
                    >
                      {sendingMessage ? (
                        <LoadingPillars size="sm" inline />
                      ) : (
                        <Send size={16} aria-hidden="true" />
                      )}
                      {sendingMessage ? 'Sending…' : 'Send message'}
                    </button>
                  </div>
                </div>
              </form>
            </section>
          </PanelReveal>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="grid min-h-48 place-items-center">
          <LoadingPillars size="md" label="Loading notifications…" />
        </div>
      ) : !error && items.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center">
          <Bell size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">You’re all caught up</h2>
          <p className="mt-2 text-sm text-steel-400">
            New assignments, lead messages, and team updates will arrive here.
          </p>
        </div>
      ) : error && items.length === 0 ? null : (
        <section className="metal-card divide-y divide-steel-300/10 px-4 sm:px-6" aria-label="Your notifications">
          {items.map((item) => {
            const Icon = icons[item.type] || Bell;
            return (
              <button
                key={item._id}
                type="button"
                disabled={busy}
                onClick={() => markRead(item)}
                className={`flex w-full items-start gap-4 py-4 text-left transition-colors hover:bg-white/[0.025] disabled:cursor-wait ${
                  !item.readAt ? 'text-steel-100' : 'text-steel-400'
                }`}
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl border ${
                    item.readAt
                      ? 'border-steel-300/15 bg-steel-300/[0.05] text-steel-400'
                      : 'border-accent-300/25 bg-accent-400/[0.08] text-accent-200'
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{item.title}</span>
                    {item.type === 'lead_message' && (
                      <span className="rounded-full border border-accent-300/30 bg-accent-400/10 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-accent-200">
                        Direct to lead
                      </span>
                    )}
                    {!item.readAt && <span className="size-1.5 rounded-full bg-accent-300" aria-label="Unread" />}
                  </span>
                  {(item.type === 'team_message' || item.type === 'lead_message') && item.createdBy?.name && (
                    <span className="mt-1 block text-xs text-accent-200">From {item.createdBy.name}</span>
                  )}
                  <span className="mt-1 block whitespace-pre-wrap break-words text-sm leading-5 text-steel-300">
                    {item.message}
                  </span>
                  <time className="mt-1.5 block text-xs text-steel-500" dateTime={item.createdAt}>
                    {formatDateTime(item.createdAt)}
                  </time>
                </span>
                {!item.readAt && <span className="sr-only">Unread</span>}
              </button>
            );
          })}
        </section>
      )}
    </WorkspaceLayout>
  );
}
