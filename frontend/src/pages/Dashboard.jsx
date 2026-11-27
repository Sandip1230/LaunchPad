import { BriefcaseBusiness, CircleUserRound, ShieldCheck, UserRound } from 'lucide-react';
import ProjectTeam from '../components/ProjectTeam.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

export default function Dashboard() {
  const { user } = useAuth();
  const name = user?.name?.trim() || 'Member';
  const firstName = name.split(/\s+/)[0];
  const designation = user?.post && user.post !== 'Unassigned' ? user.post : 'Not assigned yet';
  const project = user?.currentProject?.trim();

  return (
    <WorkspaceLayout>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-3xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-steel-300">
              Your team profile and current assignment, all in one place.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-steel-300/20 bg-steel-300/[0.06] px-3 py-1.5 text-xs text-steel-200">
            <CircleUserRound size={16} className="text-accent-300" aria-hidden="true" />
            Member workspace
          </div>
        </div>

        <section
          id="profile"
          aria-label="Member profile and assignment"
          className="metal-card scroll-mt-24 p-4 sm:p-5 lg:p-6"
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
            <div className="flex min-w-0 items-start gap-3">
              <div
                aria-hidden="true"
                className="grid size-12 shrink-0 place-items-center rounded-xl border border-accent-300/40 bg-[linear-gradient(145deg,rgba(200,30,35,0.82),rgba(35,35,37,0.92))] text-base font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-16px_rgba(200,30,35,0.65)]"
              >
                {getInitials(name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-steel-400">Your profile</p>
                <h2 className="mt-0.5 break-words font-display text-xl font-semibold text-steel-100 sm:text-2xl">
                  {name}
                </h2>
                <p className="mt-0.5 break-all text-xs text-steel-400">{user?.email}</p>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-accent-400/25 bg-accent-400/[0.08] px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-accent-200">
                  <UserRound size={14} aria-hidden="true" />
                  Member
                </span>
              </div>
            </div>

            <div className="grid gap-4 border-t border-steel-300/15 pt-4 sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-steel-400">
                  <ShieldCheck size={16} className="text-accent-300" aria-hidden="true" />
                  Designation
                </div>
                <p className="mt-1.5 text-base font-semibold text-steel-100">{designation}</p>
                {designation === 'Not assigned yet' && (
                  <p className="mt-1 text-xs leading-4 text-steel-400">
                    Your team admin can assign a role when your responsibilities are set.
                  </p>
                )}
              </div>

              <div className="border-t border-steel-300/15 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <div className="flex items-center gap-2 text-xs font-medium text-steel-400">
                  <BriefcaseBusiness size={16} className="text-accent-300" aria-hidden="true" />
                  Current project
                </div>
                <p className="mt-1.5 text-base font-semibold text-steel-100">
                  {project || 'No project assigned'}
                </p>
                <p className="mt-1 text-xs leading-4 text-steel-400">
                  {project
                    ? 'Your current team project.'
                    : 'Your project will appear here once your team admin assigns one.'}
                </p>
              </div>
            </div>
          </div>

        </section>
        <ProjectTeam currentProject={project || ''} />
    </WorkspaceLayout>
  );
}
