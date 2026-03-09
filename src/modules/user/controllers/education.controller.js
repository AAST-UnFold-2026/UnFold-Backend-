const Education = require('../models/Education');

exports.getEducation = async (req, res) => {
  try {
    const education = await Education.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ education });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateEducation = async (req, res) => {
  try {
    const { education } = req.body;
    if (!Array.isArray(education)) {
      return res.status(400).json({ error: 'validation_error', message: 'education must be an array' });
    }
    if (education.length > 20) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 20 education entries allowed' });
    }
    for (const entry of education) {
      if (!entry.school || !entry.school.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'school is required for each education entry' });
      }
    }
    await Education.deleteMany({ userId: req.user.id });
    const docs = education.map((e) => ({
      userId: req.user.id,
      school: e.school,
      degree: e.degree || '',
      fieldOfStudy: e.fieldOfStudy || '',
      startMonth: e.startMonth || '',
      startYear: e.startYear || '',
      endMonth: e.endMonth || '',
      endYear: e.endYear || '',
      grade: e.grade || '',
      activities: e.activities || '',
      description: (e.description || '').slice(0, 2000),
      skills: Array.isArray(e.skills) ? e.skills : [],
    }));
    const created = await Education.insertMany(docs);
    res.json({ education: created });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteEducation = async (req, res) => {
  try {
    const entry = await Education.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'not_found', message: 'Education entry not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
