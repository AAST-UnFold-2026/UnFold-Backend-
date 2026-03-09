const Certification = require('../models/Certification');

exports.getCertifications = async (req, res) => {
  try {
    const certifications = await Certification.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ certifications });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateCertifications = async (req, res) => {
  try {
    const { certifications } = req.body;
    if (!Array.isArray(certifications)) {
      return res.status(400).json({ error: 'validation_error', message: 'certifications must be an array' });
    }
    if (certifications.length > 50) {
      return res.status(400).json({ error: 'validation_error', message: 'Maximum 50 certification entries allowed' });
    }
    for (const entry of certifications) {
      if (!entry.name || !entry.name.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'name is required for each certification' });
      }
      if (!entry.organization || !entry.organization.trim()) {
        return res.status(400).json({ error: 'validation_error', message: 'organization is required for each certification' });
      }
    }
    await Certification.deleteMany({ userId: req.user.id });
    const docs = certifications.map((c) => ({
      userId: req.user.id,
      name: c.name,
      organization: c.organization,
      issueMonth: c.issueMonth || '',
      issueYear: c.issueYear || '',
      expirationMonth: c.expirationMonth || '',
      expirationYear: c.expirationYear || '',
      credentialId: c.credentialId || '',
      credentialUrl: c.credentialUrl || '',
      skills: Array.isArray(c.skills) ? c.skills : [],
    }));
    const created = await Certification.insertMany(docs);
    res.json({ certifications: created });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteCertification = async (req, res) => {
  try {
    const entry = await Certification.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'not_found', message: 'Certification entry not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
