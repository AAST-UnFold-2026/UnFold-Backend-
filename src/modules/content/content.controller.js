const Post = require('./post.model');
const Event = require('./event.model');
const Newsletter = require('./newsletter.model');

// ─── POSTS ───────────────────────────────────────────────────

exports.createPost = async (req, res) => {
  try {
    const { text, mediaLabel } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'validation_error', message: 'Post text is required' });
    }
    const post = await Post.create({
      companyId: req.user.id,
      text: text.trim(),
      mediaLabel: mediaLabel || '',
    });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const { companyId } = req.query;
    const filter = {};
    if (companyId) filter.companyId = companyId;
    const posts = await Post.find(filter)
      .populate('companyId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'not_found', message: 'Post not found' });
    if (post.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'forbidden', message: 'Not authorized' });
    }
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── EVENTS ──────────────────────────────────────────────────

exports.createEvent = async (req, res) => {
  try {
    const { title, date, time, location, isLive } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'validation_error', message: 'Event title is required' });
    }
    if (!date) {
      return res.status(400).json({ error: 'validation_error', message: 'Event date is required' });
    }
    const event = await Event.create({
      companyId: req.user.id,
      title: title.trim(),
      date,
      time: time || '',
      location: location || '',
      isLive: Boolean(isLive),
    });
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getEvents = async (req, res) => {
  try {
    const { companyId } = req.query;
    const filter = {};
    if (companyId) filter.companyId = companyId;
    const events = await Event.find(filter)
      .populate('companyId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'not_found', message: 'Event not found' });
    if (event.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'forbidden', message: 'Not authorized' });
    }
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── NEWSLETTERS ─────────────────────────────────────────────

exports.createNewsletter = async (req, res) => {
  try {
    const { title, description, frequency } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'validation_error', message: 'Newsletter title is required' });
    }
    const newsletter = await Newsletter.create({
      companyId: req.user.id,
      title: title.trim(),
      description: description || '',
      frequency: frequency || 'Monthly',
    });
    res.status(201).json(newsletter);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getNewsletters = async (req, res) => {
  try {
    const { companyId } = req.query;
    const filter = {};
    if (companyId) filter.companyId = companyId;
    const newsletters = await Newsletter.find(filter)
      .populate('companyId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 });
    res.json(newsletters);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteNewsletter = async (req, res) => {
  try {
    const nl = await Newsletter.findById(req.params.id);
    if (!nl) return res.status(404).json({ error: 'not_found', message: 'Newsletter not found' });
    if (nl.companyId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'forbidden', message: 'Not authorized' });
    }
    await nl.deleteOne();
    res.json({ message: 'Newsletter deleted' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
