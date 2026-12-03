import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { storeUtmAttribution } from '../utils/attribution.js';

export default function CookieConsent() {
  const [consent, setConsent] = useState(() =>
    document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith('launchpad_consent='))
      ?.split('=')[1] || ''
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (consent === 'all') storeUtmAttribution(window.location.search);
  }, [consent, pathname]);

  useEffect(() => {
    const reopen = () => setSettingsOpen(true);
    window.addEventListener('launchpad:cookie-settings', reopen);
    return () => window.removeEventListener('launchpad:cookie-settings', reopen);
  }, []);

  const saveConsent = (choice) => {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `launchpad_consent=${choice}; Max-Age=15552000; Path=/; SameSite=Lax${secure}`;
    if (choice !== 'all') localStorage.removeItem('launchpad_utm');
    setConsent(choice);
    setSettingsOpen(false);
  };

  if (consent && !settingsOpen) return null;

  return (
    <section
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-2xl border border-accent-300/30 bg-graphite-900 p-4 shadow-2xl sm:inset-x-5 sm:bottom-5 sm:p-5"
      aria-labelledby="cookie-consent-title"
      role="region"
      aria-label="Cookie preferences"
    >
      <div className="flex items-start gap-3">
        <Cookie className="mt-1 shrink-0 text-accent-300" size={20} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h2 id="cookie-consent-title" className="font-display text-lg font-semibold text-steel-100">
              Your privacy, your call.
            </h2>
            {consent && (
              <button
                type="button"
                className="touch-target grid size-10 shrink-0 place-items-center rounded-lg text-steel-300 hover:bg-steel-300/10"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close cookie settings"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="mt-1 text-sm leading-5 text-steel-300">
            Essential storage keeps sign-in working. If you allow it, LaunchPad saves first-touch
            UTM campaign tags with signup attribution for up to six months. We do not load an
            advertising tracker.
          </p>
          <p className="mt-2 text-xs text-steel-400">
            Read our <Link to="/privacy" className="underline underline-offset-4 hover:text-accent-200">privacy details</Link>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => saveConsent('all')}>
              Allow attribution
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => saveConsent('necessary')}>
              Essential only
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
