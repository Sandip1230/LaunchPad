import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UsersRound,
} from 'lucide-react';
import api from '../api/axios.js';
import ProjectTeam from '../components/ProjectTeam.jsx';
import DailyQuote from '../components/DailyQuote.jsx';
import ProfilePhotoSettings from '../components/ProfilePhotoSettings.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useConfirmation from '../components/useConfirmation.jsx';
import { photoUrl } from '../utils/photoUrl.js';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

function AdditionalDesignationEditor({ member, posts, saving, onSave }) {
  const [selected, setSelected] = useState(member.additionalDesignations || []);
  const choices = posts.filter(
    (post) => post !== member.post && post !== 'Lead' && post !== 'Unassigned'
  );
  const changed =
    selected.length !== (member.additionalDesignations || []).length ||
    selected.some((post) => !member.additionalDesignations?.includes(post));

  return (
    <details className="min-w-0 rounded-lg border border-steel-300/15 p-3">
      <summary className="block min-h-10 cursor-pointer break-words py-2 text-sm font-medium text-steel-200">
        Additional roles ({selected.length})
      </summary>
      <fieldset className="mt-2 grid min-w-0 max-h-48 grid-cols-1 gap-1 overflow-y-auto overscroll-contain">
        <legend className="sr-only">Additional designations for {member.name}</legend>
        {choices.map((post) => (
          <label key={post} className="flex min-h-10 min-w-0 items-center gap-2 rounded-md px-2 py-1 text-xs leading-4 text-steel-300 hover:bg-steel-300/[0.06]">
            <input
              type="checkbox"
              checked={selected.includes(post)}
              disabled={saving}
              onChange={(event) => setSelected((current) =>
                event.target.checked
                  ? [...current, post]
                  : current.filter((item) => item !== post)
              )}
              className="size-4 shrink-0 accent-amber-400"
            />
            <span className="min-w-0 flex-1 break-words">{post}</span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="btn btn-ghost mt-3 min-h-10 px-3 py-2 text-xs"
        disabled={!changed || saving}
        onClick={() => onSave(member, selected)}
      >
        {saving ? 'Saving…' : 'Save additional roles'}
      </button>
    </details>
  );
}

export default function AdminDashboard() {
  const { user, updateUser, activeProjectId, activeProject } = useAuth();
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [rosterProjectId, setRosterProjectId] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const { confirm, dialog } = useConfirmation();

  const loadRoster = useCallback(async () => {
    try {
      const [usersResponse, postsResponse] = await Promise.all([
        api.get('/users', { headers: { 'X-Project-Id': activeProjectId } }),
        api.get('/users/posts', { headers: { 'X-Project-Id': activeProjectId } }),
      ]);
      const nextUsers = usersResponse.data.users;
      const nextPosts = postsResponse.data.posts;

      if (!Array.isArray(nextUsers) || !Array.isArray(nextPosts)) {
        throw new Error('The server returned an unexpected roster response.');
      }

      setLoadError('');
      setUsers(nextUsers);
      setPosts(nextPosts);
      setRosterProjectId(activeProjectId);
    } catch (error) {
      setUsers([]);
      setPosts([]);
      setRosterProjectId(activeProjectId);
      setLoadError(getErrorMessage(error, 'Could not load the team roster.'));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    loadRoster();
    const refreshInterval = window.setInterval(loadRoster, 10_000);
    return () => window.clearInterval(refreshInterval);
  }, [loadRoster]);

  const refreshRoster = async () => {
    setRefreshing(true);
    try {
      await loadRoster();
    } finally {
      setRefreshing(false);
    }
  };

  const members = useMemo(() => users.filter((member) => member.role === 'member'), [users]);
  const visibleMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return members.filter((member) => {
      const matchesQuery =
        !normalizedQuery ||
        [member.name, member.email, member.post]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesStatus =
        statusFilter === 'all' ||
        (member.isProjectMember &&
          (statusFilter === 'active' ? member.isActive : !member.isActive));

      return matchesQuery && matchesStatus;
    });
  }, [members, query, statusFilter]);

  const updateMember = async (memberId, request, successMessage) => {
    setBusyId(memberId);
    setActionError('');
    setNotice('');

    try {
      const response = await request();
      if (!response?.data?.user) {
        throw new Error('The server did not return the updated member.');
      }
      setUsers((currentUsers) =>
        currentUsers.map((member) =>
          member._id === memberId ? { ...member, ...response.data.user } : member
        )
      );
      setNotice(successMessage);
    } catch (error) {
      setActionError(getErrorMessage(error, 'The change could not be saved. Try again.'));
    } finally {
      setBusyId(null);
    }
  };

  const handlePostChange = (member, post) => {
    if (post === member.post) return;
    updateMember(
      member._id,
      () => api.patch(`/users/${member._id}/post`, { post }),
      `${member.name}'s designation was updated.`
    );
  };

  const handleAdditionalDesignations = (member, additionalDesignations) => {
    if (!member.isProjectMember) return;
    updateMember(
      member._id,
      () => api.patch(`/users/${member._id}/designations`, { additionalDesignations }),
      `${member.name}'s additional designations were updated.`
    );
  };

  const handleStatusToggle = (member) => {
    const nextStatus = !member.isActive;
    updateMember(
      member._id,
      () => api.patch(`/users/${member._id}/status`, { isActive: nextStatus }),
      `${member.name}'s project access is now ${nextStatus ? 'active' : 'paused'}.`
    );
  };

  const handleDelete = async (member) => {
    const confirmed = await confirm({
      title: 'Remove this project member?',
      message: `${member.name} will lose access to this project, but their account and other project memberships will remain.`,
      confirmLabel: 'Remove member',
    });
    if (!confirmed) return;

    setBusyId(member._id);
    setActionError('');
    setNotice('');

    try {
      await api.delete(`/users/${member._id}`);
      setUsers((currentUsers) =>
        user?.role === 'admin'
          ? currentUsers.map((item) => item._id === member._id
            ? { ...item, post: 'Unassigned', additionalDesignations: [], isProjectMember: false, isActive: false }
            : item)
          : currentUsers.filter((item) => item._id !== member._id)
      );
      setNotice(`${member.name} was removed from the team.`);
    } catch (error) {
      setActionError(getErrorMessage(error, 'The member could not be removed. Try again.'));
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = members.filter((member) => member.isActive).length;
  const rosterLoading = loading || rosterProjectId !== activeProjectId;
  const unassignedCount = members.filter(
    (member) => !member.post || member.post === 'Unassigned'
  ).length;

  return (
    <WorkspaceLayout>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
              Team administration
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">
              Manage member designations and account access from one place.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-accent-400/25 bg-accent-400/[0.08] px-3.5 py-2 text-sm text-accent-200 sm:inline-flex">
              <ShieldCheck size={16} aria-hidden="true" />
              Project lead
            </span>
            <button
              type="button"
              onClick={refreshRoster}
              disabled={refreshing || rosterLoading}
              className="btn btn-ghost"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </div>

        <section
          aria-label="Team summary"
          className="mb-6 flex flex-wrap items-center gap-x-7 gap-y-3 border-y border-steel-300/15 py-4 text-sm"
        >
          <p className="text-steel-300">
          <span className="font-semibold tabular-nums text-steel-100">{members.filter((member) => member.isProjectMember).length}</span>{' '}
          assigned · {members.length} registered
          </p>
          <p className="text-steel-300">
            <span className="font-semibold tabular-nums text-emerald-200">{activeCount}</span>{' '}
            active
          </p>
          <p className="text-steel-300">
            <span className="font-semibold tabular-nums text-accent-200">{unassignedCount}</span>{' '}
            awaiting a designation
          </p>
          <p className="ml-auto text-steel-400">Signed in as {user?.name}</p>
        </section>

        <DailyQuote user={{ ...user, post: activeProject?.primaryDesignation || user?.post }} />

        <section
          aria-label="Your profile photo"
          className="mb-6 flex flex-wrap items-center justify-between gap-4 border-y border-steel-300/15 py-4"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-steel-100">Your profile photo</h2>
            <p className="mt-1 text-sm text-steel-300">This photo appears on your team roster and profile.</p>
          </div>
          <ProfilePhotoSettings user={user} onPhotoUpdated={(photo) => updateUser({ photo })} />
        </section>

        <ProjectTeam />

        {actionError && (
          <div
            className="mb-5 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100"
            role="alert"
          >
            {actionError}
          </div>
        )}
        {notice && (
          <div
            className="mb-5 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100"
            role="status"
            aria-live="polite"
          >
            {notice}
          </div>
        )}
        {loadError && (
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/25 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100"
            role="alert"
          >
            <span>{loadError}</span>
            <button
              type="button"
              className="font-semibold underline decoration-rose-200/50 underline-offset-4 hover:text-white"
              onClick={refreshRoster}
            >
              Retry
            </button>
          </div>
        )}

        <section className="metal-card p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(14rem,1fr)_12rem]">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-steel-200">Search members</span>
              <span className="relative block">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-steel-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, email, or designation"
                  className="input-metal pl-10"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-steel-200">Account status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="input-metal"
              >
                <option value="all">All accounts</option>
                <option value="active">Active</option>
                <option value="inactive">Paused</option>
              </select>
            </label>
          </div>
        </section>

        <section
          id="roster"
          aria-labelledby="roster-heading"
          className="metal-card mt-5 scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-300/15 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl border border-steel-300/20 bg-graphite-800 text-accent-200">
                <UsersRound size={19} aria-hidden="true" />
              </div>
              <div>
                <h2 id="roster-heading" className="font-display text-lg font-semibold text-steel-100">
                  Member roster
                </h2>
                <p className="text-sm text-steel-400">
                  Showing {visibleMembers.length} of {members.length} · updates every 10 seconds
                </p>
              </div>
            </div>
            {busyId && (
              <span className="inline-flex items-center gap-2 text-sm text-steel-300" role="status">
                <LoaderCircle size={16} className="animate-spin text-accent-300" aria-hidden="true" />
                Saving change…
              </span>
            )}
          </div>

          {rosterLoading ? (
            <div className="grid min-h-56 place-items-center px-5 py-12 text-steel-300" role="status">
              <span className="inline-flex items-center gap-3">
                <LoaderCircle size={20} className="animate-spin text-accent-300" aria-hidden="true" />
                Loading member roster…
              </span>
            </div>
          ) : members.length === 0 && !loadError ? (
            <div className="px-5 py-14 text-center sm:px-8">
              <UsersRound size={28} className="mx-auto text-steel-400" aria-hidden="true" />
              <h3 className="mt-4 font-semibold text-steel-100">No members yet</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-steel-400">
                Member accounts will appear here after they register.
              </p>
            </div>
          ) : !loadError || members.length > 0 ? (
            visibleMembers.length === 0 ? (
              <div className="px-5 py-14 text-center sm:px-8">
                <h3 className="font-semibold text-steel-100">No matching members</h3>
                <p className="mt-2 text-sm text-steel-400">
                  Adjust the search or status filter to see more of your team.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-steel-300/10 xl:hidden">
                  {visibleMembers.map((member) => (
                    <article key={member._id} className="space-y-3 px-4 py-4 sm:px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {member.photo ? (
                            <img src={photoUrl(member.photo)} alt="" className="size-10 shrink-0 rounded-xl border border-steel-300/20 object-cover" />
                          ) : (
                            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl border border-steel-300/20 bg-graphite-800 text-xs font-semibold text-steel-100">
                              {getInitials(member.name)}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-steel-100">
                              {member.name}
                            </span>
                            <span className="block truncate text-sm text-steel-400">
                              {member.email}
                            </span>
                          </span>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${
                            !member.isProjectMember
                              ? 'border-steel-300/20 bg-steel-300/[0.05] text-steel-300'
                              : member.isActive
                                ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-200'
                                : 'border-rose-300/25 bg-rose-400/[0.08] text-rose-200'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full ${
                              !member.isProjectMember
                                ? 'bg-steel-400'
                                : member.isActive ? 'bg-emerald-300' : 'bg-rose-300'
                            }`}
                          />
                          {!member.isProjectMember ? 'Not assigned' : member.isActive ? 'Active' : 'Paused'}
                        </span>
                      </div>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-medium text-steel-400">
                          Designation
                        </span>
                        <select
                          value={member.post || 'Unassigned'}
                          onChange={(event) => handlePostChange(member, event.target.value)}
                          disabled={busyId !== null}
                          className="input-metal py-2 text-sm disabled:cursor-wait"
                          aria-label={`Designation for ${member.name}`}
                        >
                          {posts.filter((post) => member._id === activeProject?.lead?._id ? post === 'Lead' : post !== 'Lead').map((post) => (
                            <option key={post} value={post}>{post}</option>
                          ))}
                        </select>
                      </label>

                      {member.isProjectMember && (
                        <AdditionalDesignationEditor
                          key={`${member._id}-${(member.additionalDesignations || []).join('|')}`}
                          member={member}
                          posts={posts}
                          saving={busyId === member._id}
                          onSave={handleAdditionalDesignations}
                        />
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        {member.isProjectMember && <button
                          type="button"
                          onClick={() => handleStatusToggle(member)}
                          disabled={busyId !== null}
                          className="btn btn-ghost w-full px-2 py-2 text-xs disabled:cursor-wait"
                          aria-label={`${member.isActive ? 'Pause' : 'Activate'} ${member.name}'s project access`}
                        >
                          {member.isActive ? 'Pause access' : 'Activate'}
                        </button>}
                        {member.isProjectMember && <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          disabled={busyId !== null}
                          className="btn btn-ghost w-full border-rose-300/20 px-2 py-2 text-xs text-rose-200 hover:border-rose-300/50 hover:text-rose-100 disabled:cursor-wait"
                          aria-label={`Remove ${member.name}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Remove
                        </button>}
                      </div>
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-steel-300/15 text-xs uppercase tracking-[0.12em] text-steel-400">
                      <th scope="col" className="px-5 py-3 font-medium sm:px-6">Member</th>
                      <th scope="col" className="px-4 py-3 font-medium">Designation</th>
                      <th scope="col" className="px-4 py-3 font-medium">Additional roles</th>
                      <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium sm:px-6">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMembers.map((member) => (
                      <tr
                        key={member._id}
                        className="border-b border-steel-300/10 last:border-b-0 hover:bg-white/[0.025]"
                      >
                        <th scope="row" className="px-5 py-4 font-normal sm:px-6">
                          <div className="flex min-w-56 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="grid size-10 shrink-0 place-items-center rounded-xl border border-steel-300/20 bg-graphite-800 text-xs font-semibold text-steel-100"
                            >
                              {getInitials(member.name)}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-steel-100">
                                {member.name}
                              </span>
                              <span className="mt-0.5 block truncate text-sm text-steel-400">
                                {member.email}
                              </span>
                            </span>
                          </div>
                        </th>
                        <td className="px-4 py-4">
                          <label className="sr-only" htmlFor={`post-${member._id}`}>
                            Designation for {member.name}
                          </label>
                          <select
                            id={`post-${member._id}`}
                            value={member.post || 'Unassigned'}
                            onChange={(event) => handlePostChange(member, event.target.value)}
                            disabled={busyId !== null}
                            className="input-metal min-w-48 py-2 text-sm disabled:cursor-wait"
                          >
                            {posts.filter((post) => member._id === activeProject?.lead?._id ? post === 'Lead' : post !== 'Lead').map((post) => (
                              <option key={post} value={post}>{post}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-4">
                          {member.isProjectMember && (
                            <AdditionalDesignationEditor
                              key={`${member._id}-${(member.additionalDesignations || []).join('|')}`}
                              member={member}
                              posts={posts}
                              saving={busyId === member._id}
                              onSave={handleAdditionalDesignations}
                            />
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${
                              !member.isProjectMember
                                ? 'border-steel-300/20 bg-steel-300/[0.05] text-steel-300'
                                : member.isActive
                                  ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-200'
                                  : 'border-rose-300/25 bg-rose-400/[0.08] text-rose-200'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${
                                !member.isProjectMember
                                  ? 'bg-steel-400'
                                  : member.isActive ? 'bg-emerald-300' : 'bg-rose-300'
                              }`}
                            />
                            {!member.isProjectMember ? 'Not assigned' : member.isActive ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right sm:px-6">
                          <div className="inline-flex items-center justify-end gap-2">
                            {member.isProjectMember && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStatusToggle(member)}
                                  disabled={busyId !== null}
                                  className="btn btn-ghost px-3 py-2 text-xs disabled:cursor-wait"
                                  aria-label={`${member.isActive ? 'Pause' : 'Activate'} ${member.name}'s account`}
                                >
                                  {member.isActive ? 'Pause access' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(member)}
                                  disabled={busyId !== null}
                                  className="btn btn-ghost border-rose-300/20 px-3 py-2 text-xs text-rose-200 hover:border-rose-300/50 hover:text-rose-100 disabled:cursor-wait"
                                  aria-label={`Remove ${member.name}`}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                  Remove
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )
          ) : (
            <div className="px-5 py-14 text-center sm:px-8">
              <h3 className="font-semibold text-steel-100">Roster unavailable</h3>
              <p className="mt-2 text-sm text-steel-400">
                Retry after confirming the API is running and your admin session is valid.
              </p>
            </div>
          )}
        </section>
        {dialog}
    </WorkspaceLayout>
  );
}
