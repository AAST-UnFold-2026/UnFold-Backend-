const Contact = require('./contact.model');

/**
 * Submit a contact form message (public — no auth required)
 */
exports.submitContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'All fields (name, email, subject, message) are required.',
      });
    }

    if (message.length < 10) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Message must be at least 10 characters.',
      });
    }

    const contact = new Contact({ name, email, subject, message });
    await contact.save();

    res.status(201).json({
      success: true,
      message: 'Your message has been received. We will get back to you shortly.',
      contact: { id: contact._id, name: contact.name, email: contact.email, subject: contact.subject },
    });
  } catch (err) {
    console.error('Contact Submission Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Get all contact submissions (Admin only)
 */
exports.getContacts = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status && status !== 'All') filter.status = status;

    const total = await Contact.countDocuments(filter);
    const contacts = await Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      success: true,
      contacts,
      totalCount: total,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
    });
  } catch (err) {
    console.error('Get Contacts Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Update contact status / admin notes (Admin only)
 */
exports.updateContact = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const updateData = {};
    if (status) updateData.status = status;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;

    const contact = await Contact.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!contact) return res.status(404).json({ error: 'not_found', message: 'Contact message not found' });

    res.json({ success: true, contact });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
