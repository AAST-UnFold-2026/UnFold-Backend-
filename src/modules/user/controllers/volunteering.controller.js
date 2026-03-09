const Volunteering = require('../models/Volunteering');

exports.getVolunteering = async (req, res) => {
  try {
    const volunteering = await Volunteering.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ volunteering });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateVolunteering = async (req, res) => {
  try {
    const { volunteering } = req.body;
    if (!Array.isArray(volunteering)) {
      return res.status(400).json({ error: 'validation_error', message: 'volunteering must be an array' });
    }
    if (volunteering.length > 30) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 30 volunteering entries allowed' });
    }
    for (const entry of volunteering) {
      if (!entry.organization || !entry.organization.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'organization is required for each volunteering entry' });
      }
      if (!entry.role || !entry.role.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'role is required for each volunteering entry' });
      }
    }
    await Volunteering.deleteMany({ userId: req.user.id });
    const docs = volunteering.map((v) => ({
      userId: req.user.id,
      organization: v.organization,
      role: v.role,
      period: v.period || '',
      description: (v.description || '').slice(0, 2000),
    }));
    const created = await Volunteering.insertMany(docs);
    res.json({ volunteering: created });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteVolunteering = async (req, res) => {
  try {
    const entry = await Volunteering.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'not_found', message: 'Volunteering entry not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
