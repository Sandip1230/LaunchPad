import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Award,
  Check,
  Copy,
  ExternalLink,
  Link2,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/axios.js';
import LoadingPillars from '../components/LoadingPillars.jsx';
import { PanelReveal } from '../components/PageTransition.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { photoUrl } from '../utils/photoUrl.js';
import { formatDate, formatDateTime, localDateInputToIso, toDateInputValue } from '../utils/workspaceDates.js';

const ACCESS_OPTIONS = [
  {
    value: 'view',
    label: 'View',
    hint: 'Browse, open/copy Drive links, and upload certificates.',
  },
  {
    value: 'comment',
    label: 'Comment',
    hint: 'View access plus posting comments on team certificates.',
  },
  {
    value: 'edit',
    label: 'Edit',
    hint: 'Comment access plus editing certificate links and details.',
  },
];

const blankDraft = {
  title: '',
  eventName: '',
  driveUrl: '',
  issuedAt: '',
  notes: '',
};

const isSafeHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'Could not complete the certification request.';

const formatAccessLabel = (level) => {
  if (level === 'edit') return 'Edit';
  if (level === 'comment') return 'Comment';
  return 'View';
};

export default function Certifications() {
  const { user, activeProjectId } = useAuth();
  const [certifications, setCertifications] = useState([]);
  const [access, setAccess] = useState({
    level: 'view',
    defaultAccess: 'view',
    isLead: false,
    canUpload: true,
    canComment: false,
    canEdit: false,
    canRemoveAny: false,
    canManageAccess: false,
  });
  const [memberPermissions, setMemberPermissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(blankDraft);
  const [saving, setSaving] = useState(false);

  const [accessOpen, setAccessOpen] = useState(false);
  const [savingAccess, setSavingAccess] = useState(false);

  const [query, setQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');
  const [copiedId, setCopiedId] = useState('');
  const [expandedComments, setExpandedComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [busyCertId, setBusyCertId] = useState('');

  const { confirm, dialog } = useConfirmation();

  const loadCertifications = useCallback(async () => {
    try {
      const { data } = await api.get('/certifications', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(data.certifications)) {
        throw new Error('The server returned an invalid certifications list.');
      }
      setCertifications(data.certifications);
      if (data.access) setAccess(data.access);
      if (Array.isArray(data.memberPermissions)) setMemberPermissions(data.memberPermissions);
      setLoadError('');
    } catch (requestError) {
      setLoadError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    setLoading(true);
    loadCertifications();
  }, [loadCertifications]);

  const uploaders = useMemo(() => {
    const map = new Map();
    for (const item of certifications) {
      if (item.uploadedBy?._id && !map.has(item.uploadedBy._id)) {
        map.set(item.uploadedBy._id, item.uploadedBy.name || 'Teammate');
      }
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [certifications]);

  const visibleCertifications = useMemo(() => {
    const term = query.trim().toLowerCase();
    return certifications.filter((cert) => {
      const matchesMember = memberFilter === 'all' || cert.uploadedBy?._id === memberFilter;
      const matchesQuery =
        !term ||
        [cert.title, cert.eventName, cert.notes, cert.uploadedBy?.name, cert.driveUrl]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
      return matchesMember && matchesQuery;
    });
  }, [certifications, memberFilter, query]);

  const resetForm = () => {
    setDraft(blankDraft);
    setEditingId(null);
    setFormOpen(false);
  };

  const openCreateForm = () => {
    setDraft(blankDraft);
    setEditingId(null);
    setFormOpen(true);
    setAccessOpen(false);
    setActionError('');
  };

  const startEditing = (cert) => {
    setDraft({
      title: cert.title,
      eventName: cert.eventName || '',
      driveUrl: cert.driveUrl || '',
      issuedAt: toDateInputValue(cert.issuedAt),
      notes: cert.notes || '',
    });
    setEditingId(cert._id);
    setFormOpen(true);
    setAccessOpen(false);
    setActionError('');
  };

  const saveCertification = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError('');
    setNotice('');

    const payload = {
      title: draft.title.trim(),
      eventName: draft.eventName.trim(),
      driveUrl: draft.driveUrl.trim(),
      issuedAt: localDateInputToIso(draft.issuedAt),
      notes: draft.notes.trim(),
    };

    try {
      const { data } = editingId
        ? await api.patch(`/certifications/${editingId}`, payload, {
            headers: { 'X-Project-Id': activeProjectId },
          })
        : await api.post('/certifications', payload, {
            headers: { 'X-Project-Id': activeProjectId },
          });

      if (!data.certification?._id) {
        throw new Error('The server did not return the saved certificate.');
      }

      setCertifications((current) =>
        editingId
          ? current.map((item) => (item._id === editingId ? data.certification : item))
          : [data.certification, ...current]
      );
      setNotice(editingId ? 'Certificate updated.' : 'Certificate Drive link saved to project vault.');
      resetForm();
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const removeCertification = async (cert) => {
    const confirmed = await confirm({
      title: 'Remove this certificate?',
      message: `“${cert.title}” will be removed from this project’s certifications vault.`,
      confirmLabel: 'Remove certificate',
    });
    if (!confirmed) return;

    setBusyCertId(cert._id);
    setActionError('');
    setNotice('');
    try {
      await api.delete(`/certifications/${cert._id}`, {
        headers: { 'X-Project-Id': activeProjectId },
      });
      setCertifications((current) => current.filter((item) => item._id !== cert._id));
      if (editingId === cert._id) resetForm();
      setNotice('Certificate removed.');
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setBusyCertId('');
    }
  };

  const copyLink = async (cert) => {
    try {
      await navigator.clipboard.writeText(cert.driveUrl);
      setCopiedId(cert._id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === cert._id ? '' : current));
      }, 2000);
    } catch {
      setActionError('Could not copy the link automatically. Use Open link instead.');
    }
  };

  const postComment = async (event, certId) => {
    event.preventDefault();
    const text = (commentDrafts[certId] || '').trim();
    if (!text) return;

    setBusyCertId(certId);
    setActionError('');
    try {
      const { data } = await api.post(
        `/certifications/${certId}/comments`,
        { text },
        { headers: { 'X-Project-Id': activeProjectId } }
      );
      if (data.certification?._id) {
        setCertifications((current) =>
          current.map((item) => (item._id === certId ? data.certification : item))
        );
      }
      setCommentDrafts((current) => ({ ...current, [certId]: '' }));
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setBusyCertId('');
    }
  };

  const deleteComment = async (certId, commentId) => {
    setBusyCertId(certId);
    setActionError('');
    try {
      const { data } = await api.delete(`/certifications/${certId}/comments/${commentId}`, {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (data.certification?._id) {
        setCertifications((current) =>
          current.map((item) => (item._id === certId ? data.certification : item))
        );
      }
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setBusyCertId('');
    }
  };

  const updateDefaultAccess = async (nextDefault) => {
    if (nextDefault === access.defaultAccess) return;
    setSavingAccess(true);
    setActionError('');
    setNotice('');
    try {
      const { data } = await api.patch(
        '/certifications/access',
        { defaultAccess: nextDefault },
        { headers: { 'X-Project-Id': activeProjectId } }
      );
      if (data.access) setAccess(data.access);
      if (Array.isArray(data.memberPermissions)) setMemberPermissions(data.memberPermissions);
      setNotice(`Default member access set to ${formatAccessLabel(nextDefault)}.`);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setSavingAccess(false);
    }
  };

  const updateMemberAccess = async (memberId, nextAccess, memberName) => {
    setSavingAccess(true);
    setActionError('');
    setNotice('');
    try {
      const { data } = await api.patch(
        '/certifications/access',
        { memberAccess: { userId: memberId, access: nextAccess } },
        { headers: { 'X-Project-Id': activeProjectId } }
      );
      if (data.access) setAccess(data.access);
      if (Array.isArray(data.memberPermissions)) setMemberPermissions(data.memberPermissions);
      setNotice(
        nextAccess
          ? `${memberName} now has ${formatAccessLabel(nextAccess)} access.`
          : `${memberName} now inherits the project default (${formatAccessLabel(access.defaultAccess)}).`
      );
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setSavingAccess(false);
    }
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
              Certifications
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-300/30 bg-accent-400/10 px-3 py-1 text-xs font-semibold text-accent-200">
              <ShieldCheck size={14} aria-hidden="true" />
              {access.isLead ? 'Lead · Full control' : `Your access: ${formatAccessLabel(access.level)}`}
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300">
            Save Google Drive links for hackathon and event certificates in one shared project database so anyone’s certificates can be fetched anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {access.canManageAccess && (
            <button
              type="button"
              className="btn btn-ghost"
              aria-expanded={accessOpen}
              aria-controls="certification-access-panel"
              onClick={() => {
                setAccessOpen((open) => !open);
                setFormOpen(false);
              }}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Manage access
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            aria-expanded={formOpen}
            aria-controls="certification-upload-form"
            onClick={() => (formOpen && !editingId ? resetForm() : openCreateForm())}
          >
            {formOpen && !editingId ? (
              <>
                <X size={16} aria-hidden="true" />
                Close form
              </>
            ) : (
              <>
                <Plus size={16} aria-hidden="true" />
                Upload certificate
              </>
            )}
          </button>
        </div>
      </header>

      {(loadError || actionError || notice) && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
            loadError || actionError
              ? 'border-rose-300/25 bg-rose-400/[0.08] text-rose-100'
              : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100'
          }`}
          role={loadError || actionError ? 'alert' : 'status'}
        >
          <span>{loadError || actionError || notice}</span>
          {loadError && (
            <button
              type="button"
              className="ml-3 font-semibold underline underline-offset-4"
              onClick={() => {
                setLoading(true);
                loadCertifications();
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {access.canManageAccess && accessOpen && (
          <PanelReveal key="access-control-panel" className="mb-6">
            <section
              id="certification-access-panel"
              aria-labelledby="cert-access-heading"
              className="metal-card border-accent-300/35 p-5 sm:p-6"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 id="cert-access-heading" className="font-display text-xl font-semibold text-steel-100">
                    Certificate access permissions
                  </h2>
                  <p className="mt-1 text-sm text-steel-400">
                    Choose whether members can View, Comment, or Edit certificates. As lead, you can always view, edit, and remove any entry.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAccessOpen(false)}
                  className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-steel-100"
                  aria-label="Close access settings"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>

              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-steel-400">
                  Default access for all members
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3" role="group" aria-label="Default certificate access">
                  {ACCESS_OPTIONS.map((option) => {
                    const selected = access.defaultAccess === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        disabled={savingAccess}
                        aria-pressed={selected}
                        onClick={() => updateDefaultAccess(option.value)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-accent-300/50 bg-accent-400/15 text-accent-100'
                            : 'border-steel-300/15 bg-graphite-950/60 text-steel-200 hover:border-steel-300/30'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2 font-semibold">
                          {option.label}
                          {selected && <Check size={15} className="text-accent-200" aria-hidden="true" />}
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-steel-400">{option.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-steel-400">
                    Individual member access
                  </p>
                  {savingAccess && <LoadingPillars size="sm" label="Saving…" inline />}
                </div>
                {memberPermissions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-steel-300/15 px-4 py-5 text-center text-sm text-steel-400">
                    No active teammates assigned yet. Members added to this project will appear here.
                  </p>
                ) : (
                  <ul className="divide-y divide-steel-300/10 rounded-xl border border-steel-300/15">
                    {memberPermissions.map((member) => (
                      <li
                        key={member._id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-steel-100">{member.name}</p>
                          <p className="truncate text-xs text-steel-400">
                            {member.post} · {member.email}
                          </p>
                        </div>
                        <label className="flex items-center gap-2">
                          <span className="sr-only">Certificate access for {member.name}</span>
                          <select
                            aria-label={`Certificate access for ${member.name}`}
                            disabled={savingAccess}
                            value={member.access}
                            onChange={(event) =>
                              updateMemberAccess(member._id, event.target.value, member.name)
                            }
                            className="input-metal w-auto min-w-44 py-2 text-xs"
                          >
                            <option value="">
                              Default ({formatAccessLabel(access.defaultAccess)})
                            </option>
                            <option value="view">View</option>
                            <option value="comment">Comment</option>
                            <option value="edit">Edit</option>
                          </select>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </PanelReveal>
        )}

        {formOpen && (
          <PanelReveal key="cert-upload-panel" className="mb-6">
            <form
              id="certification-upload-form"
              onSubmit={saveCertification}
              className="metal-card border-accent-300/35 space-y-4 p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-steel-100">
                    {editingId ? 'Edit certificate' : 'Add a certificate link'}
                  </h2>
                  <p className="mt-1 text-sm text-steel-400">
                    Upload your certificate to Google Drive and paste the shareable link here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-steel-100"
                  aria-label="Close certificate form"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">Certificate title</span>
                  <input
                    required
                    maxLength={160}
                    className="input-metal"
                    value={draft.title}
                    onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                    placeholder="e.g. Smart India Hackathon 2026 — Finalist"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">
                    Hackathon / Event name
                  </span>
                  <input
                    maxLength={160}
                    className="input-metal"
                    value={draft.eventName}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, eventName: event.target.value }))
                    }
                    placeholder="e.g. Smart India Hackathon"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">
                    Google Drive / Certificate link
                  </span>
                  <input
                    required
                    type="url"
                    maxLength={1000}
                    className="input-metal"
                    value={draft.driveUrl}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, driveUrl: event.target.value }))
                    }
                    placeholder="https://drive.google.com/file/d/..."
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-steel-200">Issue date</span>
                  <input
                    type="date"
                    className="input-metal"
                    value={draft.issuedAt}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, issuedAt: event.target.value }))
                    }
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-steel-200">Notes (optional)</span>
                <textarea
                  rows={2}
                  maxLength={1000}
                  className="input-metal resize-y"
                  value={draft.notes}
                  onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                  placeholder="Award details, track name, or team info…"
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button type="button" className="btn btn-ghost" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <LoadingPillars size="sm" inline /> : <Check size={16} aria-hidden="true" />}
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Save certificate'}
                </button>
              </div>
            </form>
          </PanelReveal>
        )}
      </AnimatePresence>

      <section
        aria-label="Filter certificates"
        className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]"
      >
        <label className="relative block">
          <span className="sr-only">Search certificates</span>
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-steel-400"
            aria-hidden="true"
          />
          <input
            type="search"
            className="input-metal py-2.5 pl-10"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, hackathon, or teammate…"
          />
        </label>
        <label className="block">
          <span className="sr-only">Filter by teammate</span>
          <select
            aria-label="Filter certificates by teammate"
            value={memberFilter}
            onChange={(event) => setMemberFilter(event.target.value)}
            className="input-metal py-2.5 text-sm"
          >
            <option value="all">All teammates ({certifications.length})</option>
            {uploaders.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </section>

      {loading ? (
        <div className="grid min-h-48 place-items-center">
          <LoadingPillars size="md" label="Loading certificates…" />
        </div>
      ) : visibleCertifications.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center">
          <Award size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">
            {certifications.length ? 'No matching certificates' : 'No certificates uploaded yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-steel-400">
            {certifications.length
              ? 'Try another search term or switch the teammate filter.'
              : 'Paste a Google Drive link for your first hackathon or event certificate so the team can fetch it anytime.'}
          </p>
          {!certifications.length && (
            <button type="button" className="btn btn-primary mt-5" onClick={openCreateForm}>
              <Plus size={16} aria-hidden="true" />
              Upload first certificate
            </button>
          )}
        </div>
      ) : (
        <section className="space-y-4" aria-label="Uploaded certificates">
          {visibleCertifications.map((cert) => {
            const safeLink = isSafeHttpUrl(cert.driveUrl);
            const isOwner = cert.uploadedBy?._id === user?._id;
            const canDelete = access.canRemoveAny || (access.canEdit && isOwner);
            const commentsOpen = Boolean(expandedComments[cert._id]);
            const commentCount = cert.comments?.length || 0;

            return (
              <article key={cert._id} className="metal-card overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-accent-300/25 bg-accent-400/[0.08] text-accent-200">
                      <Award size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words font-display text-lg font-semibold text-steel-100 sm:text-xl">
                          {cert.title}
                        </h2>
                        {cert.eventName && (
                          <span className="rounded-full border border-accent-300/25 bg-accent-400/[0.08] px-2.5 py-0.5 text-xs font-medium text-accent-200">
                            {cert.eventName}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-steel-400">
                        <span className="inline-flex items-center gap-1.5 text-steel-200">
                          {cert.uploadedBy?.photo ? (
                            <img
                              src={photoUrl(cert.uploadedBy.photo)}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="size-5 rounded-full border border-steel-300/20 object-cover"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="accent-bg grid size-5 place-items-center rounded-full text-[0.6rem] font-semibold text-white"
                            >
                              {getInitials(cert.uploadedBy?.name)}
                            </span>
                          )}
                          Uploaded by {cert.uploadedBy?.name || 'Teammate'}
                        </span>
                        {cert.issuedAt && <span>Issued {formatDate(cert.issuedAt)}</span>}
                        <span>Added {formatDateTime(cert.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {(access.canEdit || canDelete) && (
                    <div className="flex shrink-0 items-center gap-1">
                      {access.canEdit && (
                        <button
                          type="button"
                          onClick={() => startEditing(cert)}
                          className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-steel-300/10 hover:text-accent-200"
                          aria-label={`Edit ${cert.title}`}
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busyCertId === cert._id}
                          onClick={() => removeCertification(cert)}
                          className="touch-target grid place-items-center rounded-lg p-2 text-steel-400 hover:bg-rose-400/10 hover:text-rose-200 disabled:opacity-50"
                          aria-label={`Remove ${cert.title}`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {cert.notes && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-steel-300">{cert.notes}</p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-steel-300/12 pt-4">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-steel-400">
                    <Link2 size={14} className="shrink-0 text-accent-300" aria-hidden="true" />
                    <span className="max-w-xs truncate sm:max-w-md">{cert.driveUrl}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {safeLink && (
                      <a
                        href={cert.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary py-2 text-xs"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        Open Drive link
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost py-2 text-xs"
                      onClick={() => copyLink(cert)}
                    >
                      {copiedId === cert._id ? (
                        <>
                          <Check size={14} className="text-emerald-300" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} aria-hidden="true" />
                          Copy link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost py-2 text-xs"
                      aria-expanded={commentsOpen}
                      onClick={() =>
                        setExpandedComments((current) => ({ ...current, [cert._id]: !current[cert._id] }))
                      }
                    >
                      <MessageSquare size={14} aria-hidden="true" />
                      Comments <span className="tabular-nums">({commentCount})</span>
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {commentsOpen && (
                    <PanelReveal key={`comments-${cert._id}`} className="mt-4 border-t border-steel-300/12 pt-4">
                      {commentCount === 0 ? (
                        <p className="text-xs text-steel-400">No comments on this certificate yet.</p>
                      ) : (
                        <ul className="mb-3 space-y-2">
                          {cert.comments.map((comment) => {
                            const canDeleteComment =
                              access.isLead || comment.author?._id === user?._id;
                            return (
                              <li
                                key={comment._id}
                                className="flex items-start justify-between gap-3 rounded-xl border border-steel-300/12 bg-graphite-950/60 px-3.5 py-2.5"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-steel-200">
                                    {comment.authorName}
                                    <span className="ml-2 font-normal text-steel-500">
                                      {formatDateTime(comment.createdAt)}
                                    </span>
                                  </p>
                                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-steel-300">
                                    {comment.text}
                                  </p>
                                </div>
                                {canDeleteComment && (
                                  <button
                                    type="button"
                                    disabled={busyCertId === cert._id}
                                    onClick={() => deleteComment(cert._id, comment._id)}
                                    className="rounded-md p-1.5 text-steel-400 hover:bg-rose-400/10 hover:text-rose-200"
                                    aria-label={`Delete comment by ${comment.authorName}`}
                                  >
                                    <Trash2 size={13} aria-hidden="true" />
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {access.canComment ? (
                        <form
                          onSubmit={(event) => postComment(event, cert._id)}
                          className="mt-3 flex flex-wrap gap-2"
                        >
                          <label className="sr-only" htmlFor={`cert-comment-${cert._id}`}>
                            Add a comment on {cert.title}
                          </label>
                          <input
                            id={`cert-comment-${cert._id}`}
                            maxLength={1000}
                            className="input-metal min-w-0 flex-1 py-2 text-sm"
                            value={commentDrafts[cert._id] || ''}
                            onChange={(event) =>
                              setCommentDrafts((current) => ({
                                ...current,
                                [cert._id]: event.target.value,
                              }))
                            }
                            placeholder="Write a comment…"
                          />
                          <button
                            type="submit"
                            className="btn btn-primary py-2 text-xs"
                            disabled={busyCertId === cert._id || !(commentDrafts[cert._id] || '').trim()}
                          >
                            {busyCertId === cert._id ? (
                              <LoadingPillars size="sm" inline />
                            ) : (
                              <Send size={14} aria-hidden="true" />
                            )}
                            Comment
                          </button>
                        </form>
                      ) : (
                        <p className="mt-2 text-xs text-steel-400">
                          You currently have View access. Ask your project lead for Comment or Edit access to post notes.
                        </p>
                      )}
                    </PanelReveal>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </section>
      )}

      {dialog}
    </WorkspaceLayout>
  );
}
