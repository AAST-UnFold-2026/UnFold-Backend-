const Badge = require('../models/Badge');

exports.getMyBadges = async (req, res) => {
  try {
    const badges = await Badge.find({ userId: req.user.id }).sort({ issuedAt: -1 });
    res.json({ success: true, badges });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getUserBadges = async (req, res) => {
  try {
    const badges = await Badge.find({ userId: req.params.userId }).sort({ issuedAt: -1 });
    res.json({ success: true, badges });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
