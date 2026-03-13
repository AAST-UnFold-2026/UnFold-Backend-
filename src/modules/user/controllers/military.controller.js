const Military = require('../models/Military');

const ALLOWED_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const isValidYear = (year) => /^\d{4}$/.test(String(year)) && Number(year) >= 1900 && Number(year) <= 2100;

exports.getMilitary = async (req, res) => {
  try {
    const docs = await Military.find({ userId: req.user.id }).sort({ createdAt: -1 });
    const military = docs.map((doc) => ({
      branch: doc.branch,
      rank: doc.rank,
      role: doc.role,
      startMonth: doc.startMonth,
      startYear: doc.startYear,
      endMonth: doc.endMonth,
      endYear: doc.endYear,
      description: doc.description,
    }));

    res.json({ success: true, military });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch military data', error: err.message });
  }
};

const validateMilitary = (military) => {
  const errors = [];

  if (!Array.isArray(military)) {
    return [{ field: 'military', message: 'military must be an array' }];
  }

  if (military.length > 10) {
    errors.push({ field: 'military', message: 'Maximum 10 military entries are allowed' });
  }

  military.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      errors.push({ index, field: 'military', message: 'Military entry must be an object' });
      return;
    }

    if (!entry.branch || !String(entry.branch).trim()) {
      errors.push({ index, field: 'branch', message: 'Branch is required' });
    }

    if (!entry.rank || !String(entry.rank).trim()) {
      errors.push({ index, field: 'rank', message: 'Rank is required' });
    }

    if (!entry.startMonth || !ALLOWED_MONTHS.includes(entry.startMonth)) {
      errors.push({ index, field: 'startMonth', message: 'Invalid start month' });
    }

    if (!isValidYear(entry.startYear)) {
      errors.push({ index, field: 'startYear', message: 'Start year must be a valid 4-digit year (1900-2100)' });
    }

    const hasEndMonth = Boolean(entry.endMonth);
    const hasEndYear = Boolean(entry.endYear);

    if (hasEndMonth !== hasEndYear) {
      errors.push({ index, field: 'endMonth', message: 'endMonth and endYear must both be provided or both be empty' });
    }

    if (hasEndMonth && !ALLOWED_MONTHS.includes(entry.endMonth)) {
      errors.push({ index, field: 'endMonth', message: 'Invalid end month' });
    }

    if (hasEndYear && !isValidYear(entry.endYear)) {
      errors.push({ index, field: 'endYear', message: 'End year must be a valid 4-digit year (1900-2100)' });
    }

    if (isValidYear(entry.startYear) && hasEndYear && isValidYear(entry.endYear) && Number(entry.endYear) < Number(entry.startYear)) {
      errors.push({ index, field: 'endYear', message: 'End year cannot be before start year' });
    }
  });

  return errors;
};

const getMilitaryPayload = (body) => {
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.military)) return body.military;
  return undefined;
};

const saveMilitary = async (req, res) => {
  try {
    const military = getMilitaryPayload(req.body);
    const errors = validateMilitary(military);

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Invalid military data', errors });
    }

    await Military.deleteMany({ userId: req.user.id });

    const docs = military.map((entry) => ({
      userId: req.user.id,
      branch: String(entry.branch).trim(),
      rank: String(entry.rank).trim(),
      role: entry.role ? String(entry.role).trim() : '',
      startMonth: entry.startMonth,
      startYear: String(entry.startYear),
      endMonth: entry.endMonth || '',
      endYear: entry.endYear ? String(entry.endYear) : '',
      description: (entry.description || '').slice(0, 3000),
    }));

    const created = docs.length > 0 ? await Military.insertMany(docs) : [];

    const normalized = created.map((doc) => ({
      branch: doc.branch,
      rank: doc.rank,
      role: doc.role,
      startMonth: doc.startMonth,
      startYear: doc.startYear,
      endMonth: doc.endMonth,
      endYear: doc.endYear,
      description: doc.description,
    }));

    res.json({ success: true, military: normalized });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to save military data', error: err.message });
  }
};

exports.createMilitary = saveMilitary;
exports.updateMilitary = saveMilitary;
