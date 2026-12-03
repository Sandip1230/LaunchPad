export const isConfiguredAdminEmail = (email, adminEmail) => {
  if (typeof email !== 'string' || typeof adminEmail !== 'string') return false;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedAdminEmail = adminEmail.trim().toLowerCase();
  return Boolean(normalizedEmail && normalizedAdminEmail && normalizedEmail === normalizedAdminEmail);
};

export const resolveGoogleIdentity = (payload, adminEmail) => {
  if (
    typeof payload?.sub !== 'string' ||
    !payload.sub.trim() ||
    typeof payload.email !== 'string' ||
    !payload.email.trim() ||
    payload.email_verified !== true
  ) {
    const error = new Error('Google must provide a verified email address');
    error.status = 401;
    throw error;
  }

  const email = payload.email.trim().toLowerCase();
  const fallbackName = email.split('@')[0];
  const name =
    typeof payload.name === 'string' ? payload.name.trim() || fallbackName : fallbackName;

  return {
    googleId: payload.sub,
    email,
    name,
    photo: typeof payload.picture === 'string' ? payload.picture : '',
    isAdmin: isConfiguredAdminEmail(email, adminEmail),
  };
};
