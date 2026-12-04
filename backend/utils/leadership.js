const leadershipDesignation = /\b(?:co-?lead|lead|coordinator|manager|founder|owner|mentor)\b/i;

export const hasLeadershipDesignation = (membership) =>
  [membership?.primaryDesignation, ...(membership?.additionalDesignations || [])].some(
    (designation) => typeof designation === 'string' && leadershipDesignation.test(designation)
  );

const formatPhoto = (user) =>
  user?.profilePhotoToken ? `/api/profile/photos/${user.profilePhotoToken}` : user?.photo || '';

export const collectProjectLeads = (project, { excludeUserId = null } = {}) => {
  const leadsById = new Map();
  const excluded = excludeUserId ? excludeUserId.toString() : null;
  const primaryLeadId = (project.lead?._id || project.lead)?.toString() || '';
  const ownerId = (project.owner?._id || project.owner)?.toString() || '';

  const upsertLead = (user, { post, additionalDesignations = [], isPrimaryLead = false, priority = 2 }) => {
    if (!user?._id || user.isActive === false) return;
    const id = user._id.toString();
    const existing = leadsById.get(id);
    if (!existing || priority < existing.priority) {
      leadsById.set(id, {
        _id: user._id,
        name: user.name || 'Project Lead',
        email: user.email || '',
        photo: formatPhoto(user),
        post: post || existing?.post || 'Lead',
        additionalDesignations: additionalDesignations.length
          ? additionalDesignations
          : existing?.additionalDesignations || [],
        isPrimaryLead: isPrimaryLead || existing?.isPrimaryLead || false,
        priority: existing ? Math.min(priority, existing.priority) : priority,
      });
    }
  };

  if (project.lead && typeof project.lead === 'object' && project.lead._id) {
    const memberEntry = (project.members || []).find(
      (entry) => (entry.user?._id || entry.user)?.toString() === primaryLeadId
    );
    upsertLead(project.lead, {
      post: memberEntry?.primaryDesignation && memberEntry.primaryDesignation !== 'Unassigned'
        ? memberEntry.primaryDesignation
        : 'Lead',
      additionalDesignations: memberEntry?.additionalDesignations || [],
      isPrimaryLead: true,
      priority: 0,
    });
  }

  if (project.owner && typeof project.owner === 'object' && project.owner._id) {
    const memberEntry = (project.members || []).find(
      (entry) => (entry.user?._id || entry.user)?.toString() === ownerId
    );
    upsertLead(project.owner, {
      post: memberEntry?.primaryDesignation && memberEntry.primaryDesignation !== 'Unassigned'
        ? memberEntry.primaryDesignation
        : ownerId === primaryLeadId
          ? 'Lead'
          : 'Workspace Owner',
      additionalDesignations: memberEntry?.additionalDesignations || [],
      isPrimaryLead: ownerId === primaryLeadId,
      priority: ownerId === primaryLeadId ? 0 : 1,
    });
  }

  for (const member of project.members || []) {
    if (!member.isActive || !member.user || typeof member.user !== 'object' || !member.user._id) {
      continue;
    }
    if (member.user.isActive === false) continue;
    const id = member.user._id.toString();
    if (member.isLead || id === primaryLeadId || hasLeadershipDesignation(member)) {
      const isCoLead =
        member.primaryDesignation === 'Co-Lead' ||
        (member.additionalDesignations || []).includes('Co-Lead');
      upsertLead(member.user, {
        post: member.primaryDesignation && member.primaryDesignation !== 'Unassigned'
          ? member.primaryDesignation
          : 'Lead',
        additionalDesignations: member.additionalDesignations || [],
        isPrimaryLead: id === primaryLeadId,
        priority: id === primaryLeadId ? 0 : isCoLead ? 2 : 3,
      });
    }
  }

  const allLeads = [...leadsById.values()]
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name))
    .map(({ priority: _priority, ...lead }) => lead);

  const selectableLeads = excluded
    ? allLeads.filter((lead) => lead._id.toString() !== excluded)
    : allLeads;

  return { allLeads, selectableLeads };
};
