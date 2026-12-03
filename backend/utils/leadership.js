const leadershipDesignation = /\b(?:co-?lead|lead|coordinator|manager|founder|owner|mentor)\b/i;

export const hasLeadershipDesignation = (membership) =>
  [membership?.primaryDesignation, ...(membership?.additionalDesignations || [])].some(
    (designation) => typeof designation === 'string' && leadershipDesignation.test(designation)
  );
