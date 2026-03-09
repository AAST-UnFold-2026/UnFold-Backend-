const Project = require('./project.model');

exports.list = async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user.id }, { 'members.userId': req.user.id }],
    })
      .populate('owner')
      .populate('members.userId');
    res.json({ success: true, projects });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    if (!req.body.title || !req.body.description) {
      return res.status(400).json({ error: 'validation_error', message: 'title and description are required' });
    }
    const project = await Project.create({
      title: req.body.title,
      description: req.body.description,
      owner: req.user.id,
      members: [{ userId: req.user.id, role: 'owner' }],
    });
    res.status(201).json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.get = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('owner').populate('members.userId');
    if (!project) return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!project) return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
