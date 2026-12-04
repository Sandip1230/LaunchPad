import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Mail,
  Send,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import api from '../api/axios.js';
import LoadingPillars from '../components/LoadingPillars.jsx';
import { PanelReveal } from '../components/PageTransition.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { photoUrl } from '../utils/photoUrl.js';

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'L';

const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'Could not complete your request.';

export default function ContactLead() {
  const { activeProjectId, activeProject } = useAuth();
  const [leads, setLeads] = useState([]);
  const [totalLeadsCount, setTotalLeadsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [sendToAll, setSendToAll] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [draft, setDraft] = useState({ title: '', message: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadLeads = useCallback(async () => {
    try {
      const { data } = await api.get('/workspace/leads', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(data.leads)) {
        throw new Error('The server returned an invalid project lead directory.');
      }
      setLeads(data.leads);
      setTotalLeadsCount(Number.isInteger(data.totalLeadsCount) ? data.totalLeadsCount : data.leads.length);
      setLoadError('');
      setSelectedIds((current) => current.filter((id) => data.leads.some((lead) => lead._id === id)));
      if (data.leads.length === 1) {
        setSendToAll(false);
        setSelectedIds([data.leads[0]._id]);
      } else {
        setSendToAll(true);
        setSelectedIds([]);
      }
    } catch (requestError) {
      setLoadError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    setLoading(true);
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const handleOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const selectedLeads = useMemo(() => {
    if (sendToAll) return leads;
    const set = new Set(selectedIds);
    return leads.filter((lead) => set.has(lead._id));
  }, [leads, sendToAll, selectedIds]);

  const selectorSummary = useMemo(() => {
    if (!leads.length) return 'No project leads available';
    if (sendToAll) {
      return leads.length === 1
        ? `${leads[0].name} (${leads[0].post})`
        : `All project leads (${leads.length})`;
    }
    if (selectedLeads.length === 0) return 'Choose one or more leads…';
    if (selectedLeads.length === 1) {
      return `${selectedLeads[0].name} (${selectedLeads[0].post})`;
    }
    return `${selectedLeads.length} leads selected`;
  }, [leads, sendToAll, selectedLeads]);

  const selectAllLeads = () => {
    setSendToAll(true);
    setSelectedIds([]);
    setError('');
  };

  const toggleLead = (leadId) => {
    setError('');
    if (sendToAll) {
      // Transitioning from "All leads" to individual selection picks this specific lead
      setSendToAll(false);
      setSelectedIds([leadId]);
      return;
    }
    setSelectedIds((current) => {
      const next = current.includes(leadId)
        ? current.filter((id) => id !== leadId)
        : [...current, leadId];
      if (leads.length > 1 && next.length === leads.length) {
        setSendToAll(true);
        return [];
      }
      return next;
    });
  };

  const removeLeadChip = (leadId) => {
    if (sendToAll) {
      const remaining = leads.filter((lead) => lead._id !== leadId).map((lead) => lead._id);
      setSendToAll(false);
      setSelectedIds(remaining);
    } else {
      setSelectedIds((current) => current.filter((id) => id !== leadId));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!sendToAll && selectedIds.length === 0) {
      setError('Choose an individual lead, multiple leads, or all leads before sending.');
      return;
    }

    setSending(true);
    setError('');
    setNotice('');
    try {
      const payload = sendToAll
        ? { title: draft.title, message: draft.message, sendToAll: true }
        : { title: draft.title, message: draft.message, sendToAll: false, recipientIds: selectedIds };

      const { data } = await api.post('/workspace/lead-messages', payload, {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Number.isInteger(data.recipientCount) || data.recipientCount < 1) {
        throw new Error('The server did not confirm message delivery.');
      }
      const names = Array.isArray(data.recipients)
        ? data.recipients.map((recipient) => recipient.name).join(', ')
        : '';
      setNotice(
        names
          ? `Message delivered to ${names}.`
          : `Message sent to ${data.recipientCount} project lead${data.recipientCount === 1 ? '' : 's'}.`
      );
      setDraft({ title: '', message: '' });
      setDropdownOpen(false);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSending(false);
    }
  };

  const canSubmit =
    !sending &&
    leads.length > 0 &&
    (sendToAll || selectedIds.length > 0) &&
    draft.title.trim().length > 0 &&
    draft.message.trim().length > 0;

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
          Contact project lead
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300">
          Reach your project lead, co-leads, or leadership team directly inside LaunchPad without leaving the workspace.
        </p>
      </header>

      {loadError && (
        <div
          className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] p-4 text-sm text-rose-100"
          role="alert"
        >
          <p>{loadError}</p>
          <button
            type="button"
            className="mt-2 font-semibold underline underline-offset-4"
            onClick={() => {
              setLoading(true);
              loadLeads();
            }}
          >
            Retry
          </button>
        </div>
      )}

      {error && (
        <p
          className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100"
          role="alert"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          className="mb-5 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100"
          role="status"
        >
          {notice}
        </p>
      )}

      {loading ? (
        <div className="grid min-h-48 place-items-center">
          <LoadingPillars size="md" label="Loading project leads…" />
        </div>
      ) : leads.length === 0 && !loadError ? (
        <div className="metal-card px-6 py-14 text-center">
          <ShieldCheck size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">
            {totalLeadsCount > 0 ? 'You are the only lead in this project' : 'No project leads found'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-steel-400">
            {totalLeadsCount > 0
              ? 'Add a Co-Lead or assign another leadership role from the team roster if you want to message other leads here.'
              : 'Your project lead will appear here once assigned.'}
          </p>
        </div>
      ) : (
        <section
          aria-labelledby="message-lead-heading"
          className="metal-card border-accent-300/25 p-5 sm:p-6"
        >
          <div className="mb-5 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/20 bg-accent-400/[0.08] text-accent-200">
              <Mail size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 id="message-lead-heading" className="font-display text-xl font-semibold text-steel-100">
                Message the project lead
              </h2>
              <p className="mt-1 text-sm leading-5 text-steel-400">
                Send an inbox message to an individual lead, multiple leads, or all leads of{' '}
                {activeProject?.name || 'this project'}.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-steel-200">Select lead recipient(s)</span>
                {leads.length > 1 && (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Recipient scope">
                    <button
                      type="button"
                      onClick={selectAllLeads}
                      aria-pressed={sendToAll}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        sendToAll
                          ? 'border-accent-300/45 bg-accent-400/15 text-accent-100'
                          : 'border-steel-300/20 text-steel-300 hover:bg-steel-300/[0.06]'
                      }`}
                    >
                      All leads ({leads.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (sendToAll) {
                          setSendToAll(false);
                          setSelectedIds(leads[0] ? [leads[0]._id] : []);
                        }
                        setDropdownOpen(true);
                      }}
                      aria-pressed={!sendToAll}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        !sendToAll
                          ? 'border-accent-300/45 bg-accent-400/15 text-accent-100'
                          : 'border-steel-300/20 text-steel-300 hover:bg-steel-300/[0.06]'
                      }`}
                    >
                      Individual / Multiple
                    </button>
                  </div>
                )}
              </div>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={dropdownOpen}
                  aria-label="Choose project lead recipients"
                  onClick={() => setDropdownOpen((open) => !open)}
                  className="input-metal flex items-center justify-between gap-3 text-left"
                >
                  <span className="flex min-w-0 items-center gap-2.5 truncate text-sm">
                    <UsersRound size={16} className="shrink-0 text-accent-300" aria-hidden="true" />
                    <span className="truncate">{selectorSummary}</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-steel-400 transition-transform duration-200 ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {dropdownOpen && (
                    <PanelReveal className="mt-2">
                      <div
                        role="listbox"
                        aria-multiselectable="true"
                        aria-label="Project leads"
                        className="rounded-xl border border-steel-300/25 bg-graphite-950 p-2 shadow-2xl"
                      >
                        {leads.length > 1 && (
                          <button
                            type="button"
                            role="option"
                            aria-selected={sendToAll}
                            onClick={selectAllLeads}
                            className={`mb-1 flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                              sendToAll
                                ? 'bg-accent-400/15 text-accent-100'
                                : 'text-steel-200 hover:bg-steel-300/[0.08]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className={`grid size-5 shrink-0 place-items-center rounded border ${
                                  sendToAll
                                    ? 'border-accent-300 bg-accent-400 text-graphite-950'
                                    : 'border-steel-500'
                                }`}
                              >
                                {sendToAll && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                              </span>
                              <span>
                                <span className="block font-semibold">All leads at once</span>
                                <span className="block text-xs text-steel-400">
                                  Deliver to every lead and co-lead ({leads.length})
                                </span>
                              </span>
                            </span>
                          </button>
                        )}

                        <div className="max-h-60 space-y-1 overflow-y-auto">
                          {leads.map((lead) => {
                            const checked = sendToAll || selectedIds.includes(lead._id);
                            return (
                              <button
                                key={lead._id}
                                type="button"
                                role="option"
                                aria-selected={checked}
                                onClick={() => toggleLead(lead._id)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                  checked
                                    ? 'bg-accent-400/[0.1] text-steel-100'
                                    : 'text-steel-300 hover:bg-steel-300/[0.07]'
                                }`}
                              >
                                <span
                                  className={`grid size-5 shrink-0 place-items-center rounded border ${
                                    checked
                                      ? 'border-accent-300 bg-accent-400 text-graphite-950'
                                      : 'border-steel-500'
                                  }`}
                                >
                                  {checked && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                                </span>
                                {lead.photo ? (
                                  <img
                                    src={photoUrl(lead.photo)}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="size-8 shrink-0 rounded-lg border border-steel-300/20 object-cover"
                                  />
                                ) : (
                                  <span
                                    aria-hidden="true"
                                    className="accent-bg grid size-8 shrink-0 place-items-center rounded-lg text-[0.7rem] font-semibold text-white"
                                  >
                                    {getInitials(lead.name)}
                                  </span>
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-medium text-steel-100">
                                    {lead.name}
                                  </span>
                                  <span className="block truncate text-xs text-steel-400">
                                    {lead.post}
                                    {lead.isPrimaryLead ? ' · Primary lead' : ''}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </PanelReveal>
                  )}
                </AnimatePresence>
              </div>

              {selectedLeads.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Selected leads">
                  {selectedLeads.map((lead) => (
                    <span
                      key={lead._id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-accent-300/30 bg-accent-400/[0.08] px-2.5 py-1 text-xs font-medium text-accent-100"
                    >
                      <span>{lead.name}</span>
                      <span className="text-steel-400">· {lead.post}</span>
                      {leads.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLeadChip(lead._id)}
                          aria-label={`Remove ${lead.name}`}
                          className="ml-0.5 rounded-full p-0.5 text-steel-300 hover:bg-white/10 hover:text-white"
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Subject</span>
              <input
                required
                maxLength={140}
                className="input-metal"
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="What do you want to discuss with the lead?"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-steel-200">Message</span>
              <textarea
                required
                maxLength={4000}
                rows={5}
                className="input-metal resize-y"
                value={draft.message}
                onChange={(event) => setDraft((current) => ({ ...current, message: event.target.value }))}
                placeholder="Write your question, blocker, or update…"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-steel-400">
                Delivered directly to the selected lead{selectedLeads.length === 1 ? '’s' : 's’'} notification inbox.
                <span className="ml-2 tabular-nums">{draft.message.length}/4000</span>
              </p>
              <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
                {sending ? (
                  <LoadingPillars size="sm" inline />
                ) : (
                  <Send size={16} aria-hidden="true" />
                )}
                {sending
                  ? 'Sending…'
                  : sendToAll && leads.length > 1
                    ? `Send to all leads (${leads.length})`
                    : selectedLeads.length > 1
                      ? `Send to ${selectedLeads.length} leads`
                      : 'Send message'}
              </button>
            </div>
          </form>
        </section>
      )}
    </WorkspaceLayout>
  );
}
