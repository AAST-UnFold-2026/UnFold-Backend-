const path = require('path');
const fs = require('fs');
const User = require('../models/User');

const toAbsoluteUrl = (req, assetPath) => {
  if (!assetPath) return null;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${req.protocol}://${req.get('host')}${normalized}`;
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
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const allowed = ['bio', 'title', 'location', 'phone', 'email', 'linkedin', 'github'];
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
