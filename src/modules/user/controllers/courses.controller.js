const Course = require('../models/Course');

exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ courses });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateCourses = async (req, res) => {
  try {
    const { courses } = req.body;
    if (!Array.isArray(courses)) {
      return res.status(400).json({ error: 'validation_error', message: 'courses must be an array' });
    }
    if (courses.length > 50) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 50 course entries allowed' });
    }
    for (const entry of courses) {
      if (!entry.title || !entry.title.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'title is required for each course' });
      }
      if (!entry.provider || !entry.provider.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'provider is required for each course' });
      }
    }
    await Course.deleteMany({ userId: req.user.id });
    const docs = courses.map((c) => ({
      userId: req.user.id,
      title: c.title,
      provider: c.provider,
      completionDate: c.completionDate || '',
      certificateUrl: c.certificateUrl || '',
    }));
    const created = await Course.insertMany(docs);
    res.json({ courses: created });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteCourse = async (req, res) => {
  try {
    const entry = await Course.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'not_found', message: 'Course entry not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
