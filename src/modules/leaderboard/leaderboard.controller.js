const User = require('../user/models/User');

const tierByTasks = (n) => {
  if (n >= 45) return { tier: 6, name: 'Legend' };
  if (n >= 35) return { tier: 5, name: 'Pioneer' };
  if (n >= 25) return { tier: 4, name: 'Engineer' };
  if (n >= 18) return { tier: 3, name: 'Architect' };
  if (n >= 10) return { tier: 2, name: 'Builder' };
  if (n >= 5)  return { tier: 1, name: 'Explorer' };
  return { tier: 0, name: 'Newcomer' };
};

exports.getLeaderboard = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const students = await User.find({ role: 'student' })
      .select('_id firstName lastName avatarUrl title completedTasks')
      .sort({ completedTasks: -1, _id: 1 })
      .lean();

    const total = students.length;
    const entries = students.slice(0, limit).map((u, i) => {
      const t = tierByTasks(u.completedTasks || 0);
      return {
        id: u._id.toString(),
        firstName: u.firstName,
        lastName: u.lastName || '',
        avatarUrl: u.avatarUrl || undefined,
        title: u.title || undefined,
        rank: i + 1,
        tier: t.tier,
        tierName: t.name,
        completedTasks: u.completedTasks || 0,
      };
    });

    let me = null;
    if (req.user?.role === 'student') {
      const myIndex = students.findIndex(u => u._id.toString() === req.user.id.toString());
      if (myIndex !== -1) {
        const myRank = myIndex + 1;
        me = {
          rank: myRank,
          percentile: Math.max(1, Math.round(100 - (myRank / total) * 100)),
          total,
        };
      }
    }

    res.json({ entries, total, me });
  } catch (err) {
    console.error('getLeaderboard error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
