import { useState } from 'react';
import {
  Activity,
  Award,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Flag,
  FolderKanban,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function SidebarItem({ to, label, icon: Icon, active, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-graphite-950 ${
        active
          ? 'border-accent-300/30 bg-accent-600/20 text-accent-100'
          : 'border-transparent text-steel-300 hover:border-steel-300/15 hover:bg-steel-300/[0.06] hover:text-steel-100'
      }`}
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-lg border transition-colors ${
          active
            ? 'accent-bg border-accent-200/60 text-white shadow-sm'
            : 'border-steel-300/15 bg-steel-300/[0.06] text-steel-400 group-hover:text-accent-200'
        }`}
      >
        <Icon size={17} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {active && <span className="size-1.5 rounded-full bg-accent-200" aria-hidden="true" />}
    </Link>
  );
}

export default function WorkspaceSidebar() {
  const { user, isWorkspaceOwner, canManageProject, activeProject } = useAuth();
  const { pathname, hash } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const home = canManageProject ? '/admin' : '/dashboard';
  const closeMenu = () => setMobileOpen(false);

  return (
    <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls="workspace-sidebar"
        onClick={() => setMobileOpen((open) => !open)}
        className="metal-card flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-steel-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 lg:hidden"
      >
        <span className="flex items-center gap-3">
          <Menu size={18} className="text-accent-300" aria-hidden="true" />
          Workspace menu
        </span>
        <ChevronDown
          size={17}
          className={`text-steel-300 transition-transform ${mobileOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <aside
        id="workspace-sidebar"
        className={`${mobileOpen ? 'mt-3 block' : 'hidden'} max-h-[calc(100vh-7rem)] overflow-y-auto lg:mt-0 lg:block`}
        aria-label="Workspace sidebar"
      >
        <div className="metal-card overflow-hidden border-steel-200/25 p-3 sm:p-4">
          <div className="flex items-center gap-3 border-b border-steel-300/15 px-2 pb-4 pt-2">
            <img src="/favicon.svg" alt="" className="size-11 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base font-semibold text-steel-100">Workspace</p>
              <p className="mt-0.5 truncate text-xs text-steel-400">
                {canManageProject ? 'Project administration' : 'Member tools'}
              </p>
            </div>
          </div>

          <nav aria-label="Workspace navigation" className="mt-4 space-y-5">
            <div>
              <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-steel-500">
                Workspace
              </p>
              <div className="space-y-1">
                <SidebarItem
                  to={home}
                  label="Overview"
                  icon={LayoutDashboard}
                  active={pathname === home && !hash}
                  onClick={closeMenu}
                />
                <SidebarItem
                  to="/tasks"
                  label="Tasks"
                  icon={ClipboardList}
                  active={pathname === '/tasks'}
                  onClick={closeMenu}
                />
                <SidebarItem
                  to="/milestones"
                  label="Milestones"
                  icon={Flag}
                  active={pathname === '/milestones'}
                  onClick={closeMenu}
                />
                <SidebarItem
                  to="/calendar"
                  label="Calendar"
                  icon={CalendarDays}
                  active={pathname === '/calendar'}
                  onClick={closeMenu}
                />
              </div>
            </div>

            <div>
              <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-steel-500">
                Team
              </p>
              <div className="space-y-1">
                <SidebarItem
                  to="/activity"
                  label="Activity"
                  icon={Activity}
                  active={pathname === '/activity'}
                  onClick={closeMenu}
                />
                <SidebarItem
                  to="/announcements"
                  label="Announcements"
                  icon={Megaphone}
                  active={pathname === '/announcements'}
                  onClick={closeMenu}
                />
                <SidebarItem
                  to="/certifications"
                  label="Certifications"
                  icon={Award}
                  active={pathname === '/certifications'}
                  onClick={closeMenu}
                />
              </div>
            </div>

            <div>
              <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-steel-500">
                {isWorkspaceOwner ? 'Administration' : canManageProject ? 'Project lead' : 'Account'}
              </p>
              {canManageProject && (
                <SidebarItem
                  to="/projects"
                  label={isWorkspaceOwner ? 'Projects' : 'Project settings'}
                  icon={FolderKanban}
                  active={pathname === '/projects'}
                  onClick={closeMenu}
                />
              )}
              <SidebarItem
                to={canManageProject ? '/admin#roster' : '/dashboard#profile'}
                label={canManageProject ? 'Team members' : 'My profile'}
                icon={canManageProject ? UsersRound : UserRound}
                active={
                  canManageProject
                    ? pathname === '/admin' && hash === '#roster'
                    : pathname === '/dashboard' && hash === '#profile'
                }
                onClick={closeMenu}
              />
            </div>
          </nav>

          {activeProject && (
            <Link
              to="/contact-lead"
              onClick={closeMenu}
              aria-current={pathname === '/contact-lead' ? 'page' : undefined}
              className={`mt-4 flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 ${
                pathname === '/contact-lead'
                  ? 'border-accent-300/45 bg-accent-600/25 text-accent-100'
                  : 'border-accent-300/20 bg-accent-400/[0.06] text-accent-100 hover:bg-accent-400/[0.12]'
              }`}
            >
              <Mail size={17} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">Contact project lead</span>
              {pathname === '/contact-lead' && (
                <span className="size-1.5 rounded-full bg-accent-200" aria-hidden="true" />
              )}
            </Link>
          )}

          <div className="mt-5 flex min-w-0 items-center gap-3 border-t border-steel-300/15 px-2 pt-4">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-steel-300/20 bg-graphite-800 text-xs font-semibold text-steel-100"
            >
              {(user?.name || 'M')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join('')}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-steel-100">{user?.name}</p>
              <p className="mt-0.5 text-xs text-steel-400">
                {canManageProject ? 'Project lead' : 'Member'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
