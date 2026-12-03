export const getProjectTeam = async (req, res, next) => {
  try {
    await req.project.populate([
      { path: 'members.user', select: 'name photo role isActive +profilePhotoToken' },
      { path: 'lead', select: 'name photo role isActive +profilePhotoToken' },
    ]);
    const members = req.project.members
      .filter((member) => member.isActive && member.user?.isActive && member.user.role === 'member')
      .map((member) => ({
        _id: member.user._id,
        name: member.user.name,
        photo: member.user.profilePhotoToken
          ? `/api/profile/photos/${member.user.profilePhotoToken}`
          : member.user.photo,
        post: member.primaryDesignation,
        additionalDesignations: member.additionalDesignations,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const projectLead = req.project.lead;
    if (
      projectLead?.role === 'admin' &&
      projectLead.isActive &&
      !members.some((member) => member._id.equals(projectLead._id))
    ) {
      members.unshift({
        _id: projectLead._id,
        name: projectLead.name,
        photo: projectLead.profilePhotoToken
          ? `/api/profile/photos/${projectLead.profilePhotoToken}`
          : projectLead.photo,
        post: 'Lead',
        additionalDesignations: [],
      });
    }

    res.json({ success: true, project: req.project.name, members });
  } catch (error) {
    next(error);
  }
};
