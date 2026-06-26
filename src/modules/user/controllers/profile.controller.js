const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Project = require('../../project/project.model');

const normalizeProject = (project = {}) => ({
  name: (project.name || '').toString().trim(),
  description: (project.description || '').toString().trim(),
  repoUrl: (project.repoUrl || '').toString().trim(),
  deploymentUrl: (project.deploymentUrl || '').toString().trim(),
  topTechnology: (project.topTechnology || '').toString().trim(),
});

const validateProjectsPayload = (projects) => {
  if (!Array.isArray(projects)) {
    return { isValid: false, message: 'projects must be an array' };
  }

  for (let i = 0; i < projects.length; i += 1) {
    const item = projects[i];

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { isValid: false, message: `projects[${i}] must be an object` };
    }

    const normalized = normalizeProject(item);
    if (!normalized.name) {
      return { isValid: false, message: `projects[${i}].name is required` };
    }
    if (!normalized.repoUrl) {
      return { isValid: false, message: `projects[${i}].repoUrl is required` };
    }
  }

  return { isValid: true, message: null };
};

const toAbsoluteUrl = (req, assetPath) => {
  if (!assetPath) return null;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${req.protocol}://${req.get('host')}${normalized}`;
};

const mirrorProjectsToProjectCollection = async (userId, projects) => {
  await Project.deleteMany({ owner: userId, source: 'profile' });

  if (!projects.length) {
    return;
  }

  const docs = projects.map((project) => ({
    title: project.name,
    description: project.description || 'Imported from profile projects',
    repoUrl: project.repoUrl,
    deploymentUrl: project.deploymentUrl,
    topTechnology: project.topTechnology,
    source: 'profile',
    owner: userId,
    members: [{ userId, role: 'owner' }],
    status: 'completed',
    progress: 100,
    tags: ['profile', 'ats'],
  }));

  await Project.insertMany(docs);
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });
    res.json({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.email,
      bio: user.bio || '',
      title: user.title || '',
      location: user.location || '',
      phone: user.phone || '',
      email: user.email,
      linkedin: user.linkedin || '',
      github: user.github || '',
      avatarUrl: toAbsoluteUrl(req, user.avatarUrl),
      industry: user.industry || '',
      overview: user.overview || '',
      website: user.website || '',
      companySize: user.companySize || '',
      headquarters: user.headquarters || '',
      specialties: user.specialties || '',
      cvUrl: toAbsoluteUrl(req, user.cvUrl),
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    // Note: 'email' is intentionally excluded — it is unique & auth-critical.
    // Mongoose's unique validator with findByIdAndUpdate + runValidators does not
    // exclude the current document, causing a false duplicate-key 500 error even
    // when the email hasn't changed. Email updates require a dedicated secure flow.
    const allowed = ['firstName', 'lastName', 'bio', 'title', 'location', 'phone', 'linkedin', 'github', 'industry', 'overview', 'website', 'companySize', 'headquarters', 'specialties'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }
    if (updates.bio && updates.bio.length > 500) {
      return res.status(400).json({ error: 'validation_error', message: 'Bio must be 500 characters or fewer' });
    }
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });
    res.json({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.email,
      bio: user.bio || '',
      title: user.title || '',
      location: user.location || '',
      phone: user.phone || '',
      email: user.email,
      linkedin: user.linkedin || '',
      github: user.github || '',
      avatarUrl: toAbsoluteUrl(req, user.avatarUrl),
      industry: user.industry || '',
      overview: user.overview || '',
      website: user.website || '',
      companySize: user.companySize || '',
      headquarters: user.headquarters || '',
      specialties: user.specialties || '',
      cvUrl: toAbsoluteUrl(req, user.cvUrl),
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'validation_error', message: 'No avatar file provided' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findById(req.user.id);
    if (user.avatarUrl) {
      const oldPath = path.join(__dirname, '..', '..', '..', '..', user.avatarUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    user.avatarUrl = avatarUrl;
    await user.save();
    res.json({ avatarUrl: toAbsoluteUrl(req, avatarUrl) });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteAvatar = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.avatarUrl) {
      const oldPath = path.join(__dirname, '..', '..', '..', '..', user.avatarUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      user.avatarUrl = null;
      await user.save();
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.uploadCv = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'validation_error', message: 'No CV file provided' });
    }
    const cvUrl = `/uploads/cvs/${req.file.filename}`;
    const user = await User.findById(req.user.id);
    if (user.cvUrl) {
      const oldPath = path.join(__dirname, '..', '..', '..', '..', user.cvUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    user.cvUrl = cvUrl;
    await user.save();
    res.json({ cvUrl: toAbsoluteUrl(req, cvUrl) });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteCv = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.cvUrl) {
      const oldPath = path.join(__dirname, '..', '..', '..', '..', user.cvUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      user.cvUrl = null;
      await user.save();
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('projects');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });

    const projects = Array.isArray(user.projects) ? user.projects.map((p) => normalizeProject(p)) : [];
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateProjects = async (req, res) => {
  try {
    const payloadProjects = req.body?.projects;
    const validation = validateProjectsPayload(payloadProjects);
    if (!validation.isValid) {
      return res.status(400).json({ error: 'validation_error', message: validation.message });
    }

    const projects = payloadProjects.map((item) => normalizeProject(item));
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { projects },
      { new: true, runValidators: true, fields: { projects: 1 } }
    );

    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });

    await mirrorProjectsToProjectCollection(req.user.id, projects);

    res.json({ projects: user.projects.map((p) => normalizeProject(p)) });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
