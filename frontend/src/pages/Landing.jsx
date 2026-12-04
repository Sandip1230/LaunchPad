import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  CalendarDays,
  ClipboardList,
  Download,
  Flag,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ANDROID_APK_URL =
  'https://github.com/Sandip1230/LaunchPad/releases/latest/download/LaunchPad.apk';

const features = [
  {
    icon: ShieldCheck,
    title: 'A clear team roster',
    text: 'Teammates join their own accounts. The lead assigns designations and manages access.',
  },
  {
    icon: ClipboardList,
    title: 'Work with an owner',
    text: 'Leads assign tasks and due dates; teammates update the status of their own work.',
  },
  {
    icon: Flag,
    title: 'Milestones that matter',
    text: 'Keep shared checkpoints and progress visible as the demo deadline gets closer.',
  },
  {
    icon: CalendarDays,
    title: 'One team calendar',
    text: 'Bring events, milestone dates, and task deadlines into a shared schedule.',
  },
  {
    icon: Megaphone,
    title: 'Updates people can find',
    text: 'Publish team announcements and keep a readable record of what changed.',
  },
  {
    icon: Bell,
    title: 'Useful notifications',
    text: 'Give teammates an inbox for new assignments and important team updates.',
  },
];

const steps = [
  { title: 'The lead signs in', text: 'The configured team lead opens the admin workspace and reviews the roster.' },
  { title: 'Teammates join', text: 'Members join with Google and get added to the workspace roster.' },
  { title: 'Work gets an owner', text: 'The lead assigns a designation and tasks; each teammate tracks their own progress.' },
];

const posts = [
  'Lead',
  'UI/UX Designer',
  'Frontend Developer',
  'Backend Developer',
  'ML Expert',
  'QA Engineer',
];

const shutterSlide = {
  hidden: {
    transform: 'translateX(-28px) scale(0.985)',
    clipPath: 'inset(0% 100% 0% 0% round 12px)',
  },
  show: {
    transform: 'translateX(0px) scale(1)',
    clipPath: 'inset(0% 0% 0% 0% round 0px)',
  },
};

const cardGlide = {
  hidden: {
    transform: 'translateX(28px) scale(0.97)',
    clipPath: 'inset(0% 0% 0% 100% round 16px)',
  },
  show: {
    transform: 'translateX(0px) scale(1)',
    clipPath: 'inset(0% 0% 0% 0% round 16px)',
  },
};

export default function Landing() {
  const { user, canManageProject } = useAuth();
  const reduceMotion = useReducedMotion();
  const home = user ? (canManageProject ? '/admin' : '/dashboard') : '/auth';

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:gap-16">
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          variants={shutterSlide}
          transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
        >
          <h1 className="max-w-3xl font-display text-4xl font-bold leading-tight text-steel-100 sm:text-5xl lg:text-6xl">
            LaunchPad.
            <br />
            <span className="text-accent-200">Build in sync.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-steel-300 sm:text-lg">
            Give your hackathon team one clear place to assign work, track milestones, and keep
            important updates visible—from the first build to the final demo.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={home} className="btn btn-primary btn-lg">
              {user ? 'Open workspace' : 'Join the team'}
            </Link>
            <a href={ANDROID_APK_URL} className="btn btn-ghost btn-lg" rel="noreferrer">
              <Download size={18} aria-hidden="true" />
              Download Android App
            </a>
            <a href="#how" className="btn btn-ghost btn-lg">
              See how it works
            </a>
          </div>
        </motion.div>

        <motion.section
          aria-label="Sample workspace preview"
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          variants={cardGlide}
          transition={{ duration: 0.46, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
          className="metal-card p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-steel-600/50 pb-5">
            <div>
              <p className="text-sm font-medium text-steel-400">Sample workspace</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-steel-100">
                Demo week
              </h2>
            </div>
            <span className="rounded-full border border-accent-300/40 bg-accent-700/25 px-3 py-1 text-xs font-semibold text-accent-200">
              Example
            </span>
          </div>

          <div className="divide-y divide-steel-600/40">
            <div className="flex items-start gap-4 py-4">
              <ClipboardList size={19} className="mt-1 shrink-0 text-accent-200" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-steel-100">Polish the demo flow</p>
                <p className="mt-1 text-sm text-steel-400">Task · assigned by the lead</p>
              </div>
              <span className="ml-auto shrink-0 text-sm text-steel-300">In progress</span>
            </div>
            <div className="flex items-start gap-4 py-4">
              <Flag size={19} className="mt-1 shrink-0 text-accent-200" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-steel-100">Feature freeze</p>
                <p className="mt-1 text-sm text-steel-400">Milestone · Friday</p>
              </div>
            </div>
            <div className="flex items-start gap-4 pt-4">
              <Megaphone size={19} className="mt-1 shrink-0 text-accent-200" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-steel-100">Build night at 6</p>
                <p className="mt-1 text-sm text-steel-400">Announcement · shared with the team</p>
              </div>
            </div>
          </div>
        </motion.section>
      </section>

      <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">
            The work stays clear.
          </h2>
          <p className="mt-4 text-base leading-7 text-steel-300">
            A practical workspace for the things your team needs to coordinate during a sprint.
          </p>
        </div>

        <div className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title} className="border-t border-steel-600/60 py-6">
              <div className="flex items-center gap-3">
                <Icon size={19} className="shrink-0 text-accent-200" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-steel-100">{title}</h3>
              </div>
              <p className="mt-3 max-w-prose text-sm leading-6 text-steel-300">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">
          A simple team rhythm.
        </h2>

        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-accent-400/60 pt-5">
              <p className="text-sm font-semibold text-accent-200">Step {index + 1}</p>
              <h3 className="mt-3 text-xl font-semibold text-steel-100">{step.title}</h3>
              <p className="mt-2 max-w-prose text-sm leading-6 text-steel-300">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="roles" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">
          Clear ownership, from day one.
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-steel-300">
          Teammates can join before their responsibilities are set. The lead assigns a designation
          from the roster, then gives each piece of work a clear owner.
        </p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          {posts.map((p) => (
            <span
              key={p}
              className="rounded-full border border-steel-500/50 px-3.5 py-2 text-sm text-steel-200"
            >
              {p}
            </span>
          ))}
        </div>
      </section>

      <section id="questions" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-6 sm:py-16">
        <h2 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">Common questions.</h2>
        <div className="mt-6 divide-y divide-steel-600/50 border-y border-steel-600/50">
          {[
            ['How does my team get started?', 'Sign in with your Google account. The workspace owner or project lead can then add you to a project and assign your designations.'],
            ['Can I work on more than one project?', 'Yes. The same account can be added to multiple project spaces. Choose the active project from the workspace menu.'],
            ['Who can see my project’s work?', 'Project tasks, milestones, events, announcements, and activity are visible only to members of that project and its leads.'],
          ].map(([question, answer]) => (
            <details key={question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-steel-100 marker:hidden">
                {question}
                <span className="text-xl text-accent-200 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-steel-300">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6">
        <div className="border-y border-steel-600/60 py-10 sm:py-12">
          <h2 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">
            Make the next sprint easier to run.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-steel-300">
            Sign in to join your team, or open the lead workspace to start assigning work.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={home} className="btn btn-primary btn-lg">
              {user ? 'Open workspace' : 'Get started'}
            </Link>
            <a href={ANDROID_APK_URL} className="btn btn-ghost btn-lg" rel="noreferrer">
              <Download size={18} aria-hidden="true" />
              Download Android APK
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}