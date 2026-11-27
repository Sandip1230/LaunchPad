import { BriefcaseBusiness, CircleUserRound, ShieldCheck, UserRound } from 'lucide-react';
import Footer from '../components/Footer.jsx';
import Navbar from '../components/Navbar.jsx';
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
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-7 lg:pt-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">
              Your team profile and current assignment, all in one place.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-steel-300/20 bg-steel-300/[0.06] px-3.5 py-2 text-sm text-steel-200">
            <CircleUserRound size={16} className="text-gold-300" aria-hidden="true" />
            Member workspace
          </div>
        </div>

        <section
          aria-label="Member profile and assignment"
          className="metal-card p-6 sm:p-8 lg:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
            <div className="flex min-w-0 items-start gap-4 sm:gap-5">
              <div
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-2xl border border-gold-300/30 bg-[linear-gradient(145deg,rgba(246,231,173,0.24),rgba(22,38,79,0.82))] text-lg font-semibold text-gold-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_-16px_rgba(228,191,74,0.9)] sm:size-16"
              >
                {getInitials(name)}
              </div>
              <div className="min-w-0 pt-1">
                <p className="text-sm font-medium text-steel-300">Your LaunchPad profile</p>
                <h2 className="mt-1 break-words font-display text-2xl font-semibold text-steel-100 sm:text-3xl">
                  {name}
                </h2>
                <p className="mt-1 break-all text-sm text-steel-300">{user?.email}</p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/[0.08] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-200">
                  <UserRound size={14} aria-hidden="true" />
                  Member
                </span>
              </div>
            </div>

            <div className="grid gap-0 border-t border-steel-300/15 pt-5 sm:grid-cols-2 sm:gap-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div className="pb-5 sm:pb-0">
                <div className="flex items-center gap-2 text-sm font-medium text-steel-300">
                  <ShieldCheck size={16} className="text-gold-300" aria-hidden="true" />
                  Designation
                </div>
                <p className="mt-2 text-lg font-semibold text-steel-100">{designation}</p>
                {designation === 'Not assigned yet' && (
                  <p className="mt-1 text-sm leading-5 text-steel-400">
                    Your team admin can assign a role when your responsibilities are set.
                  </p>
                )}
              </div>

              <div className="border-t border-steel-300/15 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <div className="flex items-center gap-2 text-sm font-medium text-steel-300">
                  <BriefcaseBusiness size={16} className="text-gold-300" aria-hidden="true" />
                  Current project
                </div>
                <p className="mt-2 text-lg font-semibold text-steel-100">
                  {project || 'No project assigned'}
                </p>
                <p className="mt-1 text-sm leading-5 text-steel-400">
                  {project
                    ? 'Your current team project.'
                    : 'Your project will appear here once your team admin assigns one.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-steel-300/15 pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-steel-300">
              <CircleUserRound size={16} className="text-gold-300" aria-hidden="true" />
              Signed in as <span className="font-medium text-steel-100">{user?.email}</span>
            </p>
            <p className="text-steel-400">
              Need a project or designation? Reach out to your team admin.
            </p>
          </div>
        </section>

        <section className="mt-8 border-t border-steel-300/15 pt-6">
          <h2 className="font-display text-xl font-semibold text-steel-100">Your team workspace</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-steel-300">
            This dashboard is connected to your LaunchPad account. Learning resources and team
            activity will appear here as those workspace areas are brought online.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
