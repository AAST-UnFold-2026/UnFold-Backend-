const User = require('../models/User');

exports.getSkills = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ skills: user.skills || [] });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateSkills = async (req, res) => {
  try {
    let { skills } = req.body;
    if (!Array.isArray(skills)) {
      return res.status(400).json({ error: 'validation_error', message: 'skills must be an array' });
    }
    if (skills.length > 50) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 50 skills allowed' });
    }
    skills = [...new Set(skills.map((s) => String(s).trim()).filter((s) => s.length > 0 && s.length <= 100))];
    const user = await User.findByIdAndUpdate(req.user.id, { skills }, { new: true });
    res.json({ skills: user.skills });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
