const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-steel-300/10 bg-graphite-950/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-steel-400 sm:flex-row">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="size-5 shrink-0" />
          <span className="font-display tracking-wide text-steel-200">LaunchPad</span>
        </div>
        <p>© {CURRENT_YEAR} LaunchPad. Built for hackathon teams.</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href="https://github.com/Sandip1230/LaunchPad/releases/latest"
            target="_blank"
            rel="noreferrer"
            className="text-xs underline underline-offset-4 transition hover:text-accent-200"
          >
            Android App
          </a>
          <button
            type="button"
            className="text-xs underline underline-offset-4 transition hover:text-accent-200"
            onClick={() => window.dispatchEvent(new Event('launchpad:cookie-settings'))}
          >
            Cookie settings
          </button>
        </div>
      </div>
    </footer>
  );
}