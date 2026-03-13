const Language = require('../models/Language');

const ALLOWED_PROFICIENCY = ['native', 'fluent', 'intermediate', 'basic'];

exports.getLanguages = async (req, res) => {
  try {
    const docs = await Language.find({ userId: req.user.id }).sort({ createdAt: -1 });
    const languages = docs.map((doc) => ({
      language: doc.language,
      proficiency: doc.proficiency,
    }));

    res.json({ success: true, languages });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch languages', error: err.message });
  }
};

const validateLanguages = (languages) => {
  const errors = [];

  if (!Array.isArray(languages)) {
    return [{ field: 'languages', message: 'languages must be an array' }];
  }

  if (languages.length > 20) {
    errors.push({ field: 'languages', message: 'Maximum 20 languages are allowed' });
  }

  languages.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      errors.push({ index, field: 'language', message: 'Language entry must be an object' });
      return;
    }

    if (!entry.language || !String(entry.language).trim()) {
      errors.push({ index, field: 'language', message: 'Language is required' });
    }

    if (!ALLOWED_PROFICIENCY.includes(entry.proficiency)) {
      errors.push({
        index,
        field: 'proficiency',
        message: 'Invalid proficiency level. Must be one of: native, fluent, intermediate, basic',
      });
    }
  });

  return errors;
};

const getLanguagesPayload = (body) => {
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.languages)) return body.languages;
  return undefined;
};

const saveLanguages = async (req, res) => {
  try {
    const languages = getLanguagesPayload(req.body);
    const errors = validateLanguages(languages);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid language data',
        errors,
      });
    }

    await Language.deleteMany({ userId: req.user.id });

    const docs = languages.map((entry) => ({
      userId: req.user.id,
      language: String(entry.language).trim(),
      proficiency: entry.proficiency,
    }));

    const created = docs.length > 0 ? await Language.insertMany(docs) : [];

    const normalized = created.map((doc) => ({
      language: doc.language,
      proficiency: doc.proficiency,
    }));

    res.json({ success: true, languages: normalized });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to save languages', error: err.message });
  }
};

exports.createLanguage = saveLanguages;
exports.updateLanguages = saveLanguages;
