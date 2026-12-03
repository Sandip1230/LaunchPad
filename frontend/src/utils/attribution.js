const CONSENT_COOKIE = 'launchpad_consent';
const UTM_STORAGE = 'launchpad_utm';
const ATTRIBUTION_RETENTION_MS = 180 * 24 * 60 * 60 * 1000;

export const parseUtmAttribution = (search) => {
  const params = new URLSearchParams(search);
  return Object.fromEntries(
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
      .map((key) => [key, params.get(key)?.trim().slice(0, 160)])
      .filter(([, value]) => value)
  );
};

const hasAttributionConsent = () =>
  document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=`))
    ?.split('=')[1] === 'all';

export const storeUtmAttribution = (search) => {
  const storedValue = localStorage.getItem(UTM_STORAGE);
  if (storedValue) {
    try {
      const { capturedAt } = JSON.parse(storedValue);
      if (Number.isFinite(capturedAt) && Date.now() - capturedAt < ATTRIBUTION_RETENTION_MS) {
        return;
      }
    } catch {
      // Replace malformed local attribution with a fresh consented value.
    }
    localStorage.removeItem(UTM_STORAGE);
  }

  const attribution = parseUtmAttribution(search);
  if (Object.keys(attribution).length) {
    localStorage.setItem(
      UTM_STORAGE,
      JSON.stringify({ ...attribution, capturedAt: Date.now() })
    );
  }
};

export const getUtmAttribution = () => {
  if (!hasAttributionConsent()) return undefined;
  try {
    const value = JSON.parse(localStorage.getItem(UTM_STORAGE) || '{}');
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !Number.isFinite(value.capturedAt) ||
      Date.now() - value.capturedAt >= ATTRIBUTION_RETENTION_MS ||
      value.capturedAt > Date.now()
    ) {
      localStorage.removeItem(UTM_STORAGE);
      return undefined;
    }
    const { capturedAt: _capturedAt, ...attribution } = value;
    return attribution;
  } catch {
    return undefined;
  }
};
