const leadershipDesignation = /\b(?:co-?lead|lead|coordinator|manager|founder|owner|mentor)\b/i;
const seniorDesignation = /\b(?:senior|principal|staff|expert|architect|specialist|distinguished)\b/i;
const juniorDesignation = /\b(?:junior|associate|trainee|intern)\b/i;

export const getDesignationRank = (post = '') => {
  const normalized = post.trim();
  if (!normalized || normalized.toLowerCase() === 'unassigned') return 6;
  if (normalized.toLowerCase() === 'lead') return 0;
  if (normalized.toLowerCase() === 'co-lead') return 1;
  if (leadershipDesignation.test(normalized)) return 2;
  if (juniorDesignation.test(normalized)) return 5;
  if (seniorDesignation.test(normalized)) return 3;
  return 4;
};

export const sortTeamMembers = (members) =>
  [...members].sort((a, b) => {
    const rankDifference = getDesignationRank(a.post) - getDesignationRank(b.post);
    if (rankDifference) return rankDifference;
    const designationDifference = (a.post || '').localeCompare(b.post || '', undefined, {
      sensitivity: 'base',
    });
    return designationDifference || a.name.localeCompare(b.name);
  });
