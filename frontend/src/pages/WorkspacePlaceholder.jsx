import { Activity, BookOpenCheck } from 'lucide-react';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';

const sections = {
  learning: {
    title: 'Learning center',
    icon: BookOpenCheck,
    description:
      'A home for your team’s learning materials and LMS progress. Lessons and progress tracking are not connected yet.',
  },
  activity: {
    title: 'Team activity',
    icon: Activity,
    description:
      'A place for team updates and activity tracking. Activity data is not available in the backend yet.',
  },
};

export default function WorkspacePlaceholder({ section }) {
  const { title, icon: Icon, description } = sections[section];

  return (
    <WorkspaceLayout>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300 sm:text-base">
            {description}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/[0.08] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-200">
          <span className="size-1.5 rounded-full bg-gold-300" aria-hidden="true" />
          Planned
        </span>
      </div>

      <section className="metal-card p-6 sm:p-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-steel-200/25 bg-[linear-gradient(145deg,rgba(207,216,232,0.2),rgba(17,31,69,0.95))] text-gold-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_22px_-16px_rgba(0,0,0,0.9)]">
            <Icon size={24} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-steel-100 sm:text-2xl">
              This area is not connected yet.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300">
              Navigation is ready, but there is no {section === 'learning' ? 'learning content' : 'activity feed'} to show yet.
              You can continue using the workspace menu to return to your dashboard.
            </p>
          </div>
        </div>
      </section>
    </WorkspaceLayout>
  );
}
