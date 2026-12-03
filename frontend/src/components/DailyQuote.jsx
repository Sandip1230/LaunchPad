import { useEffect, useState } from 'react';
import { getDailyQuote } from '../utils/dailyQuote.js';

export default function DailyQuote({ user }) {
  const [today, setToday] = useState(() => new Date());
  const quote = getDailyQuote(user, today);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = window.setTimeout(
      () => setToday(new Date()),
      Math.max(1, nextMidnight.getTime() - now.getTime())
    );

    return () => window.clearTimeout(timer);
  }, [today]);

  return (
    <section
      aria-label={`Daily thought for ${quote.roleLabel}`}
      className="metal-card mb-6 p-5 sm:p-6"
    >
      <p className="text-sm font-semibold text-accent-200">A thought for your role today</p>
      <blockquote className="mt-2 max-w-3xl font-display text-lg leading-relaxed text-steel-100 sm:text-xl">
        “{quote.text}”
      </blockquote>
      <p className="mt-3 text-xs text-steel-400">For the {quote.roleLabel} · LaunchPad</p>
    </section>
  );
}
