import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ClipboardList,
  Crown,
  GraduationCap,
  Megaphone,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const features = [
  {
    icon: ShieldCheck,
    title: 'Role-based access',
    text: 'Admins assign posts and control who can see and do what across the platform.',
  },
  {
    icon: Crown,
    title: 'Team Pillars',
    text: 'Every designation stands as a pillar with the member’s photo, name and post.',
  },
  {
    icon: GraduationCap,
    title: 'Integrated LMS',
    text: 'Learn together with courses, tracked progress and downloadable certificates.',
  },
  {
    icon: ClipboardList,
    title: 'Admin task board',
    text: 'Tasks are assigned by admins only, then tracked from To Do to Done.',
  },
  {
    icon: Megaphone,
    title: 'Announcements',
    text: 'Broadcast important updates so nobody on the team misses them.',
  },
  {
    icon: Activity,
    title: 'Activity tracking',
    text: 'See the project each member is working on, right now.',
  },
];

const steps = [
  { n: '01', title: 'Admin sets up the team', text: 'Sign in through the admin portal and prepare the workspace.' },
  { n: '02', title: 'Members join', text: 'Teammates register and get their post assigned by an admin.' },
  { n: '03', title: 'Learn, build, track', text: 'Complete courses, pick up tasks and keep the team in sync.' },
];

const posts = [
  'Lead',
  'Co-Lead',
  'Senior UI Developer',
  'Junior UI Developer',
  'Senior Backend Developer',
  'Junior Backend Developer',
  'ML Expert',
  'Junior ML Expert',
  'UI/UX Designer',
  'Mentor',
];

const pillars = [
  { label: 'Sr. UI Dev', initials: 'SU', height: 'h-44' },
  { label: 'Lead', initials: 'LD', height: 'h-60' },
  { label: 'ML Expert', initials: 'ML', height: 'h-36' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

export default function Landing() {
  const { user } = useAuth();
  const home = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/auth';

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ---------- Hero ---------- */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-20 lg:grid-cols-2">
        <motion.div
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.7 }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-400/30 bg-accent-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-accent-300">
            <Rocket size={14} /> Hackathon team hub
          </span>

          <h1 className="mt-6 font-display text-5xl font-black leading-tight sm:text-6xl">
            <span className="accent-text">LaunchPad</span>
            <br />
            <span className="metal-text">Where teams take off.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-steel-300">
            An all-in-one collaboration hub for hackathon teams, with role-based access, an
            integrated LMS and live activity tracking.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link to={home} className="btn btn-primary btn-lg">
              {user ? 'Open dashboard' : 'Get started'}
            </Link>
            <a href="#features" className="btn btn-ghost btn-lg">
              Explore features
            </a>
          </div>
        </motion.div>

        {/* Pillar teaser */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="metal-card float-slow p-8"
        >
          <p className="text-center text-xs font-semibold uppercase tracking-[0.25em] text-steel-400">
            Team Pillars
          </p>
          <div className="flex items-end justify-center gap-6 pt-8">
            {pillars.map((p) => (
              <div key={p.label} className="flex flex-col items-center gap-2">
                <div className="pillar-cap grid h-12 w-12 place-items-center rounded-full text-sm font-bold text-white ring-2 ring-accent-300/60">
                  {p.initials}
                </div>
                <div className={`pillar-body w-16 ${p.height}`} />
                <span className="text-xs text-steel-300">{p.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-7xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">
            <span className="metal-text">Everything your team needs</span>
          </h2>
          <p className="mt-4 text-steel-400">
            One platform for access, learning and day-to-day coordination.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className="metal-card p-7"
            >
              <span className="accent-bg grid h-12 w-12 place-items-center rounded-xl shadow-lg shadow-accent-500/20">
                <Icon size={22} className="text-white" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-steel-100">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-steel-400">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="mx-auto max-w-7xl px-5 py-20">
        <h2 className="text-center font-display text-3xl font-bold sm:text-4xl">
          <span className="metal-text">How it works</span>
        </h2>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="metal-card p-7">
              <span className="accent-text font-display text-4xl font-black">{s.n}</span>
              <h3 className="mt-4 text-lg font-semibold text-steel-100">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-steel-400">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Roles ---------- */}
      <section id="roles" className="mx-auto max-w-4xl px-5 py-20 text-center">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">
          <span className="metal-text">A post for everyone</span>
        </h2>
        <p className="mt-4 text-steel-400">
          Admins assign each member a designation from a dropdown.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {posts.map((p) => (
            <span
              key={p}
              className="rounded-full border border-steel-300/20 bg-white/5 px-4 py-2 text-sm text-steel-200 transition hover:border-accent-400/60 hover:text-accent-300"
            >
              {p}
            </span>
          ))}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="mx-auto max-w-5xl px-5 pb-24">
        <div className="metal-card px-8 py-14 text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">
            <span className="accent-text">Ready for liftoff?</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-steel-300">
            Join your team on LaunchPad and keep everyone aligned from the first commit to the
            final demo.
          </p>
          <Link to={home} className="btn btn-primary btn-lg mt-8">
            {user ? 'Open dashboard' : 'Join LaunchPad'}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}