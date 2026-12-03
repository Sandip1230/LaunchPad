import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Flag,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  dateInputToLocalTime,
  formatDate,
  formatDateTime,
  localDateInputToIso,
  localDateKey,
  toDateInputValue,
} from '../utils/workspaceDates.js';

const eventTypes = [
  { value: 'meeting', label: 'Meeting' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'team', label: 'Team' },
];

const filters = [
  { value: 'all', label: 'Everything' },
  { value: 'meeting', label: 'Meetings' },
  { value: 'deadline', label: 'Deadlines' },
  { value: 'milestone', label: 'Milestones' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'team', label: 'Team' },
];

const typeStyle = {
  meeting: 'border-steel-300/25 bg-steel-300/[0.06] text-steel-100',
  deadline: 'border-accent-300/30 bg-accent-400/[0.1] text-accent-100',
  milestone: 'border-steel-300/20 bg-steel-300/[0.1] text-steel-200',
  hackathon: 'border-accent-300/30 bg-accent-400/[0.1] text-accent-100',
  team: 'border-steel-300/20 bg-steel-300/[0.07] text-steel-100',
};

const typeLabel = {
  meeting: 'Meeting',
  deadline: 'Deadline',
  milestone: 'Milestone',
  hackathon: 'Hackathon',
  team: 'Team event',
};

const blankDraft = (date) => ({
  title: '',
  description: '',
  startsDate: localDateKey(date),
  startsTime: '10:00',
  endsDate: localDateKey(date),
  endsTime: '11:00',
  allDay: false,
  type: 'team',
  location: '',
});

const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'Could not complete the calendar request.';

const monthRange = (month) => {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((firstOfMonth.getDay() + daysInMonth) / 7);
  const gridEnd = new Date(gridStart);
  gridEnd.setDate(gridStart.getDate() + weeks * 7 - 1);
  gridEnd.setHours(23, 59, 59, 999);
  return { gridStart, gridEnd, weeks };
};

const makeCells = (month) => {
  const { gridStart, weeks } = monthRange(month);
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });
};

const occursOn = (item, date) => {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
  return new Date(item.startsAt) <= dayEnd && new Date(item.endsAt || item.startsAt) >= dayStart;
};

const toCalendarItem = (item, origin) => ({
  ...item,
  id: `${origin}-${item._id}`,
  origin,
  eventType: origin === 'event' ? item.type : origin === 'task' ? 'deadline' : 'milestone',
  startsAt: origin === 'event' ? item.startsAt : item.dueDate,
  endsAt: origin === 'event' ? item.endsAt : item.dueDate,
  allDay: origin !== 'event' || item.allDay,
});

const monthTitle = (date) =>
  date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

export default function Calendar() {
  const { canManageProject, activeProjectId } = useAuth();
  const isAdmin = canManageProject;
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(today);
  const [items, setItems] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [draft, setDraft] = useState(() => blankDraft(today));
  const [editingId, setEditingId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const { confirm, dialog } = useConfirmation();

  const cells = useMemo(() => makeCells(month), [month]);
  const { gridStart, gridEnd } = useMemo(() => monthRange(month), [month]);

  const loadCalendar = useCallback(async () => {
    try {
      const [eventResponse, taskResponse, milestoneResponse] = await Promise.all([
        api.get('/workspace/events', {
          headers: { 'X-Project-Id': activeProjectId },
          params: { from: gridStart.toISOString(), to: gridEnd.toISOString() },
        }),
        api.get('/workspace/tasks', { headers: { 'X-Project-Id': activeProjectId } }),
        api.get('/workspace/milestones', { headers: { 'X-Project-Id': activeProjectId } }),
      ]);
      if (
        !Array.isArray(eventResponse.data.events) ||
        !Array.isArray(taskResponse.data.tasks) ||
        !Array.isArray(milestoneResponse.data.milestones)
      ) {
        throw new Error('The server returned incomplete calendar data.');
      }
      const combined = [
        ...eventResponse.data.events.map((item) => toCalendarItem(item, 'event')),
        ...taskResponse.data.tasks.filter((item) => item.dueDate).map((item) => toCalendarItem(item, 'task')),
        ...milestoneResponse.data.milestones.map((item) => toCalendarItem(item, 'milestone')),
      ];
      setItems(combined);
      setLoadError('');
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId, gridEnd, gridStart]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const filteredItems = useMemo(
    () => items.filter((item) => activeFilter === 'all' || item.eventType === activeFilter),
    [items, activeFilter]
  );
  const selectedItems = useMemo(
    () => filteredItems.filter((item) => occursOn(item, selectedDate)).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)),
    [filteredItems, selectedDate]
  );
  const monthItems = useMemo(
    () => filteredItems.filter((item) => {
      const date = new Date(item.startsAt);
      return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
    }),
    [filteredItems, month]
  );
  const deadlineCount = monthItems.filter((item) => item.eventType === 'deadline').length;
  const todayKey = localDateKey(today);

  const changeMonth = (amount) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + amount, 1);
    setMonth(nextMonth);
    setSelectedDate(nextMonth);
    setDraft((current) => ({ ...current, startsDate: localDateKey(nextMonth), endsDate: localDateKey(nextMonth) }));
  };

  const goToToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now);
    setDraft((current) => ({ ...current, startsDate: localDateKey(now), endsDate: localDateKey(now) }));
  };

  const openNewEvent = () => {
    setDraft(blankDraft(selectedDate));
    setEditingId(null);
    setEditorOpen(true);
    setActionError('');
    setNotice('');
  };

  const editEvent = (item) => {
    setSelectedDate(new Date(item.startsAt));
    setDraft({
      title: item.title,
      description: item.description || '',
      startsDate: toDateInputValue(item.startsAt),
      startsTime: dateInputToLocalTime(item.startsAt),
      endsDate: toDateInputValue(item.endsAt),
      endsTime: dateInputToLocalTime(item.endsAt),
      allDay: item.allDay,
      type: item.type,
      location: item.location || '',
    });
    setEditingId(item._id);
    setEditorOpen(true);
    setActionError('');
    setNotice('');
  };

  const saveEvent = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError('');
    setNotice('');
    const startTime = draft.allDay ? '00:00' : draft.startsTime;
    const endTime = draft.allDay ? '23:59' : draft.endsTime;
    const payload = {
      title: draft.title,
      description: draft.description,
      startsAt: localDateInputToIso(draft.startsDate, startTime),
      endsAt: localDateInputToIso(draft.endsDate, endTime),
      allDay: draft.allDay,
      type: draft.type,
      location: draft.location,
    };

    try {
      const response = editingId
        ? await api.patch(`/workspace/events/${editingId}`, payload)
        : await api.post('/workspace/events', payload);
      if (!response.data.event) throw new Error('The server did not return the saved event.');
      setNotice(editingId ? 'Calendar event updated.' : 'Calendar event added.');
      setEditorOpen(false);
      setEditingId(null);
      await loadCalendar();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async (item) => {
    if (!(await confirm({
      title: 'Cancel this event?',
      message: `“${item.title}” will be removed from this project calendar.`,
      confirmLabel: 'Cancel event',
    }))) return;
    setBusyId(item._id);
    setActionError('');
    setNotice('');
    try {
      await api.delete(`/workspace/events/${item._id}`);
      setNotice('Calendar event cancelled.');
      await loadCalendar();
      if (editingId === item._id) {
        setEditorOpen(false);
        setEditingId(null);
      }
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="mx-auto w-full max-w-4xl">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-3xl">Team calendar</h1>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-steel-300">
            Events, project checkpoints, and task deadlines in one shared view.
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openNewEvent}>
            <Plus size={16} aria-hidden="true" /> Add event
          </button>
        )}
      </header>

      {(loadError || actionError || notice) && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${loadError || actionError ? 'border-rose-300/25 bg-rose-400/[0.08] text-rose-100' : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100'}`} role={loadError || actionError ? 'alert' : 'status'}>
          <p>{loadError || actionError || notice}</p>
          {loadError && <button className="mt-2 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); loadCalendar(); }}>Retry</button>}
        </div>
      )}

      <section className="metal-card overflow-hidden border-steel-200/20">
        <div className="grid xl:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 p-3 sm:p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="accent-bg grid size-9 shrink-0 place-items-center rounded-lg border border-accent-200/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_8px_16px_-10px_rgba(228,191,74,0.75)]">
                  <CalendarDays size={17} className="text-white" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold text-steel-100 sm:text-xl">{monthTitle(month)}</h2>
                  <p className="mt-0.5 text-xs text-steel-400">{monthItems.length} items · {deadlineCount} deadlines</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" className="btn btn-ghost px-2.5 py-1.5 text-xs" onClick={goToToday}>Today</button>
                <div className="flex overflow-hidden rounded-lg border border-steel-300/20">
                  <button type="button" className="touch-target grid place-items-center p-2 text-steel-200 transition hover:bg-steel-300/10 hover:text-accent-200" aria-label="Previous month" onClick={() => changeMonth(-1)}><ArrowLeft size={16} aria-hidden="true" /></button>
                  <span className="w-px bg-steel-300/15" />
                  <button type="button" className="touch-target grid place-items-center p-2 text-steel-200 transition hover:bg-steel-300/10 hover:text-accent-200" aria-label="Next month" onClick={() => changeMonth(1)}><ArrowRight size={16} aria-hidden="true" /></button>
                </div>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter calendar items">
              {filters.map((filter) => (
                <button key={filter.value} type="button" aria-pressed={activeFilter === filter.value} onClick={() => setActiveFilter(filter.value)} className={`touch-target shrink-0 rounded-full border px-2.5 py-1 text-[0.68rem] font-medium transition-colors ${activeFilter === filter.value ? 'border-accent-300/40 bg-accent-400/10 text-accent-100' : 'border-steel-300/15 text-steel-400 hover:text-steel-200'}`}>
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse" aria-label={`${monthTitle(month)} calendar`}>
                <thead>
                  <tr>
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <th key={day} scope="col" className="border-b border-steel-300/15 pb-2 text-center text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-steel-500 sm:text-[0.68rem]">{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: cells.length / 7 }, (_, week) => (
                    <tr key={week}>
                      {cells.slice(week * 7, week * 7 + 7).map((date) => {
                        const dayKey = localDateKey(date);
                        const dayItems = filteredItems.filter((item) => occursOn(item, date));
                        const selected = dayKey === localDateKey(selectedDate);
                        const inMonth = date.getMonth() === month.getMonth();
                        const todayCell = dayKey === todayKey;
                        return (
                          <td key={dayKey} className="h-11 border-b border-r border-steel-300/10 p-0 align-top last:border-r-0 sm:h-12">
                            <button
                              type="button"
                              aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${dayItems.length ? `, ${dayItems.length} calendar items` : ''}`}
                              aria-pressed={selected}
                              aria-current={todayCell ? 'date' : undefined}
                              onClick={() => setSelectedDate(date)}
                              className={`flex h-full w-full flex-col items-stretch p-1 text-left transition-colors sm:p-1.5 ${selected ? 'bg-accent-400/[0.09] shadow-[inset_0_0_0_1px_rgba(217,164,65,0.5)]' : 'hover:bg-steel-300/[0.045]'}`}
                            >
                              <span className="flex items-center justify-between">
                                <span className={`grid size-6 place-items-center rounded-full text-[0.68rem] font-medium tabular-nums sm:size-7 sm:text-xs ${todayCell ? 'accent-bg font-bold text-white shadow-sm' : selected ? 'text-accent-100' : inMonth ? 'text-steel-200' : 'text-steel-500'}`}>{date.getDate()}</span>
                                {dayItems.length > 0 && <span className="text-[0.6rem] tabular-nums text-steel-500">{dayItems.length}</span>}
                              </span>
                              <span className="mt-1.5 hidden space-y-1 sm:block">
                                {dayItems.slice(0, 1).map((item) => <span key={item.id} className={`block truncate rounded border px-1 py-0.5 text-left text-[0.58rem] leading-3 ${typeStyle[item.eventType] || typeStyle.team}`}>{item.title}</span>)}
                                {dayItems.length > 1 && <span className="block px-1 text-[0.58rem] text-steel-500">+{dayItems.length - 1}</span>}
                              </span>
                              <span className="mt-auto flex justify-center gap-1 pb-0.5 sm:hidden">
                                {dayItems.slice(0, 3).map((item) => <span key={item.id} className={`size-1.5 rounded-full ${item.eventType === 'deadline' || item.eventType === 'hackathon' ? 'bg-accent-300' : item.eventType === 'milestone' ? 'bg-steel-200' : item.eventType === 'meeting' ? 'bg-steel-400' : 'bg-steel-300'}`} />)}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-steel-300/10 pt-3 text-[0.64rem] text-steel-400">
              {[
                ['bg-steel-400', 'Meetings'],
                ['bg-accent-300', 'Deadlines'],
                ['bg-steel-200', 'Milestones'],
                ['bg-accent-300', 'Hackathons'],
                ['bg-steel-300', 'Team events'],
              ].map(([color, label]) => <span key={label} className="inline-flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${color}`} />{label}</span>)}
            </div>
          </div>

          <aside className="border-t border-steel-300/15 bg-[linear-gradient(180deg,rgba(67,68,71,0.62),rgba(18,18,18,0.94))] p-3 sm:p-4 xl:border-l xl:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-200">Selected day</p>
                <h2 className="mt-1 font-display text-lg font-semibold leading-tight text-steel-100">
                  {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </h2>
                <p className="mt-1 text-sm text-steel-400">{selectedDate.getFullYear()}</p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/20 bg-accent-400/[0.07] text-accent-200">
                <ArrowDownRight size={18} aria-hidden="true" />
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {loading ? <p className="flex items-center gap-2 py-4 text-sm text-steel-400"><LoaderCircle size={16} className="animate-spin text-accent-300" />Loading the schedule</p> : loadError ? (
                <p className="rounded-xl border border-rose-300/20 bg-rose-400/[0.06] px-4 py-4 text-sm leading-5 text-rose-100">The schedule could not be loaded. Use Retry above to try again.</p>
              ) : selectedItems.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-steel-300/15 px-3 py-2.5">
                  <CalendarDays size={16} className="shrink-0 text-steel-500" aria-hidden="true" />
                  <p className="text-sm font-medium text-steel-300">Nothing scheduled</p>
                </div>
              ) : selectedItems.map((item) => {
                const OriginIcon = item.origin === 'task' ? Check : item.origin === 'milestone' ? Flag : item.eventType === 'meeting' ? UsersRound : CalendarDays;
                const destination = item.origin === 'task' ? '/tasks' : item.origin === 'milestone' ? '/milestones' : null;
                return (
                  <article key={item.id} className={`rounded-lg border p-2.5 ${typeStyle[item.eventType] || typeStyle.team}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] opacity-80"><OriginIcon size={12} aria-hidden="true" />{typeLabel[item.eventType] || 'Team event'}</span>
                        <h3 className="mt-1 break-words text-sm font-semibold">{item.title}</h3>
                      </div>
                      {isAdmin && item.origin === 'event' && <div className="flex shrink-0">
                        <button type="button" onClick={() => editEvent(item)} className="touch-target grid place-items-center rounded-md p-1.5 opacity-80 hover:bg-white/10 hover:opacity-100" aria-label={`Edit ${item.title}`}><Pencil size={14} aria-hidden="true" /></button>
                        <button type="button" onClick={() => deleteEvent(item)} disabled={busyId === item._id} className="touch-target grid place-items-center rounded-md p-1.5 opacity-80 hover:bg-white/10 hover:opacity-100 disabled:opacity-40" aria-label={`Cancel ${item.title}`}><Trash2 size={14} aria-hidden="true" /></button>
                      </div>}
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs opacity-80">
                      <Clock3 size={12} aria-hidden="true" />
                      {item.allDay ? 'All day' : formatDateTime(item.startsAt)}
                    </p>
                    {item.location && <p className="mt-1 flex items-center gap-1.5 text-xs opacity-80"><MapPin size={12} aria-hidden="true" />{item.location}</p>}
                    {item.description && <p className="mt-1.5 line-clamp-2 text-xs leading-4 opacity-80">{item.description}</p>}
                    {destination && <Link to={destination} className="mt-2 inline-flex text-xs font-semibold underline decoration-current/40 underline-offset-4 hover:decoration-current">Open {item.origin}</Link>}
                  </article>
                );
              })}
            </div>

            {isAdmin && editorOpen && (
              <form onSubmit={saveEvent} className="mt-4 border-t border-steel-300/15 pt-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-steel-100">{editingId ? 'Edit event' : 'New event'}</h3>
                  <button type="button" onClick={() => { setEditorOpen(false); setEditingId(null); }} className="rounded-md p-1.5 text-steel-400 hover:bg-white/5 hover:text-steel-100" aria-label="Close event form"><X size={16} aria-hidden="true" /></button>
                </div>
                <div className="space-y-3">
                  <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Event name</span><input required maxLength={120} className="input-metal py-2 text-sm" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Team demo rehearsal" /></label>
                  <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Category</span><select className="input-metal py-2 text-sm" value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}>{eventTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
                  <div className="grid gap-3 sm:grid-cols-2 sm:gap-2">
                    <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Starts</span><input required type="date" className="input-metal px-2 py-2 text-xs" value={draft.startsDate} onChange={(event) => setDraft({ ...draft, startsDate: event.target.value })} /></label>
                    <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Start time</span><input type="time" disabled={draft.allDay} className="input-metal px-2 py-2 text-xs disabled:opacity-50" value={draft.startsTime} onChange={(event) => setDraft({ ...draft, startsTime: event.target.value })} /></label>
                    <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Ends</span><input required type="date" className="input-metal px-2 py-2 text-xs" value={draft.endsDate} onChange={(event) => setDraft({ ...draft, endsDate: event.target.value })} /></label>
                    <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">End time</span><input type="time" disabled={draft.allDay} className="input-metal px-2 py-2 text-xs disabled:opacity-50" value={draft.endsTime} onChange={(event) => setDraft({ ...draft, endsTime: event.target.value })} /></label>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-steel-300"><input type="checkbox" className="accent-[var(--color-accent-400)]" checked={draft.allDay} onChange={(event) => setDraft({ ...draft, allDay: event.target.checked })} />All-day event</label>
                  <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Location</span><input maxLength={160} className="input-metal py-2 text-sm" value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Room or meeting link" /></label>
                  <label className="block"><span className="mb-1 block text-xs font-medium text-steel-300">Details</span><textarea rows={2} maxLength={2000} className="input-metal resize-y py-2 text-sm" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="What should attendees know?" /></label>
                  {actionError && <p className="text-xs leading-5 text-rose-200" role="alert">{actionError}</p>}
                  <button type="submit" className="btn btn-primary w-full" disabled={saving}>{saving ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}{saving ? 'Saving…' : editingId ? 'Save event' : 'Add to calendar'}</button>
                </div>
              </form>
            )}

            {isAdmin && !editorOpen && <button type="button" onClick={openNewEvent} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-steel-300/20 px-3 py-2.5 text-sm font-medium text-steel-300 transition hover:border-accent-300/35 hover:text-accent-100"><Plus size={16} aria-hidden="true" />Schedule something</button>}

            {!isAdmin && selectedItems.length === 0 && !loading && <p className="mt-4 text-center text-xs text-steel-500">Showing {filters.find((filter) => filter.value === activeFilter)?.label.toLowerCase()} for {formatDate(selectedDate, { month: 'short', day: 'numeric' })}</p>}
          </aside>
        </div>
      </section>

      </div>
      {dialog}
    </WorkspaceLayout>
  );
}
