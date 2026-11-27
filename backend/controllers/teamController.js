import User from '../models/User.js';

export const getProjectTeam = async (req, res, next) => {
  try {
    const project = req.user.role === 'member' ? req.user.currentProject?.trim() || '' : '';
    const filter = { role: 'member', isActive: true };
    if (project) filter.currentProject = project;

    const members = await User.find(filter)
      .select('name photo post currentProject')
      .sort({ name: 1 });

    res.json({ success: true, project, members });
  } catch (error) {
    next(error);
  }
};
