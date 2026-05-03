const Verification = require('./verification.model');
const User = require('../user/models/User');

const generateColor = (seedString) => {
  const colors = ['#F97316', '#3B82F6', '#10B981', '#EC4899', '#8B5CF6', '#06B6D4', '#EF4444', '#F59E0B', '#6366F1', '#A855F7'];
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    hash = seedString.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
};

/**
 * Get all verifications (Admin)
 */
exports.getVerifications = async (req, res) => {
  try {
    const { search, status, industry, level, page = 1, limit = 10 } = req.query;

    let filter = {};
    if (status && status !== 'All') filter.status = status.toUpperCase();
    if (level && level !== 'Level: All') filter.level = level;

    // We need to fetch and populate first to filter by industry and search
    let verifications = await Verification.find(filter)
      .populate('companyId', 'firstName lastName email industry website createdAt status')
      .sort({ createdAt: -1 });

    // Filter by populated fields
    if (industry && industry !== 'Industry: All') {
      verifications = verifications.filter(v => v.companyId && v.companyId.industry === industry);
    }

    if (search) {
      const s = search.toLowerCase();
      verifications = verifications.filter(v => {
        if (!v.companyId) return false;
        const name = `${v.companyId.firstName} ${v.companyId.lastName}`.toLowerCase();
        const email = v.companyId.email.toLowerCase();
        return name.includes(s) || email.includes(s);
      });
    }

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedVerifications = verifications.slice(startIndex, endIndex);

    const formattedVerifications = paginatedVerifications.map(v => {
      const companyName = `${v.companyId?.firstName || ''} ${v.companyId?.lastName || ''}`.trim() || 'Unknown Company';
      
      return {
        id: v._id,
        companyName: companyName,
        email: v.companyId?.email || '',
        initials: getInitials(companyName),
        color: generateColor(companyName),
        industry: v.companyId?.industry || 'Unknown',
        status: v.status,
        submittedAt: v.createdAt ? new Date(v.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unknown',
        website: v.companyId?.website || null,
        level: v.level,
        checklist: v.checklist,
        history: v.history.map(h => ({
          ...h.toJSON(),
          date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        })).reverse(), // newest first
        adminNotes: v.adminNotes
      };
    });

    res.json({
      success: true,
      verifications: formattedVerifications,
      totalCount: verifications.length,
      totalPages: Math.ceil(verifications.length / limit),
      currentPage: parseInt(page)
    });
  } catch (err) {
    console.error('Get Verifications Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Get Verification Statistics (Admin Dashboard)
 */
exports.getVerificationStats = async (req, res) => {
  try {
    const total = await Verification.countDocuments();
    const pending = await Verification.countDocuments({ status: 'PENDING' });
    const approved = await Verification.countDocuments({ status: 'APPROVED' });
    const rejected = await Verification.countDocuments({ status: 'REJECTED' });

    res.json({
      success: true,
      stats: {
        total,
        pending,
        approved,
        rejected,
        successRate: total > 0 ? Math.round((approved / (approved + rejected || 1)) * 100) : 0
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Update Verification Status
 */
exports.updateVerificationStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    
    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'validation_error', message: 'Invalid status' });
    }

    const verification = await Verification.findById(req.params.id);
    if (!verification) return res.status(404).json({ error: 'not_found', message: 'Verification not found' });

    verification.status = status;
    if (adminNotes !== undefined) verification.adminNotes = adminNotes;

    const user = req.user;
    const adminName = `${user.firstName}`;

    verification.history.push({
      status,
      note: adminNotes || `Status updated to ${status}`,
      adminName
    });

    await verification.save();

    // If approved, update User status to active (optional logic)
    if (status === 'APPROVED') {
      await User.findByIdAndUpdate(verification.companyId, { status: 'active' });
    } else if (status === 'REJECTED') {
      // Keep them as pending or suspend? Let's leave as pending so they can try again
    }

    res.json({ success: true, verification });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Update specific checklist item
 */
exports.updateChecklistItem = async (req, res) => {
  try {
    const { itemId, status, description } = req.body;
    
    const verification = await Verification.findById(req.params.id);
    if (!verification) return res.status(404).json({ error: 'not_found', message: 'Verification not found' });

    const item = verification.checklist.find(i => i.id === itemId);
    if (!item) return res.status(404).json({ error: 'not_found', message: 'Checklist item not found' });

    if (status) item.status = status;
    if (description) item.description = description;

    await verification.save();
    
    res.json({ success: true, verification });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
