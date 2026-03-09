const Experience = require('../models/Experience');

exports.getExperience = async (req, res) => {
  try {
    const experience = await Experience.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ experience });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateExperience = async (req, res) => {
  try {
    const { experience } = req.body;
    if (!Array.isArray(experience)) {
      return res.status(400).json({ error: 'validation_error', message: 'experience must be an array' });
    }
    if (experience.length > 30) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 30 experience entries allowed' });
    }
    for (const entry of experience) {
      if (!entry.company || !entry.company.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'company is required for each experience entry' });
      }
      if (!entry.role || !entry.role.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'role is required for each experience entry' });
      }
    }
    await Experience.deleteMany({ userId: req.user.id });
    const docs = experience.map((e) => ({
      userId: req.user.id,
      company: e.company,
      role: e.role,
      employmentType: e.employmentType || '',
      location: e.location || '',
      startMonth: e.startMonth || '',
      startYear: e.startYear || '',
      endMonth: e.endMonth || '',
      endYear: e.endYear || '',
      description: (e.description || '').slice(0, 3000),
      skills: Array.isArray(e.skills) ? e.skills : [],
    }));
    const created = await Experience.insertMany(docs);
    res.json({ experience: created });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteExperience = async (req, res) => {
  try {
    const entry = await Experience.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'not_found', message: 'Experience entry not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
