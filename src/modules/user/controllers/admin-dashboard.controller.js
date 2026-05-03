const User = require('../models/User');
const Task = require('../../task/task.model');
const Application = require('../../task/application.model');

/**
 * GET /api/users/dashboard
 * Admin-only aggregated dashboard stats.
 */
exports.getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // ── Parallel counts ──
    const [
      totalStudents,
      totalCompanies,
      registeredToday,
      totalTasks,
      totalApplications,
      acceptedApplications,
      pendingApprovals,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'company' }),
      User.countDocuments({ createdAt: { $gte: todayStart } }),
      Task.countDocuments(),
      Application.countDocuments(),
      Application.countDocuments({ status: 'Accepted' }),
      User.countDocuments({ status: 'pending' }),
    ]);

    // ── Pending users (most recent 10) ──
    const pendingUsers = await User.find({ status: 'pending' })
      .select('firstName lastName email role createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // ── Recent tasks with application counts (last 5) ──
    const recentTasksDocs = await Task.find()
      .populate('companyId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const recentTasks = await Promise.all(
      recentTasksDocs.map(async (task) => {
        const appCount = await Application.countDocuments({ taskId: task._id });
        return {
          _id: task._id,
          title: task.title,
          company: task.companyId,
          status: task.status,
          applicationsCount: appCount,
          createdAt: task.createdAt,
        };
      })
    );

    // ── Monthly registrations (last 12 months) ──
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const monthlyRegistrations = await User.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Normalise to array of { month: "2026-01", count: N }
    const monthlyData = monthlyRegistrations.map((m) => ({
      month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      count: m.count,
    }));

    // ── Application stats for matching overview ──
    const rejectedApplications = await Application.countDocuments({ status: 'Rejected' });
    const pendingApplications = await Application.countDocuments({ status: 'Pending' });

    res.json({
      success: true,
      stats: {
        totalStudents,
        totalCompanies,
        activeToday: registeredToday,
        totalTasks,
        totalApplications,
        acceptedApplications,
        rejectedApplications,
        pendingApplications,
        pendingApprovals,
      },
      pendingUsers,
      recentTasks,
      monthlyRegistrations: monthlyData,
    });
  } catch (err) {
    console.error('Admin Dashboard Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
