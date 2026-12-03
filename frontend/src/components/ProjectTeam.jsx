import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, UsersRound } from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { photoUrl } from '../utils/photoUrl.js';
import { getDesignationRank, sortTeamMembers } from '../utils/teamHierarchy.js';

const tiers = [
  { label: 'Project lead', className: 'mx-auto max-w-sm', rank: 0 },
  { label: 'Co-leads', className: 'mx-auto max-w-xl', rank: 1 },
  { label: 'Team leadership', className: 'sm:grid-cols-2 lg:grid-cols-3', rank: 2 },
  { label: 'Project team', className: 'sm:grid-cols-2 lg:grid-cols-3', rank: 3 },
];

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

function MemberRow({ member }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const hasPhoto = member.photo && !photoFailed;

  return (
    <li className="group flex min-w-0 items-center gap-3 border-b border-steel-300/12 px-2 py-2 last:border-b-0 transition-colors hover:bg-white/[0.035]">
      {hasPhoto ? (
        <img
          src={photoUrl(member.photo)}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setPhotoFailed(true)}
          className="size-10 shrink-0 rounded-xl border border-steel-300/20 object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="accent-bg grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/30 text-xs font-semibold text-white"
        >
          {getInitials(member.name)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-steel-100">{member.name}</span>
        <span className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="max-w-full truncate rounded-md border border-accent-300/20 bg-accent-400/[0.07] px-1.5 py-0.5 text-[0.65rem] font-medium text-accent-100">
            {member.post && member.post !== 'Unassigned' ? member.post : 'Unassigned'}
          </span>
          {member.additionalDesignations?.length > 0 && (
            <span className="min-w-0 break-words text-[0.65rem] text-steel-400">
              Also {member.additionalDesignations.join(' · ')}
            </span>
          )}
        </span>
      </span>
    </li>
  );
}

export default function ProjectTeam({ currentProject = '' }) {
  const { activeProjectId, user } = useAuth();
  const [members, setMembers] = useState([]);
  const [project, setProject] = useState(currentProject);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTeam = useCallback(async () => {
    try {
      const { data } = await api.get('/workspace/team', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(data.members) || typeof data.project !== 'string') {
        throw new Error('The server returned an invalid project team.');
      }
      setMembers(data.members);
      setProject(data.project);
      setError('');
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not load the project team.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam, user?.photo]);

  const orderedMembers = sortTeamMembers(members);

  return (
    <section aria-labelledby="project-team-heading" className="metal-card mt-3 p-3 sm:p-4">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-accent-300/20 bg-accent-400/[0.07] text-accent-200">
            <UsersRound size={16} aria-hidden="true" />
          </span>
          <div>
            <h2 id="project-team-heading" className="font-display text-base font-semibold text-steel-100">
              Project team
            </h2>
            <p className="text-[0.68rem] text-steel-400">Ordered by project post</p>
          </div>
        </div>
        <span className="max-w-48 truncate rounded-full border border-steel-300/15 bg-steel-300/[0.05] px-2.5 py-1 text-[0.68rem] text-steel-300">
          {project || 'All active members'}
        </span>
      </header>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-300/20 bg-rose-400/[0.06] px-3 py-2 text-sm text-rose-100" role="alert">
          <span>{error}</span>
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => { setLoading(true); loadTeam(); }}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="flex items-center gap-2 py-3 text-sm text-steel-300" role="status">
          <LoaderCircle size={16} className="animate-spin text-accent-300" aria-hidden="true" />
          Loading project team…
        </p>
      ) : orderedMembers.length === 0 ? (
        <p className="py-3 text-sm text-steel-400">No active members are assigned to this project yet.</p>
      ) : (
        <div className="space-y-4" aria-label="Project team hierarchy">
          {tiers.map((tier) => {
            const tierMembers = orderedMembers.filter((member) =>
              tier.rank === 3
                ? getDesignationRank(member.post) >= 3
                : getDesignationRank(member.post) === tier.rank
            );
            if (tierMembers.length === 0) return null;

            return (
              <div key={tier.rank} className="space-y-2">
                <h3 className="flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-steel-400">
                  <span>{tier.label}</span>
                  <span className="tabular-nums text-steel-500">{tierMembers.length}</span>
                </h3>
                <ul className={`grid gap-2 ${tier.className}`}>
                  {tierMembers.map((member) => (
                    <MemberRow key={`${member._id}-${member.photo || ''}`} member={member} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
