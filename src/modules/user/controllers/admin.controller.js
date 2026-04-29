const User = require('../models/User');

exports.listUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $in: ['student', 'company'] } }).select('-password').lean();
    
    // For students:
    const Education = require('../models/Education');
    const studentIds = users.filter(u => u.role === 'student').map(u => u._id);
    const educations = await Education.find({ userId: { $in: studentIds } }).lean();

    // For companies:
    const Task = require('../../task/task.model');
    const companyIds = users.filter(u => u.role === 'company').map(u => u._id);
    
    const taskCounts = await Task.aggregate([
      { $match: { companyId: { $in: companyIds } } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } }
    ]);
    const taskCountMap = {};
    taskCounts.forEach(tc => { taskCountMap[tc._id.toString()] = tc.count; });

    const formattedUsers = users.map(user => {
      const name = user.role === 'company' 
        ? (user.firstName + (user.lastName ? ' ' + user.lastName : '')) 
        : `${user.firstName} ${user.lastName}`;
      
      const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

      const baseObj = {
        id: user._id.toString(),
        type: user.role,
        initials: initials || 'U',
        name: name.trim() || 'Unknown',
        email: user.email,
        status: user.status,
        avatarColor: user.avatarUrl || 'var(--primary)',
      };

      if (user.role === 'student') {
        const userEdu = educations.find(e => e.userId.toString() === user._id.toString());
        return {
          ...baseObj,
          university: userEdu ? userEdu.school : 'Unknown University',
          year: userEdu && userEdu.startYear && userEdu.endYear ? `${userEdu.startYear}-${userEdu.endYear}` : 'N/A',
          skills: user.skills || [],
          projectsCount: user.projects ? user.projects.length : 0,
          cv: user.cvUrl || null,
          portfolio: user.portfolio || null,
          projects: user.projects || []
        };
      } else if (user.role === 'company') {
        return {
          ...baseObj,
          industry: user.industry || 'Unknown',
          tasksPosted: taskCountMap[user._id.toString()] || 0,
          description: user.overview || 'No overview provided',
          website: user.website || ''
        };
      }
    });

    res.json({ success: true, users: formattedUsers });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'forbidden', message: 'Not authorized' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
