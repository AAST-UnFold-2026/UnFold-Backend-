const User = require('../models/User');
const { computeRank } = require('../../../utils/rankTiers');

exports.getRank = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json(computeRank(user.completedTasks || 0));
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.incrementRank = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $inc: { completedTasks: 1 } },
      { new: true }
    );
    res.json(computeRank(user.completedTasks));
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.resetRank = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { completedTasks: 0 });
    res.json(computeRank(0));
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
