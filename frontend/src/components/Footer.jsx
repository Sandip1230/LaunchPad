import { Rocket } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-steel-300/10 bg-graphite-950/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-steel-400 sm:flex-row">
        <div className="flex items-center gap-2">
          <Rocket size={16} className="text-accent-400" />
          <span className="font-display tracking-wide text-steel-200">LaunchPad</span>
        </div>
        <p>© {new Date().getFullYear()} LaunchPad. Built for hackathon teams.</p>
      </div>
    </footer>
  );
}