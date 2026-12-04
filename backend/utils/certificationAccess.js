export const CERTIFICATE_ACCESS_LEVELS = ['view', 'comment', 'edit'];

export const isValidCertificateAccess = (value) =>
  typeof value === 'string' && CERTIFICATE_ACCESS_LEVELS.includes(value);

export const getEffectiveCertificateAccess = ({ isProjectLead, project, membership }) => {
  if (isProjectLead) return 'edit';
  if (membership?.certificateAccess && isValidCertificateAccess(membership.certificateAccess)) {
    return membership.certificateAccess;
  }
  if (project?.certificateDefaultAccess && isValidCertificateAccess(project.certificateDefaultAccess)) {
    return project.certificateDefaultAccess;
  }
  return 'view';
};

export const canCommentCertificates = (level) => level === 'comment' || level === 'edit';

export const canEditCertificates = (level) => level === 'edit';

export const parseCertificateUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
};
